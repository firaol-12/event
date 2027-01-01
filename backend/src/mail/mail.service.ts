import { Injectable, Logger } from '@nestjs/common';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';

export interface Mail {
  to: { email: string; name?: string };
  subject: string;
  html: string;
  text: string;
  /** Files attached to the email, e.g. the QR ticket as a PNG */
  attachments?: { name: string; content: Buffer }[];
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Sends transactional email through Brevo. Without BREVO_API_KEY, mails are logged instead. */
@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);

  constructor(@InjectEnv() private readonly env: Env) {}

  get enabled() {
    return !!this.env.BREVO_API_KEY;
  }

  async send(mail: Mail): Promise<void> {
    if (!this.env.BREVO_API_KEY) {
      const files = mail.attachments?.length ? `\n[attachments: ${mail.attachments.map((a) => a.name).join(', ')}]` : '';
      this.log.log(`[mail disabled] to=${mail.to.email} subject="${mail.subject}"\n${mail.text}${files}`);
      return;
    }
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': this.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: this.env.MAIL_FROM_EMAIL, name: this.env.MAIL_FROM_NAME },
        to: [mail.to],
        subject: mail.subject,
        htmlContent: mail.html,
        textContent: mail.text,
        ...(mail.attachments?.length ? { attachment: mail.attachments.map((a) => ({ name: a.name, content: a.content.toString('base64') })) } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      // Never log the API key or the full body; the status is enough to debug.
      this.log.error(`Brevo responded ${res.status} for "${mail.subject}"`);
      throw new Error('Email could not be sent');
    }
  }

  verifyEmail(to: { email: string; name: string }, link: string) {
    return this.send({
      to,
      subject: 'Confirm your Elite Events email',
      text: `Hi ${to.name},\n\nConfirm your email to activate your account:\n${link}\n\nThe link works for 24 hours.`,
      html: `<p>Hi ${escape(to.name)},</p><p>Confirm your email to activate your account:</p><p><a href="${escape(link)}">Confirm email</a></p><p>The link works for 24 hours.</p>`,
    });
  }

  passwordReset(to: { email: string; name: string }, link: string) {
    return this.send({
      to,
      subject: 'Reset your Elite Events password',
      text: `Hi ${to.name},\n\nSomeone asked to reset the password of your Elite Events account. If it was you, choose a new password here:\n${link}\n\nThe link works for 1 hour. If you didn't ask for this, you can ignore this email.`,
      html: `<p>Hi ${escape(to.name)},</p><p>Someone asked to reset the password of your Elite Events account. If it was you, choose a new password here:</p><p><a href="${escape(link)}">Reset password</a></p><p>The link works for 1 hour. If you didn't ask for this, you can ignore this email.</p>`,
    });
  }
  confirmNewEmail(to: { email: string; name: string }, link: string) {
    return this.send({
      to,
      subject: 'Confirm your new Elite Events email',
      text: `Hi ${to.name},\n\nConfirm that you want to use this address for your Elite Events account:\n${link}\n\nThe link works for 24 hours.`,
      html: `<p>Hi ${escape(to.name)},</p><p>Confirm that you want to use this address for your Elite Events account:</p><p><a href="${escape(link)}">Confirm new email</a></p><p>The link works for 24 hours.</p>`,
    });
  }
  emailChanged(to: { email: string; name: string }, newEmail: string) {
    return this.send({
      to,
      subject: 'Your Elite Events email was changed',
      text: `Hi ${to.name},\n\nYour Elite Events account now uses ${newEmail}. If you didn't do this, reply to this email right away.`,
      html: `<p>Hi ${escape(to.name)},</p><p>Your Elite Events account now uses <b>${escape(newEmail)}</b>. If you didn't do this, reply to this email right away.</p>`,
    });
  }
  eventCancelled(to: { email: string; name: string }, e: { eventTitle: string; refund: boolean; ticketsUrl: string }) {
    const refund = e.refund ? 'Your payment is being refunded to the card you used. It can take 5 to 10 days to show.' : '';
    return this.send({
      to,
      subject: `Cancelled: ${e.eventTitle}`,
      text: `Hi ${to.name},\n\nThe organizer cancelled ${e.eventTitle}. ${refund}\nYour bookings: ${e.ticketsUrl}`,
      html: `<p>Hi ${escape(to.name)},</p><p>The organizer cancelled <b>${escape(e.eventTitle)}</b>. ${escape(refund)}</p><p><a href="${escape(e.ticketsUrl)}">See your bookings</a></p>`,
    });
  }
  eventReminder(to: { email: string; name: string }, e: { eventTitle: string; when: string; venue: string; ticketsUrl: string }) {
    return this.send({
      to,
      subject: `Tomorrow: ${e.eventTitle}`,
      text: `Hi ${to.name},\n\n${e.eventTitle} starts ${e.when} at ${e.venue}.\nHave your QR ticket ready at the entrance: ${e.ticketsUrl}`,
      html: `<p>Hi ${escape(to.name)},</p><p><b>${escape(e.eventTitle)}</b> starts ${escape(e.when)} at ${escape(e.venue)}.</p><p><a href="${escape(e.ticketsUrl)}">Open your QR ticket</a></p>`,
    });
  }
  /**
   * The ticket email. The QR code goes in as a PNG attachment: Gmail and Outlook block
   * inline data: images, and an attachment also works offline at the door.
   */
  newsletterConfirm(email: string, links: { confirm: string; unsubscribe: string }) {
    return this.send({
      to: { email },
      subject: 'Confirm your Elite Events newsletter',
      text: `Hi,\n\nConfirm that you want event news from Elite Events:\n${links.confirm}\n\nIf you didn't sign up, ignore this email and nothing happens.\nUnsubscribe at any time: ${links.unsubscribe}`,
      html: `<p>Hi,</p><p>Confirm that you want event news from Elite Events:</p><p><a href="${escape(links.confirm)}">Confirm my subscription</a></p><p>If you didn't sign up, ignore this email and nothing happens.</p><p style="font-size:12px;color:#666"><a href="${escape(links.unsubscribe)}">Unsubscribe</a></p>`,
    });
  }
  newsletterWelcome(email: string, links: { events: string; unsubscribe: string }) {
    return this.send({
      to: { email },
      subject: "You're subscribed to Elite Events",
      text: `You're subscribed. We'll write when new events go on sale.\nSee what's on now: ${links.events}\n\nUnsubscribe at any time: ${links.unsubscribe}`,
      html: `<p>You're subscribed. We'll write when new events go on sale.</p><p><a href="${escape(links.events)}">See what's on now</a></p><p style="font-size:12px;color:#666"><a href="${escape(links.unsubscribe)}">Unsubscribe</a></p>`,
    });
  }
  /**
   * Keeps the optional Brevo contact list in step with the newsletter, so campaigns can be
   * sent from Brevo. Failures are logged, never thrown: the subscription itself is already saved.
   */
  async syncNewsletterContact(email: string, subscribed: boolean) {
    const listId = this.env.BREVO_NEWSLETTER_LIST_ID;
    if (!this.env.BREVO_API_KEY || !listId) return;
    const [url, body] = subscribed
      ? ['https://api.brevo.com/v3/contacts', { email, listIds: [listId], updateEnabled: true }]
      : [`https://api.brevo.com/v3/contacts/lists/${listId}/contacts/remove`, { emails: [email] }];
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'api-key': this.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) this.log.error(`Brevo contact ${subscribed ? 'add' : 'remove'} answered ${res.status}`);
    } catch (err) {
      this.log.error(`Brevo contact ${subscribed ? 'add' : 'remove'} failed: ${(err as Error).message}`);
    }
  }
  bookingConfirmed(
    to: { email: string; name: string },
    b: { eventTitle: string; quantity: number; ticketsUrl: string; when: string; venue: string; qrToken: string; qrPng: Buffer },
  ) {
    const n = `${b.quantity} ticket${b.quantity > 1 ? 's' : ''}`;
    return this.send({
      to,
      subject: `Your tickets for ${b.eventTitle}`,
      text: `Hi ${to.name},\n\nYou're going to ${b.eventTitle} (${n}).\nWhen: ${b.when}\nWhere: ${b.venue}\n\nYour QR ticket is attached (ticket-qr.png). Show it at the entrance; it admits ${n}.\nTicket code: ${b.qrToken}\nOr open it online: ${b.ticketsUrl}`,
      html: `<p>Hi ${escape(to.name)},</p><p>You're going to <b>${escape(b.eventTitle)}</b> (${n}).</p><p><b>When:</b> ${escape(b.when)}<br><b>Where:</b> ${escape(b.venue)}</p><p>Your QR ticket is attached as <b>ticket-qr.png</b>. Show it at the entrance; it admits ${n}.</p><p>Ticket code: <code>${escape(b.qrToken)}</code></p><p><a href="${escape(b.ticketsUrl)}">Open your ticket online</a></p>`,
      attachments: [{ name: 'ticket-qr.png', content: b.qrPng }],
    });
  }

}
