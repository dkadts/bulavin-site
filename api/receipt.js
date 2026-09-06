/**
 * Shared receipt-email template used by both payment endpoints
 * (api/verify-payment.js for PayPal and api/raif-notify.js for Raiffeisen).
 *
 * buildReceiptEmail({ itemIds, links, receipt }) → { html, text }
 *
 * `receipt` shape (all strings, pre-formatted for display):
 *   {
 *     orderId,        // e.g. "Bmtj47b0va3b4fa" or "9AB12345CD678901E"
 *     date,           // "2026-09-06 14:22 UTC"
 *     amount,         // "€ 14.00"  or  "1,641.00 RSD (≈ € 14.00)"
 *     method,         // "PayPal"  or  "Card **** **** **** 0011 · Raiffeisen banka a.d. Beograd"
 *     approvalCode?,  // "415204"       (card only)
 *     rrn?,           // "624423509014" (card only)
 *   }
 */

const { TITLES } = require('./catalog');

const MERCHANT_FOOTER_HTML = `<div style="margin-top:32px;padding-top:16px;border-top:1px solid #e6e6e6;color:#888;font-size:12px;line-height:1.55">
  <strong style="color:#303030;font-weight:600">Yaroslav Bulavin</strong> · Preduzetnik (Sole Proprietorship)<br>
  Hajduk Veljkova 3, Banja Koviljača, Republika Srbija<br>
  MB 66799328 · PIB 113402576 · Šifra delatnosti 5911<br>
  <a href="mailto:yasastudios@gmail.com" style="color:#888">yasastudios@gmail.com</a> · +381 64 506 2808 · <a href="https://yarbulavin.com" style="color:#888">yarbulavin.com</a>
</div>`;

const MERCHANT_FOOTER_TEXT = [
  '',
  '—',
  'Yaroslav Bulavin · Preduzetnik (Sole Proprietorship)',
  'Hajduk Veljkova 3, Banja Koviljača, Republika Srbija',
  'MB 66799328 · PIB 113402576 · Šifra delatnosti 5911',
  'yasastudios@gmail.com · +381 64 506 2808 · yarbulavin.com',
].join('\n');

/** yyMMddHHmmss → "YYYY-MM-DD HH:mm UTC" — helper for callers with UPC-style timestamps. */
function formatPurchaseTime(pt) {
  if (!pt || pt.length < 12) return '';
  return `20${pt.slice(0, 2)}-${pt.slice(2, 4)}-${pt.slice(4, 6)} ${pt.slice(6, 8)}:${pt.slice(8, 10)} UTC`;
}

/** ProxyPan "499999******0011" → "**** **** **** 0011". */
function maskCard(proxyPan) {
  if (!proxyPan) return '';
  return `**** **** **** ${proxyPan.slice(-4)}`;
}

/** Format a smallest-unit amount → readable string. currency: '978'=EUR, '941'=RSD. */
function formatAmount(minorAmount, currency) {
  const major = parseInt(minorAmount, 10) / 100;
  const withSep = major.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (currency === '978') return `€ ${withSep}`;
  if (currency === '941') return `${withSep} RSD`;
  return `${withSep} ${currency}`;
}

/** ISO-ish "now" fallback when the payment provider doesn't supply a timestamp. */
function nowUTC() {
  return new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

function buildReceiptEmail({ itemIds, links, receipt }) {
  const rows     = itemIds.map((id, i) => `<li><a href="${links[i]}">${TITLES[id] || id}</a></li>`).join('');
  const rowsText = itemIds.map((id, i) => `• ${TITLES[id] || id} — ${links[i]}`).join('\n');

  const detailPairs = [
    ['Order',         receipt.orderId],
    ['Date',          receipt.date],
    ['Amount',        receipt.amount],
    ['Method',        receipt.method],
    receipt.approvalCode && ['Approval code', receipt.approvalCode],
    receipt.rrn         && ['RRN',           receipt.rrn],
  ].filter(Boolean);

  const receiptHtml = detailPairs.map(([k, v]) =>
    `<tr><td style="padding:4px 12px 4px 0;color:#888;font-size:13px;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:4px 0;font-size:13px;color:#303030">${v}</td></tr>`
  ).join('');
  const receiptText = detailPairs.map(([k, v]) => `${k.padEnd(15)} ${String(v).replace(/&nbsp;/g, ' ')}`).join('\n');

  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#303030;line-height:1.55;max-width:640px;margin:0 auto;padding:24px">
    <h2 style="font-weight:400;margin:0 0 16px">Payment confirmation</h2>
    <p style="margin:0 0 16px">Thank you for your purchase! Your payment has been received.</p>

    <table style="margin:0 0 24px;border-collapse:collapse">${receiptHtml}</table>

    <p style="margin:0 0 8px"><strong>Your items</strong> — one-time download link active for <strong>48 hours</strong>:</p>
    <ul style="margin:0 0 20px">${rows}</ul>

    <div style="margin-top:24px;padding:20px 24px;border:1px solid #e6d7a8;background:#fdf8e7;border-radius:6px">
      <p style="margin:0 0 14px;font-weight:600;font-size:15px">Important — please read before use</p>

      <p style="margin:0 0 6px"><strong>File format:</strong> MP4 · 1080 × 1920 · 30 fps</p>
      <p style="margin:0 0 18px">The download link is one-time and expires in <strong>48 hours</strong>.</p>

      <p style="margin:0 0 8px;font-weight:600">How to set the video as a live wallpaper</p>
      <p style="margin:0 0 18px">Because iOS and Android don't natively support MP4 as a system wallpaper, you'll most likely need a third-party app. The exact steps depend on your device model and OS version.</p>

      <p style="margin:0 0 6px;font-weight:600">Android</p>
      <p style="margin:0 0 6px">Some Android versions include a built-in "Video Wallpaper" option in the wallpaper settings.</p>
      <p style="margin:0 0 18px">If yours doesn't, use a free app from Google Play such as <strong>Video Live Wallpaper</strong> or <strong>Wallpaper Engine</strong>.</p>

      <p style="margin:0 0 6px;font-weight:600">iPhone</p>
      <p style="margin:0 0 12px">iOS only accepts <strong>Live Photos</strong> as animated wallpapers, so the MP4 needs to be converted first. You have three options:</p>

      <p style="margin:0 0 4px"><strong>Option 1 &mdash; Dedicated converter apps</strong></p>
      <p style="margin:0 0 12px">Use an app like <strong>intoLive</strong>, <strong>Live Wallpapers Maker</strong>, or <strong>VideoToLive</strong> to convert a segment of the video into a Live Photo, then set it as your wallpaper.</p>

      <p style="margin:0 0 4px"><strong>Option 2 &mdash; TikTok</strong></p>
      <p style="margin:0 0 12px">Upload the video to TikTok (a private, self-only post works fine). Tap <strong>Share &rarr; Save as Live Photo</strong>. The clip will be saved to your Photos as a Live Photo.</p>

      <p style="margin:0 0 4px"><strong>Option 3 &mdash; GIPHY</strong></p>
      <p style="margin:0 0 18px">Convert the video to a GIF via GIPHY, then use its <strong>Convert to Live Photo</strong> save option.</p>

      <p style="margin:0;color:#6b6b6b;font-size:13px">A Live Photo can only hold about 1 second of video, so only a short segment of the clip will play as your wallpaper. At the time of writing, there is no known way to set a long video as a native iPhone system wallpaper.</p>
    </div>

    <p style="color:#888;font-size:13px;margin-top:24px">
      Files are licensed for personal, non-commercial use only. Please keep this email as your proof of purchase.<br>
      Questions? <a href="mailto:yasastudios@gmail.com">yasastudios@gmail.com</a>
    </p>

    ${MERCHANT_FOOTER_HTML}
  </body></html>`;

  const text = [
    'PAYMENT CONFIRMATION',
    '',
    'Thank you for your purchase! Your payment has been received.',
    '',
    receiptText,
    '',
    'Your items — one-time download link active for 48 hours:',
    '',
    rowsText,
    '',
    '--- Important — please read before use ---',
    '',
    'File format: MP4 · 1080 × 1920 · 30 fps',
    'The download link is one-time and expires in 48 hours.',
    '',
    'How to set the video as a live wallpaper',
    'Because iOS and Android don\'t natively support MP4 as a system wallpaper, you\'ll most likely need a third-party app.',
    '',
    'Android — some versions include a built-in "Video Wallpaper" option. If yours doesn\'t, use Video Live Wallpaper or Wallpaper Engine from Google Play.',
    '',
    'iPhone — iOS only accepts Live Photos as animated wallpapers. Options:',
    '  1. Converter apps: intoLive, Live Wallpapers Maker, VideoToLive.',
    '  2. TikTok: upload privately, then Share → Save as Live Photo.',
    '  3. GIPHY: convert to GIF, then use Convert to Live Photo.',
    'Note: a Live Photo can only hold about 1 second of video.',
    '',
    'Files are licensed for personal, non-commercial use only. Please keep this email as your proof of purchase.',
    'Questions? yasastudios@gmail.com',
    MERCHANT_FOOTER_TEXT,
  ].join('\n');

  return { html, text };
}

module.exports = {
  buildReceiptEmail,
  formatPurchaseTime,
  maskCard,
  formatAmount,
  nowUTC,
};
