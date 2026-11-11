/**
 * POST /api/raif-notify   (Vercel serverless, receives POST from UPC gateway server-to-server)
 *
 * The UPC gateway posts the transaction result to this endpoint using
 * application/x-www-form-urlencoded. We MUST reply with plain text:
 *
 *     Response.action=approve
 *     Response.reason=ok
 *     Response.forwardUrl=
 *
 * If we return anything else or fail to verify the signature, the gateway
 * automatically reverses the transaction after 3 retry attempts.
 *
 * Signature verification uses the UPC server's public certificate
 * (RAIF_SERVER_CERT_PEM). Datastring format for the *response* (per
 * Shop_Gateway_Interface_Token spec §7):
 *
 *   MerchantId;TerminalId;PurchaseTime;OrderId[,Delay];Xid;CurrencyId[,AltCurrencyId];Amount[,AltAmount];SD;TranCode;ApprovalCode;
 *
 * TranCode "000" = authorised. Anything else = failure.
 *
 * Side effects on success:
 *   1. Mark the corresponding awaiting order in Supabase as `paid`
 *   2. Generate R2 presigned URLs (48 h)
 *   3. Send email with links via Resend
 *   4. Reply "approve"
 * On failure or signature error → reply "reverse".
 */

const crypto = require('crypto');
const {
  TITLES, DOWNLOAD_TTL_SECONDS, r2Path, computeTotal, isFreeWallpaper,
} = require('./catalog');
const {
  buildReceiptEmail, formatPurchaseTime, maskCard, formatAmount,
} = require('./receipt');

const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { createClient } = require('@supabase/supabase-js');
const { Resend } = require('resend');

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId:     process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  { auth: { persistSession: false } }
);
const resend = new Resend(process.env.RESEND_API_KEY);

const SERVER_CERT = process.env.RAIF_SERVER_CERT_PEM;   // UPC's public cert (test-server.cert or prod)
const CURRENCY    = process.env.RAIF_CURRENCY || '941'; // must match raif-checkout.js
const EUR_TO_RSD  = parseFloat(process.env.RAIF_EUR_TO_RSD_RATE || '117.20');

/** Same conversion as raif-checkout.js — mirror any changes there. */
function expectedAmountMinor(totalEur) {
  if (CURRENCY === '978') return Math.round(totalEur * 100);
  return Math.round(totalEur * EUR_TO_RSD) * 100;
}

/**
 * Build datastring exactly as UPC's current gateway signs it. Verified by
 * reverse-engineering an actual signed NOTIFY payload — the PHP notify.php
 * sample bundled with the integration pack is out of date on two counts:
 *   1. Comma-Delay is only present when Delay is populated (matches spec §5,
 *      contradicts PHP sample which always adds the comma).
 *   2. Algorithm is RSA-SHA512, not the SHA1 default of openssl_verify().
 *
 * Format:
 *   MID;TID;PT;OrderID[,Delay];XID;Currency[,AltCurrency];Amount[,AltAmount];SD;TranCode;ApprovalCode;
 */
function buildResponseDatastring(p) {
  const orderPart = p.Delay          ? `${p.OrderID},${p.Delay}`              : (p.OrderID     || '');
  const curPart   = p.AltCurrency    ? `${p.Currency},${p.AltCurrency}`       : (p.Currency    || '');
  const amtPart   = p.AltTotalAmount ? `${p.TotalAmount},${p.AltTotalAmount}` : (p.TotalAmount || '');
  return [
    p.MerchantID || '', p.TerminalID || '', p.PurchaseTime || '', orderPart, p.XID || '',
    curPart, amtPart, p.SD || '', p.TranCode || '', p.ApprovalCode || '',
  ].join(';') + ';';
}

function verifyRSA(data, signatureB64, pemCert) {
  try {
    const verifier = crypto.createVerify('RSA-SHA512');
    verifier.update(data, 'utf8');
    return verifier.verify(pemCert, signatureB64, 'base64');
  } catch (e) {
    console.error('[raif-notify verify]', e.message);
    return false;
  }
}

function replyPlainText(res, kind, reason) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.status(200).send(
    `Response.action=${kind}\n` +
    `Response.reason=${reason}\n` +
    `Response.forwardUrl=\n`
  );
}

module.exports = async function handler(req, res) {
  // Portal / uptime checks may probe with GET; respond 200 with a small note so the
  // URL passes validation. Real notifications only ever arrive as POST from the gateway.
  if (req.method === 'GET' || req.method === 'HEAD') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).send('Raiffeisen (UPC) NOTIFY_URL endpoint — accepts POST from the gateway only.');
  }
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');
  if (!SERVER_CERT)          return replyPlainText(res, 'reverse', 'gateway cert not configured');

  const p = req.body || {};

  // 1. Verify signature
  const dataString  = buildResponseDatastring(p);
  const isValid     = verifyRSA(dataString, p.Signature, SERVER_CERT);
  if (!isValid) {
    // Full debug dump so we can compare the datastring we build against what UPC actually signed.
    console.warn('[raif-notify] signature invalid', {
      orderId:    p.OrderID,
      dataString,
      receivedKeys: Object.keys(p),
      receivedBody: p,
    });
    return replyPlainText(res, 'reverse', 'signature invalid');
  }

  // 2. TranCode 000 = authorised
  if (p.TranCode !== '000') {
    // Mark an unfinished order as failed but do NOT overwrite a paid order.
    if (p.OrderID) {
      await supabase.from('orders')
        .update({ status: 'failed', raif_tran_code: p.TranCode })
        .eq('raif_order_id', p.OrderID)
        .in('status', ['pending', 'awaiting_payment']);
    }
    return replyPlainText(res, 'approve', `tran_code ${p.TranCode}`);  // ack failure notification
  }

  try {
    // 3. Fetch order awaiting a result, sanity-check amount/currency
    const { data: order, error: fetchErr } = await supabase.from('orders')
      .select('id, items, buyer_email, total_eur, status, raif_approval_code')
      .eq('raif_order_id', p.OrderID)
      .maybeSingle();

    if (fetchErr || !order) {
      console.error('[raif-notify] order not found', p.OrderID, fetchErr);
      return replyPlainText(res, 'reverse', 'order not found');
    }

    // Idempotency — if already paid, re-approve without re-sending email
    if (order.status === 'paid') {
      return replyPlainText(res, 'approve', 'already processed');
    }

    // Verify amount matches (defence-in-depth vs tampering)
    const savedTotal = Number(order.total_eur);
    const donation = order.items.some(isFreeWallpaper);
    const expectedMinor = expectedAmountMinor(donation ? savedTotal : computeTotal(order.items));
    if (String(expectedMinor) !== String(p.TotalAmount) || (donation && String(p.Currency) !== CURRENCY)) {
      console.warn('[raif-notify] amount mismatch', { expectedMinor, got: p.TotalAmount });
      return replyPlainText(res, 'reverse', 'amount mismatch');
    }

    // 4. Presigned R2 URLs
    const safeName = s => (TITLES[s] || s).replace(/[^A-Za-z0-9._ -]/g, '_');
    const links = await Promise.all(
      order.items.map(id => getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key:    r2Path(id),
          ResponseContentDisposition: `attachment; filename="${safeName(id)}.mp4"`,
        }),
        { expiresIn: DOWNLOAD_TTL_SECONDS }
      ))
    );

    // 5. Update DB → paid (before sending email; if email fails, admin can resend)
    await supabase.from('orders').update({
      status:              'paid',
      raif_approval_code:  p.ApprovalCode,
      raif_rrn:            p.Rrn,
      raif_xid:            p.XID,
      raif_tran_code:      p.TranCode,
    }).eq('raif_order_id', p.OrderID);

    // 6. Email — build receipt payload for the shared template.
    //    Card amount shows RSD as charged + EUR equivalent for the buyer's reference.
    const amountLine = p.Currency === '978'
      ? formatAmount(p.TotalAmount, '978')
      : `${formatAmount(p.TotalAmount, p.Currency)} <span style="color:#888">(≈ € ${savedTotal.toFixed(2)})</span>`;

    const { html, text } = buildReceiptEmail({
      itemIds: order.items,
      links,
      receipt: {
        orderId:      p.OrderID,
        date:         formatPurchaseTime(p.PurchaseTime),
        amount:       amountLine,
        method:       `Card ${maskCard(p.ProxyPan)} · Raiffeisen banka a.d. Beograd`,
        approvalCode: p.ApprovalCode,
        rrn:          p.Rrn,
      },
    });
    await resend.emails.send({
      from:     process.env.FROM_EMAIL,
      reply_to: process.env.REPLY_TO_EMAIL || 'yasastudios@gmail.com',
      to:       order.buyer_email,
      subject:  'Your wallpapers from Yaroslav Bulavin',
      html,
      text,
    });

    return replyPlainText(res, 'approve', 'ok');

  } catch (e) {
    console.error('[raif-notify]', e.message);
    return replyPlainText(res, 'reverse', 'internal error');
  }
};

/**
 * Vercel body-parser sends x-www-form-urlencoded as an object on req.body
 * by default (bodyParser is enabled for API routes). No custom config needed.
 */
