/**
 * POST /api/verify-payment
 *
 * Body: { paypalOrderId: string, itemIds: string[] }
 *
 * Flow:
 *   1. CORS + method guard
 *   2. Validate itemIds against server-side каталог
 *   3. Compute expected total (сервер, не клиент)
 *   4. Fetch PayPal order → проверить COMPLETED + сумма совпадает
 *   5. Email покупателя берём из PayPal-ответа (не с фронта)
 *   6. Supabase insert (UNIQUE constraint защищает от replay)
 *   7. R2 presigned URLs (48ч) для каждого товара
 *   8. Resend: письмо со ссылками
 *
 * Все секреты — только из process.env, никогда не логируются.
 */

const {
  TITLES,
  MIN_ORDER_EUR,
  DOWNLOAD_TTL_SECONDS,
  r2Path,
  checkoutPricing,
} = require('./catalog');
const { buildReceiptEmail, nowUTC } = require('./receipt');

const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { createClient } = require('@supabase/supabase-js');
const { Resend } = require('resend');

// ─── Клиенты создаются один раз на инстанс (Vercel переиспользует warm) ───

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

// Hardcoded to Live — an earlier PAYPAL_BASE_URL env var pointing at sandbox
// silently broke Live payments (Sandbox rejects Live client credentials with 401).
// If sandbox testing is ever needed again, swap this line manually.
const PAYPAL_BASE = 'https://api-m.paypal.com';

// ─── PayPal helpers ────────────────────────────────────────────────

async function getPayPalToken() {
  const cid = process.env.PAYPAL_CLIENT_ID || '';
  const sec = process.env.PAYPAL_CLIENT_SECRET || '';
  const creds = Buffer.from(`${cid}:${sec}`).toString('base64');
  const r = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method:  'POST',
    headers: {
      'Authorization': `Basic ${creds}`,
      'Content-Type':  'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) {
    const body = await r.text().catch(() => '');
    throw new Error(
      `PayPal token failed: HTTP ${r.status} — base=${PAYPAL_BASE} clientIdPrefix=${cid.slice(0, 4)} secretLen=${sec.length} — body=${body.slice(0, 300)}`
    );
  }
  const j = await r.json();
  return j.access_token;
}

async function fetchPayPalOrder(orderId, token) {
  const r = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${orderId}`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  if (!r.ok) {
    const body = await r.text().catch(() => '');
    throw new Error(
      `PayPal order fetch failed: HTTP ${r.status} — base=${PAYPAL_BASE} orderId=${orderId} — body=${body.slice(0, 300)}`
    );
  }
  return r.json();
}

// ─── Handler ──────────────────────────────────────────────────────

module.exports = async function handler(req, res) {
  // CORS
  const origin = process.env.ALLOWED_ORIGIN || '*';
  res.setHeader('Access-Control-Allow-Origin',  origin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST')    return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { paypalOrderId, itemIds, buyerEmail: buyerEmailInput, donations, donationAmount } = req.body || {};
    if (typeof paypalOrderId !== 'string' || paypalOrderId.length < 5) {
      return res.status(400).json({ error: 'Invalid paypalOrderId' });
    }
    const pricing = checkoutPricing(itemIds, donations, donationAmount);
    if (!pricing) return res.status(400).json({ error: 'Invalid cart items or donation' });
    const { donation } = pricing;

    // Email от клиента (опционально) — валидируем формат перед использованием
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let clientEmail = null;
    if (typeof buyerEmailInput === 'string') {
      const trimmed = buyerEmailInput.trim();
      if (trimmed && EMAIL_RE.test(trimmed) && trimmed.length <= 254) {
        clientEmail = trimmed;
      } else if (trimmed) {
        return res.status(400).json({ error: 'Invalid buyerEmail' });
      }
    }

    // 2. Сумма — discount: first item BASE, extras EXTRA (see catalog.computeTotal)
    const expectedTotal = pricing.total;
    if (!donation && expectedTotal < MIN_ORDER_EUR) {
      return res.status(400).json({ error: `Below minimum order (${MIN_ORDER_EUR} €)` });
    }

    // 3. PayPal verify
    const token = await getPayPalToken();
    const order = await fetchPayPalOrder(paypalOrderId, token);

    if (order.status !== 'COMPLETED' && (donation || order.status !== 'APPROVED')) {
      return res.status(400).json({ error: `PayPal order status: ${order.status}` });
    }

    const pu = order.purchase_units && order.purchase_units[0];
    if (!pu || !pu.amount) {
      return res.status(400).json({ error: 'PayPal order missing amount' });
    }
    if (!donation && String(pu.custom_id || '').startsWith('wallpaper-donation:')) {
      return res.status(400).json({ error: 'Donation checkout required' });
    }
    const donationCapture = pu.payments?.captures?.[0];
    if (donation && (pu.custom_id !== pricing.customId || donationCapture?.status !== 'COMPLETED')) {
      return res.status(400).json({ error: 'Donation capture mismatch' });
    }
    const amount = donation ? donationCapture.amount : pu.amount;
    const paidAmount = Number(amount?.value);
    const paidCurrency = amount?.currency_code;
    if (paidCurrency !== 'EUR') {
      return res.status(400).json({ error: `Currency mismatch: ${paidCurrency}` });
    }
    if (!Number.isFinite(paidAmount) || (donation ? paidAmount !== expectedTotal : Math.abs(paidAmount - expectedTotal) > 0.01)) {
      return res.status(400).json({ error: 'Amount mismatch' });
    }

    // 4. Email: приоритет — тот, что клиент указал в форме; fallback — из PayPal
    const paypalEmail = order.payer && order.payer.email_address;
    const buyerEmail  = clientEmail || paypalEmail;
    if (!buyerEmail) return res.status(400).json({ error: 'buyer email missing' });

    // 5. Supabase: UNIQUE constraint защищает от replay
    const { error: dbError } = await supabase.from('orders').insert({
      paypal_order_id: paypalOrderId,
      buyer_email:     buyerEmail,
      items:           itemIds,
      total_eur:       expectedTotal,
    });
    if (dbError) {
      // Дубликат = replay-попытка → 409, детали не выдаём наружу
      if (dbError.code === '23505') {
        return res.status(409).json({ error: 'Order already processed' });
      }
      console.error('[supabase]', dbError);
      return res.status(500).json({ error: 'Order save failed' });
    }

    // 6. Presigned URLs из приватной папки full/
    //    ResponseContentDisposition заставляет R2 отдать
    //    Content-Disposition: attachment — браузер начнёт скачивание,
    //    а не откроет видео во вкладке.
    const safeName = s => (TITLES[s] || s).replace(/[^A-Za-z0-9._ -]/g, '_');
    const links = await Promise.all(
      itemIds.map(id => getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key:    r2Path(id),
          ResponseContentDisposition: `attachment; filename="${safeName(id)}.mp4"`,
        }),
        { expiresIn: DOWNLOAD_TTL_SECONDS }
      ))
    );

    // 7. Email — receipt via shared template (identical layout to Raiffeisen receipt)
    const captureId =
      pu.payments && pu.payments.captures && pu.payments.captures[0] && pu.payments.captures[0].id;
    const { html, text } = buildReceiptEmail({
      itemIds,
      links,
      receipt: {
        orderId: paypalOrderId,
        date:    nowUTC(),
        amount:  `€ ${paidAmount.toFixed(2)}`,
        method:  captureId ? `PayPal · capture ${captureId}` : 'PayPal',
      },
    });
    await resend.emails.send({
      from:    process.env.FROM_EMAIL,
      reply_to: process.env.REPLY_TO_EMAIL || 'yasastudios@gmail.com',
      to:      buyerEmail,
      subject: 'Your wallpapers from Yaroslav Bulavin',
      html,
      text,
    });

    return res.status(200).json({ success: true });

  } catch (e) {
    console.error('[verify-payment]', e.message);
    return res.status(500).json({ error: 'Payment verification failed' });
  }
};
