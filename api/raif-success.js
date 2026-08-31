/**
 * POST /api/raif-success  (also accepts GET for direct visits)
 *
 * Gateway redirects the customer's browser here with a form POST after a
 * successful transaction. We render a plain HTML page confirming the
 * payment and directing the user to check their email for download links.
 * (The authoritative success/deliver step is /api/raif-notify — this page
 * is UX only.)
 */

module.exports = function handler(req, res) {
  const p        = req.body || {};
  const orderId  = (p.OrderID || '').toString().replace(/[<>&"']/g, '');
  const tranCode = (p.TranCode || '').toString().replace(/[<>&"']/g, '');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment received — Yaroslav Bulavin</title>
  <link rel="stylesheet" href="/css/tokens.css">
  <link rel="stylesheet" href="/css/reset.css">
  <link rel="stylesheet" href="/css/layout.css">
  <link rel="stylesheet" href="/css/main-page.css">
  <style>
    .raif-status { max-width: 620px; margin: 12vh auto; padding: 0 5.208vw; text-align: center; }
    .raif-status h1 { font-family: var(--font-display); font-weight: 400; font-size: 2.5vw; margin-bottom: 1.5vw; color: #303030; }
    .raif-status p  { font-family: var(--font-display); font-size: 1.25vw; line-height: 1.5; color: #303030; margin: 0.8vw 0; }
    .raif-status .ref { font-family: var(--font-ui); color: #888; font-size: 0.95vw; }
    .raif-status a.mp-pill { display: inline-block; margin-top: 2vw; }
    @media (max-width: 900px) {
      .raif-status h1 { font-size: 7vw; }
      .raif-status p  { font-size: 4vw; }
      .raif-status .ref { font-size: 3.4vw; }
    }
  </style>
</head>
<body class="tos-page">
  <main class="raif-status">
    <h1>✓ Payment received</h1>
    <p>Thank you! Your card payment has been authorised successfully.</p>
    <p>Download links (valid for <strong>48 hours</strong>) have been sent to your email.
       Please check your inbox — and the spam folder just in case.</p>
    ${orderId ? `<p class="ref">Order reference: ${orderId}${tranCode ? ' · code ' + tranCode : ''}</p>` : ''}
    <a href="/wallpapers.html" class="mp-pill">back to wallpapers</a>
  </main>
  <script>try { sessionStorage.removeItem('raifOrder'); } catch (e) {}</script>
</body>
</html>`);
};
