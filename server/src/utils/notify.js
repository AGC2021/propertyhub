import nodemailer from 'nodemailer';

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST) return null;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

// Sends an email if SMTP is configured; otherwise logs it so development works without credentials.
export async function sendEmail({ to, subject, text, html, attachments }) {
  const t = getTransporter();
  if (!t) {
    console.log(`[email:not-sent, SMTP not configured] to=${to} subject="${subject}"`);
    return { sent: false, reason: 'SMTP not configured' };
  }
  await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html, attachments });
  return { sent: true };
}

// WhatsApp click-to-chat link (works without any API account). Phase 3 replaces this with the Business Cloud API.
export function whatsappLink(phone, message) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) digits = '91' + digits; // default to India
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
