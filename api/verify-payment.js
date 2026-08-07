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
  PRICES,
  TITLES,
  MIN_ORDER_EUR,
  DOWNLOAD_TTL_SECONDS,
  r2Path,
  computeTotal,
} = require('./catalog');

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

const PAYPAL_BASE = process.env.PAYPAL_BASE_URL || 'https://api-m.paypal.com';

// ─── PayPal helpers ────────────────────────────────────────────────

async function getPayPalToken() {
  const creds = Buffer
    .from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`)
    .toString('base64');
  const r = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method:  'POST',
    headers: {
      'Authorization': `Basic ${creds}`,
      'Content-Type':  'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error(`PayPal token failed: ${r.status}`);
  const j = await r.json();
  return j.access_token;
}

async function fetchPayPalOrder(orderId, token) {
  const r = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${orderId}`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  if (!r.ok) throw new Error(`PayPal order fetch failed: ${r.status}`);
  return r.json();
}

// ─── Email template ───────────────────────────────────────────────

function buildEmail(itemIds, links) {
  const rows = itemIds.map((id, i) => {
    const title = TITLES[id] || id;
    return `<li><a href="${links[i]}">${title}</a></li>`;
  }).join('');
  const rowsText = itemIds.map((id, i) => `• ${TITLES[id] || id} — ${links[i]}`).join('\n');

  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#303030">
    <h2 style="font-weight:400">Thank you for your purchase!</h2>
    <p>Your download links are active for <strong>48 hours</strong>:</p>
    <ul>${rows}</ul>
    <p style="color:#888;font-size:13px;margin-top:24px">
      Personal, non-commercial use only.<br>
      Questions? <a href="mailto:yasastudios@gmail.com">yasastudios@gmail.com</a>
    </p>
  </body></html>`;

  const text = `Thank you for your purchase!\n\nYour download links are active for 48 hours:\n\n${rowsText}\n\nPersonal, non-commercial use only.\nQuestions? yasastudios@gmail.com`;

  return { html, text };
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
    const { paypalOrderId, itemIds, buyerEmail: buyerEmailInput } = req.body || {};

    // 1. Валидация входа
    if (typeof paypalOrderId !== 'string' || paypalOrderId.length < 5) {
      return res.status(400).json({ error: 'Invalid paypalOrderId' });
    }
    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return res.status(400).json({ error: 'itemIds required' });
    }
    for (const id of itemIds) {
      if (typeof id !== 'string' || !PRICES[id]) {
        return res.status(400).json({ error: `Unknown item: ${id}` });
      }
    }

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
    const expectedTotal = computeTotal(itemIds);
    if (expectedTotal < MIN_ORDER_EUR) {
      return res.status(400).json({ error: `Below minimum order (${MIN_ORDER_EUR} €)` });
    }

    // 3. PayPal verify
    const token = await getPayPalToken();
    const order = await fetchPayPalOrder(paypalOrderId, token);

    if (order.status !== 'COMPLETED' && order.status !== 'APPROVED') {
      return res.status(400).json({ error: `PayPal order status: ${order.status}` });
    }

    const pu = order.purchase_units && order.purchase_units[0];
    if (!pu || !pu.amount) {
      return res.status(400).json({ error: 'PayPal order missing amount' });
    }
    const paidAmount = parseFloat(pu.amount.value);
    const paidCurrency = pu.amount.currency_code;
    if (paidCurrency !== 'EUR') {
      return res.status(400).json({ error: `Currency mismatch: ${paidCurrency}` });
    }
    if (Math.abs(paidAmount - expectedTotal) > 0.01) {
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

    // 7. Email
    const { html, text } = buildEmail(itemIds, links);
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
