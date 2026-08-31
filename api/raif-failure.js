/**
 * POST /api/raif-failure  (also accepts GET for direct visits)
 *
 * Gateway redirects the customer here after a failed or cancelled
 * transaction. We render a plain HTML page explaining what happened
 * and let the user return to the cart to try again.
 */

// Common TranCode → message map (from Shop_Gateway_Interface_Token §8)
const TRAN_MESSAGES = {
  '105': 'Transaction not allowed by the issuing bank.',
  '116': 'Insufficient funds on the card.',
  '111': 'Card number is not recognised.',
  '108': 'Card reported lost or stolen.',
  '101': 'Wrong expiration date.',
  '130': 'Spending limit exceeded.',
  '290': 'Issuing bank temporarily unavailable.',
  '291': 'Technical or communication problem.',
  '401': 'Format error.',
  '402': 'Merchant configuration problem.',
  '403': '3-D Secure directory server connection error.',
  '404': 'Cardholder authentication failed.',
  '405': 'Signature error.',
  '501': 'Payment cancelled by the user.',
  '502': 'Browser session expired.',
  '503': 'Transaction cancelled by the merchant.',
};

module.exports = function handler(req, res) {
  const p        = req.body || {};
  const orderId  = (p.OrderID || '').toString().replace(/[<>&"']/g, '');
  const tranCode = (p.TranCode || '').toString().replace(/[<>&"']/g, '');
  const reason   = TRAN_MESSAGES[tranCode] || 'The transaction was not completed.';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Payment not completed — Yaroslav Bulavin</title>
  <link rel="stylesheet" href="/css/tokens.css">
  <link rel="stylesheet" href="/css/reset.css">
  <link rel="stylesheet" href="/css/layout.css">
  <link rel="stylesheet" href="/css/main-page.css">
  <style>
    .raif-status { max-width: 620px; margin: 12vh auto; padding: 0 5.208vw; text-align: center; }
    .raif-status h1 { font-family: var(--font-display); font-weight: 400; font-size: 2.5vw; margin-bottom: 1.5vw; color: #c62828; }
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
    <h1>Payment not completed</h1>
    <p>${reason}</p>
    <p>Your card has not been charged. You can return to the cart and try again — either with the same card or a different payment method (PayPal).</p>
    ${orderId ? `<p class="ref">Order reference: ${orderId}${tranCode ? ' · code ' + tranCode : ''}</p>` : ''}
    <a href="/cart.html" class="mp-pill">back to cart</a>
  </main>
</body>
</html>`);
};
