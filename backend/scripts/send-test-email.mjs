/**
 * Sends one test email to verify your Gmail SMTP configuration.
 *
 * Usage (from the backend/ directory):
 *   node --env-file=.env scripts/send-test-email.mjs you@example.com
 *
 * It reads SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM_EMAIL from .env.
 * Never prints or logs the password.
 */
import nodemailer from 'nodemailer';

const to = process.argv[2];
if (!to || !to.includes('@')) {
  console.error('Usage: node --env-file=.env scripts/send-test-email.mjs <recipient@example.com>');
  process.exit(1);
}

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM_EMAIL, MAIL_FROM_NAME } = process.env;

if (!SMTP_USER || !SMTP_PASS) {
  console.error(
    'SMTP_USER and SMTP_PASS are not set in .env.\n' +
    'Fill them in first (see .env.example for instructions), then run this script again.',
  );
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host: SMTP_HOST || 'smtp.gmail.com',
  port: Number(SMTP_PORT) || 587,
  secure: false,
  requireTLS: true,
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

console.log(`Connecting to ${SMTP_HOST || 'smtp.gmail.com'}:${SMTP_PORT || 587} as ${SMTP_USER} …`);

try {
  await transporter.verify();
  console.log('SMTP connection OK. Sending test email …');

  const info = await transporter.sendMail({
    from: `"${MAIL_FROM_NAME || 'Elite Events'}" <${MAIL_FROM_EMAIL || SMTP_USER}>`,
    to,
    subject: 'Elite Events — SMTP test email',
    text: 'This is a test email from your Elite Events backend. If you see it, Gmail SMTP is working correctly.',
    html: '<p>This is a test email from your <b>Elite Events</b> backend.</p><p>If you see it, Gmail SMTP is working correctly.</p>',
  });

  console.log(`✓ Email sent! Message-Id: ${info.messageId}`);
} catch (err) {
  // Never print the full error object — it may contain auth details in some SMTP clients
  const msg = err instanceof Error ? err.message.replace(/auth[^)]*\)/gi, 'auth(…)') : String(err);
  console.error(`✗ Failed: ${msg}`);
  console.error('Common fixes:');
  console.error('  • Enable "App Passwords" in your Google Account (requires 2FA).');
  console.error('  • Use the 16-character App Password as SMTP_PASS, not your Google sign-in password.');
  console.error('  • MAIL_FROM_EMAIL must be the same address as SMTP_USER.');
  process.exit(1);
}
