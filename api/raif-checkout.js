/**
 * POST /api/raif-checkout
 *
 * Body:     { itemIds: string[], buyerEmail?: string }
 * Returns:  { gatewayUrl, fields: { Version, MerchantID, TerminalID, TotalAmount, Currency, Locale, PurchaseTime, OrderID, Signature } }
 *
 * Flow:
 *   1. Validate itemIds against server-side catalog
 *   2. computeTotal → convert EUR to cents (TotalAmount is in smallest currency units)
 *   3. Generate short OrderID (≤ 20 bytes)
 *   4. Build datastring per UPC spec (auto-realization, no Delay/Alt fields, empty SD):
 *        `${MID};${TID};${PurchaseTime};${OrderID};${Currency};${TotalAmount};;`
 *   5. Sign with RSA-SHA1 using RAIF_PRIVATE_KEY_PEM → base64
 *   6. Insert order awaiting payment into Supabase (raif_order_id UNIQUE)
 *   7. Return form fields to the client — client auto-submits POST to gatewayUrl
 */

const crypto = require('crypto');
const { MIN_ORDER_EUR, checkoutPricing } = require('./catalog');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  { auth: { persistSession: false } }
);

const GATEWAY_URL   = process.env.RAIF_GATEWAY_URL   || 'https://ecg.test.upc.ua/rbrs/pay';
const MERCHANT_ID   = process.env.RAIF_MERCHANT_ID;
const TERMINAL_ID   = process.env.RAIF_TERMINAL_ID;
const CURRENCY      = process.env.RAIF_CURRENCY      || '941';        // 941=RSD, 978=EUR
const PRIVATE_KEY   = process.env.RAIF_PRIVATE_KEY_PEM;               // multi-line PEM

// EUR→RSD conversion rate (NBS middle rate, update periodically or read from API).
// Only used when CURRENCY=941; when CURRENCY=978 the totalEur is sent as-is.
const EUR_TO_RSD = parseFloat(process.env.RAIF_EUR_TO_RSD_RATE || '117.20');

/**
 * Convert cart total (EUR) to the amount+currency the gateway expects.
 * Returns { amountMinor, chargedCurrencyMinor, displayCurrency } where amountMinor
 * is the amount in the smallest units (cents for EUR, para for RSD).
 */
function convertForGateway(totalEur) {
  if (CURRENCY === '978') return { amountMinor: Math.round(totalEur * 100), chargedInRsd: null };
  // Serbian dinar — round to whole RSD, then × 100 (para) for UPC's smallest-unit format.
  const totalRsd = Math.round(totalEur * EUR_TO_RSD);
  return { amountMinor: totalRsd * 100, chargedInRsd: totalRsd };
}

/** yyMMddHHmmss (UTC) — 12 digits, matches UPC spec. */
function purchaseTimeUTC() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return (
    String(d.getUTCFullYear()).slice(-2) +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds())
  );
}

/** Short unique OrderID ≤ 20 bytes: "B" + base36(ms) + 6 hex. Example: "Blz3n8k1a4f21c". */
function generateOrderId() {
  return 'B' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
}

/** Sign the datastring with our RSA private key (SHA-512, PKCS#1 v1.5) → base64.
 *  UPC uses SHA-512 for both directions (confirmed by Data Signature API docs —
 *  private key file even named privateKey512.pem in their sample). */
function signRSA(data, pem) {
  const signer = crypto.createSign('RSA-SHA512');
  signer.update(data, 'utf8');
  return signer.sign(pem, 'base64');
}

module.exports = async function handler(req, res) {
  const origin = process.env.ALLOWED_ORIGIN || '*';
  res.setHeader('Access-Control-Allow-Origin',  origin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST')    return res.status(405).json({ error: 'Method not allowed' });

  if (!MERCHANT_ID || !TERMINAL_ID || !PRIVATE_KEY) {
    return res.status(500).json({ error: 'Raiffeisen gateway not configured' });
  }

  try {
    const { itemIds, buyerEmail, donations, donationAmount } = req.body || {};
    const pricing = checkoutPricing(itemIds, donations, donationAmount);
    if (!pricing) return res.status(400).json({ error: 'Invalid cart items or donation' });
    const { donation } = pricing;

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let email = null;
    if (typeof buyerEmail === 'string') {
      const trimmed = buyerEmail.trim();
      if (!trimmed || !EMAIL_RE.test(trimmed) || trimmed.length > 254) {
        return res.status(400).json({ error: 'Invalid buyerEmail' });
      }
      email = trimmed;
    }
    if (!email) return res.status(400).json({ error: 'buyerEmail required' });

    const totalEur = pricing.total;
    if (!donation && totalEur < MIN_ORDER_EUR) {
      return res.status(400).json({ error: `Below minimum order (${MIN_ORDER_EUR} €)` });
    }
    const { amountMinor: totalMinor, chargedInRsd } = convertForGateway(totalEur);

    const orderId      = generateOrderId();
    const purchaseTime = purchaseTimeUTC();

    // Datastring: MID;TID;PT;OrderId;Currency;Amount;SD; (SD empty, no Delay/Alt)
    const dataString = `${MERCHANT_ID};${TERMINAL_ID};${purchaseTime};${orderId};${CURRENCY};${totalMinor};;`;
    const signature  = signRSA(dataString, PRIVATE_KEY);

    const { error: dbError } = await supabase.from('orders').insert({
      raif_order_id: orderId,
      buyer_email:   email,
      items:         itemIds,
      total_eur:     totalEur,
      // The buyer has explicitly started card checkout. The bank notification
      // will move this to paid/failed; stale attempts are expired by raif-expire.
      status:        'awaiting_payment',
      provider:      'raiffeisen',
    });
    if (dbError && dbError.code !== '23505') {
      console.error('[raif-checkout supabase]', dbError);
      return res.status(500).json({ error: 'Order save failed' });
    }

    return res.status(200).json({
      gatewayUrl: GATEWAY_URL,
      fields: {
        Version:      '1',
        MerchantID:   MERCHANT_ID,
        TerminalID:   TERMINAL_ID,
        TotalAmount:  String(totalMinor),
        Currency:     CURRENCY,
        Locale:       'EN',
        PurchaseTime: purchaseTime,
        OrderID:      orderId,
        Signature:    signature,
      },
    });

  } catch (e) {
    console.error('[raif-checkout]', e.message);
    return res.status(500).json({ error: 'Checkout init failed' });
  }
};
