import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.js';
import { MailService } from './mail.service.js';

/** Builds a MailService with a stubbed Nodemailer transporter. */
function makeService(spy?: ReturnType<typeof vi.fn>) {
  const sendMail = spy ?? vi.fn().mockResolvedValue({ messageId: 'test-id' });
  const service = new MailService({ SMTP_USER: 'test@gmail.com', SMTP_PASS: 'app-pass', SMTP_HOST: 'smtp.gmail.com', SMTP_PORT: 587, MAIL_FROM_EMAIL: 'test@gmail.com', MAIL_FROM_NAME: 'Elite Events' } as Env);
  // Replace the real transporter with a stub (avoids actual network calls)
  (service as unknown as { transporter: { sendMail: typeof sendMail } }).transporter = { sendMail };
  return { service, sendMail };
}

afterEach(() => vi.clearAllMocks());

describe('MailService', () => {
  it('is disabled and logs when SMTP_USER/PASS are absent', async () => {
    const service = new MailService({ SMTP_HOST: 'smtp.gmail.com', SMTP_PORT: 587, MAIL_FROM_EMAIL: 'no-reply@x.dev', MAIL_FROM_NAME: 'Elite Events' } as Env);
    expect(service.enabled).toBe(false);
    // Should not throw, just log
    await service.verifyEmail({ email: 'a@b.com', name: 'Test' }, 'http://example.com');
  });

  it('is enabled and calls sendMail when SMTP credentials are present', async () => {
    const { service, sendMail } = makeService();
    expect(service.enabled).toBe(true);
    await service.verifyEmail({ email: 'a@b.com', name: 'Abebe' }, 'http://example.com/verify');
    expect(sendMail).toHaveBeenCalledOnce();
    const opts = sendMail.mock.calls[0][0];
    expect(opts.to).toBe('"Abebe" <a@b.com>');
    expect(opts.subject).toBe('Confirm your Elite Events email');
    expect(opts.html).toContain('Confirm email');
  });

  it('attaches the QR PNG and escapes HTML in the event title', async () => {
    const { service, sendMail } = makeService();
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    await service.bookingConfirmed(
      { email: 'a@b.dev', name: 'Abebe' },
      { eventTitle: '<Jazz & Blues>', quantity: 2, ticketsUrl: 'http://localhost:3000/tickets', when: 'Friday', venue: 'Fendika, Addis Ababa', qrToken: 'ES-abc', qrPng: png },
    );
    const opts = sendMail.mock.calls[0][0];
    expect(opts.attachments).toHaveLength(1);
    expect(opts.attachments[0].filename).toBe('ticket-qr.png');
    expect(opts.attachments[0].content).toEqual(png);
    expect(opts.html).toContain('&lt;Jazz &amp; Blues&gt;');
    expect(opts.text).toContain('admits 2 tickets');
  });

  it('never exposes SMTP_PASS in error logs', async () => {
    const sendMail = vi.fn().mockRejectedValue(new Error('535 auth(user=test@gmail.com pass=hunter2) failed'));
    const { service } = makeService(sendMail);
    const errorSpy = vi.spyOn((service as unknown as { log: { error: typeof vi.fn } }).log, 'error');
    await expect(service.verifyEmail({ email: 'a@b.com', name: 'T' }, 'http://x.com')).rejects.toThrow('Email could not be sent');
    const logged: string = errorSpy.mock.calls[0][0] as string;
    expect(logged).not.toContain('hunter2');
    expect(logged).toContain('auth(…)');
  });

  it('syncNewsletterContact is a no-op (Brevo removed)', async () => {
    const { service } = makeService();
    // Should resolve without error and without calling sendMail
    await service.syncNewsletterContact('a@b.com', true);
    await service.syncNewsletterContact('a@b.com', false);
  });
});
