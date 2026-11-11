/**
 * POST /api/admin-resend-order
 *
 * One-off admin utility to re-send the receipt + download-links email for
 * an already-paid order. Useful when a customer says "I didn't receive it"
 * and Resend confirms Delivered (so it's a spam-filter issue on their side
 * or a wrong email typo) — we can resend to the same or a different address.
 *
 * Body:
 *   {
 *     orderId?:      string,   // Supabase primary key (uuid) — preferred lookup
 *     paypalOrderId?: string,  // OR the PayPal order id
 *     raifOrderId?:  string,   // OR the Raiffeisen order id
 *     overrideEmail?: string,  // optional — send to a different address
 *     bonusItemIds?: string[], // optional — extra items to bundle (goodwill)
 *   }
 *
 * Auth: Authorization: Bearer <ADMIN_RESEND_TOKEN>  (env var)
 *
 * Returns 200 { success: true, sentTo, itemCount } on success.
 */

const {
  PRICES, TITLES, DOWNLOAD_TTL_SECONDS, r2Path, isFreeWallpaper,
} = require('./catalog');
const { buildReceiptEmail, nowUTC } = require('./receipt');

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

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const expectedToken = process.env.ADMIN_RESEND_TOKEN;
  if (!expectedToken) return res.status(503).json({ error: 'ADMIN_RESEND_TOKEN not configured' });

  const auth = req.headers['authorization'] || '';
  if (auth !== `Bearer ${expectedToken}`) return res.status(401).json({ error: 'unauthorized' });

  try {
    const { orderId, paypalOrderId, raifOrderId, overrideEmail, bonusItemIds } = req.body || {};
    if (!orderId && !paypalOrderId && !raifOrderId) {
      return res.status(400).json({ error: 'orderId (uuid), paypalOrderId or raifOrderId required' });
    }

    // Look up order — prefer uuid, then paypal id, then raif id
    const column =
      orderId       ? 'id'               :
      paypalOrderId ? 'paypal_order_id'  :
                      'raif_order_id';
    const value = orderId || paypalOrderId || raifOrderId;
    const { data: order, error: fetchErr } = await supabase
      .from('orders')
      .select('*')
      .eq(column, value)
      .maybeSingle();

    if (fetchErr) return res.status(500).json({ error: 'DB lookup failed', detail: fetchErr.message });
    if (!order)   return res.status(404).json({ error: 'Order not found' });
    if (order.status !== 'paid') return res.status(400).json({ error: `Order status is '${order.status}', not 'paid'` });

    // Merge original items + optional bonus items (dedupe)
    const items = Array.from(new Set([...(order.items || []), ...(Array.isArray(bonusItemIds) ? bonusItemIds : [])]));
    for (const id of items) {
      if (!Object.hasOwn(PRICES, id) && !isFreeWallpaper(id)) return res.status(400).json({ error: `Item '${id}' not in catalog` });
    }

    const buyerEmail = (overrideEmail && overrideEmail.trim()) || order.buyer_email;
    if (!buyerEmail) return res.status(400).json({ error: 'No email available' });

    // Fresh presigned R2 URLs (48h)
    const safeName = s => (TITLES[s] || s).replace(/[^A-Za-z0-9._ -]/g, '_');
    const links = await Promise.all(
      items.map(id => getSignedUrl(
        s3,
        new GetObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key:    r2Path(id),
          ResponseContentDisposition: `attachment; filename="${safeName(id)}.mp4"`,
        }),
        { expiresIn: DOWNLOAD_TTL_SECONDS }
      ))
    );

    // Build receipt — use whatever payment method the original order used
    const isRaif = !!order.raif_order_id;
    const receipt = {
      orderId: order.raif_order_id || order.paypal_order_id,
      date:    order.created_at ? new Date(order.created_at).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : nowUTC(),
      amount:  `€ ${Number(order.total_eur).toFixed(2)}`,
      method:  isRaif ? 'Card · Raiffeisen banka a.d. Beograd' : 'PayPal',
      approvalCode: order.raif_approval_code || undefined,
      rrn:          order.raif_rrn          || undefined,
    };

    const { html, text } = buildReceiptEmail({ itemIds: items, links, receipt });

    await resend.emails.send({
      from:     process.env.FROM_EMAIL,
      reply_to: process.env.REPLY_TO_EMAIL || 'yasastudios@gmail.com',
      to:       buyerEmail,
      subject:  'Your wallpapers from Yaroslav Bulavin (resent)',
      html,
      text,
    });

    return res.status(200).json({ success: true, sentTo: buyerEmail, itemCount: items.length });
  } catch (e) {
    console.error('[admin-resend-order]', e.message);
    return res.status(500).json({ error: 'Resend failed', detail: e.message });
  }
};
