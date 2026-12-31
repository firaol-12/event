import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.js';
import { MailService } from './mail.service.js';
afterEach(() => vi.unstubAllGlobals());
describe('MailService.bookingConfirmed', () => {
  it('sends the QR ticket to Brevo as a PNG attachment and escapes the event title', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    const mail = new MailService({ BREVO_API_KEY: 'k', MAIL_FROM_EMAIL: 'no-reply@x.dev', MAIL_FROM_NAME: 'Elite Events' } as Env);
    const png = Buffer.from('89504e470d0a1a0a', 'hex');
    await mail.bookingConfirmed(
      { email: 'a@b.dev', name: 'Abebe' },
      { eventTitle: '<Jazz & Blues>', quantity: 2, ticketsUrl: 'http://localhost:3000/tickets', when: 'Friday', venue: 'Fendika, Addis Ababa', qrToken: 'ES-abc', qrPng: png },
    );
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    expect(body.attachment).toEqual([{ name: 'ticket-qr.png', content: png.toString('base64') }]);
    expect(body.htmlContent).toContain('&lt;Jazz &amp; Blues&gt;');
    expect(body.htmlContent).toContain('ES-abc');
    expect(body.textContent).toContain('admits 2 tickets');
  });
});
