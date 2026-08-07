/**
 * POST /api/collab-submit
 *
 * Body: { email: string, contacts?: string, description?: string }
 *
 * Обрабатывает форму «apply form» с главной страницы. Отправляет письмо на
 * yasastudios@gmail.com с темой `suggestions #<ID>`, где ID — timestamp
 * (YYYYMMDD-HHMMSS UTC). Reply-To выставляется на email отправителя, чтобы
 * ответ пришёл сразу ему.
 *
 * Никакой БД — заявка живёт только в почтовом ящике yasastudios@gmail.com.
 * Rate-limit тоже не делаем на этом этапе (форма скрыта под hero-fold,
 * абузить будут редко; если начнут — навесим capture/hCaptcha).
 *
 * Env vars используются те же, что у verify-payment.js (RESEND_API_KEY,
 * FROM_EMAIL, ALLOWED_ORIGIN). Ничего не пересекается с verify-payment
 * логикой — оба endpoint независимые.
 */

const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RECIPIENT = 'yasastudios@gmail.com';

/** ID вида "20260807-142530" — UTC, всегда уникален в пределах секунды. */
function makeId() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) + '-' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds())
  );
}

/** Простой HTML-эскейп для пользовательских строк в письме. */
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = async function handler(req, res) {
  // CORS
  const origin = process.env.ALLOWED_ORIGIN || '*';
  res.setHeader('Access-Control-Allow-Origin',  origin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST')    return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = req.body || {};
    const email       = typeof body.email       === 'string' ? body.email.trim()       : '';
    const contacts    = typeof body.contacts    === 'string' ? body.contacts.trim()    : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    if (!email || !EMAIL_RE.test(email) || email.length > 254) {
      return res.status(400).json({ error: 'Invalid email' });
    }
    /* Мягкие лимиты — защищают от совсем мусорных больших POST-ов. */
    if (contacts.length    > 500)  return res.status(400).json({ error: 'contacts too long' });
    if (description.length > 5000) return res.status(400).json({ error: 'description too long' });

    const id = makeId();
    const subject = `suggestions #${id}`;

    const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#303030;line-height:1.5">
      <h2 style="font-weight:400;margin:0 0 16px">New collaboration request · #${id}</h2>
      <p style="margin:0 0 8px"><strong>Email:</strong> <a href="mailto:${esc(email)}">${esc(email)}</a></p>
      ${contacts    ? `<p style="margin:0 0 8px"><strong>Contacts:</strong> ${esc(contacts)}</p>` : ''}
      ${description ? `<p style="margin:16px 0 8px"><strong>Description:</strong></p><div style="white-space:pre-wrap;padding:12px;background:#f6f6f6;border-radius:6px">${esc(description)}</div>` : ''}
      <p style="color:#888;font-size:12px;margin-top:24px">Submitted via yarbulavin.com — Reply directly to respond to sender.</p>
    </body></html>`;

    const text =
      `New collaboration request · #${id}\n\n` +
      `Email: ${email}\n` +
      (contacts    ? `Contacts: ${contacts}\n`               : '') +
      (description ? `\nDescription:\n${description}\n`      : '') +
      `\n— Submitted via yarbulavin.com`;

    await resend.emails.send({
      from:     process.env.FROM_EMAIL,          // orders@yarbulavin.com (уже настроен DKIM)
      to:       RECIPIENT,
      reply_to: email,                            // клик Reply в Gmail → уходит отправителю
      subject,
      html,
      text,
    });

    return res.status(200).json({ success: true, id });

  } catch (e) {
    console.error('[collab-submit]', e.message);
    return res.status(500).json({ error: 'Submit failed' });
  }
};
