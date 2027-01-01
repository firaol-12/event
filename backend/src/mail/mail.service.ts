import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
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

/**
 * Sends transactional email through Gmail SMTP (Nodemailer).
 * Without SMTP_USER / SMTP_PASS the messages are printed to the log instead.
 */
@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);
  private readonly transporter: Transporter | null;

  constructor(@InjectEnv() private readonly env: Env) {
    if (env.SMTP_USER && env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: false,      // STARTTLS upgrade — not SSL on connect
        requireTLS: true,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      });
    } else {
      this.transporter = null;
    }
  }

  /** True when SMTP credentials are configured. */
  get enabled() {
    return this.transporter !== null;
  }

  async send(mail: Mail): Promise<void> {
    if (!this.transporter) {
      const files = mail.attachments?.length
        ? `\n[attachments: ${mail.attachments.map((a) => a.name).join(', ')}]`
        : '';
      this.log.log(`[mail disabled] to=${mail.to.email} subject="${mail.subject}"\n${mail.text}${files}`);
      return;
    }
    try {
      const info = await this.transporter.sendMail({
        from: `"${this.env.MAIL_FROM_NAME}" <${this.env.MAIL_FROM_EMAIL}>`,
        to: mail.to.name ? `"${mail.to.name}" <${mail.to.email}>` : mail.to.email,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        attachments: mail.attachments?.map((a) => ({
          filename: a.name,
          content: a.content,
          contentType: a.name.endsWith('.png') ? 'image/png' : 'application/octet-stream',
        })),
      });
      this.log.log(`Email sent to ${mail.to.email} subject="${mail.subject}" messageId=${info.messageId}`);
    } catch (err) {
      // Log only the error code / message — never the SMTP password
      const detail = err instanceof Error ? err.message.replace(/auth[^)]*\)/gi, 'auth(…)') : String(err);
      this.log.error(`SMTP send failed for "${mail.subject}" to ${mail.to.email}: ${detail}`);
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
   * The ticket confirmation email. The QR code is attached as a PNG so it works offline
   * at the door. Gmail and Outlook block inline data: images.
   */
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
   * Syncs a newsletter subscriber to or from an external list.
   * This no longer calls Brevo automatically. If you want to keep a contact list in sync,
   * add your own integration here (Brevo, Mailchimp, etc.) using NEWSLETTER_LIST_API_KEY.
   * The method is kept so existing callers compile without changes.
   */
  async syncNewsletterContact(_email: string, _subscribed: boolean): Promise<void> {
    // No-op unless you add a list management integration.
  }
}
