import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, sql } from 'drizzle-orm';
import type { NewsletterSubscribeInput } from '@eventsphere/shared';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import type { Database } from '../db/database.js';
import { newsletterSubscribers } from '../db/schema.js';
import { randomToken, sha256 } from '../common/crypto.js';
import { MailService } from '../mail/mail.service.js';
/** Don't send another confirmation to the same address sooner than this (stops email bombing). */
const RESEND_MINUTES = 10;
/** Confirmation links stop working after a week. */
const CONFIRM_DAYS = 7;
@Injectable()
export class NewsletterService {
  private readonly log = new Logger(NewsletterService.name);
  constructor(
    @InjectDrizzle() private readonly db: Database,
    @InjectEnv() private readonly env: Env,
    private readonly mail: MailService,
  ) {}
  private link(kind: 'confirm' | 'unsubscribe', token: string) {
    return `${this.env.FRONTEND_URL}/newsletter?${kind}=${token}`;
  }
  /**
   * Starts a double opt-in. The answer is the same for new, pending and already confirmed
   * addresses, so the form can't be used to find out who is subscribed.
   */
  async subscribe(input: NewsletterSubscribeInput) {
    const email = input.email.toLowerCase();
    const [row] = await this.db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.email, email));
    if (row?.status === 'confirmed') return {};
    if (row?.status === 'pending' && row.confirmSentAt && row.confirmSentAt > new Date(Date.now() - RESEND_MINUTES * 60_000)) return {};
    const confirm = randomToken();
    // A new unsubscribe token only for a new address; an old one keeps working
    const unsubscribe = row ? null : randomToken();
    const values = { status: 'pending' as const, confirmTokenHash: sha256(confirm), confirmSentAt: new Date(), lang: input.lang };
    if (row) {
      await this.db.update(newsletterSubscribers).set(values).where(eq(newsletterSubscribers.email, email));
    } else {
      await this.db
        .insert(newsletterSubscribers)
        .values({ email, ...values, unsubscribeTokenHash: sha256(unsubscribe!) })
        .onConflictDoUpdate({ target: newsletterSubscribers.email, set: values });
    }
    // The stored unsubscribe token is only a hash, so an existing row gets a link that
    // unsubscribes through the confirm token instead (see unsubscribe()).
    const links = { confirm: this.link('confirm', confirm), unsubscribe: this.link('unsubscribe', unsubscribe ?? confirm) };
    try {
      await this.mail.newsletterConfirm(email, links);
    } catch (err) {
      this.log.error(`Newsletter confirmation for a subscriber failed: ${(err as Error).message}`);
    }
    return !this.mail.enabled && !this.env.isProd ? { devConfirmUrl: links.confirm } : {};
  }
  async confirm(token: string) {
    const unsubscribe = randomToken();
    const [row] = await this.db
      .update(newsletterSubscribers)
      .set({ status: 'confirmed', confirmedAt: new Date(), confirmTokenHash: null, unsubscribeTokenHash: sha256(unsubscribe), unsubscribedAt: null })
      .where(
        and(
          eq(newsletterSubscribers.confirmTokenHash, sha256(token)),
          eq(newsletterSubscribers.status, 'pending'),
          gt(newsletterSubscribers.confirmSentAt, sql`now() - make_interval(days => ${CONFIRM_DAYS})`),
        ),
      )
      .returning({ email: newsletterSubscribers.email });
    if (!row) throw new NotFoundException({ message: 'This link is invalid or has expired. Subscribe again from the footer.', errorCode: 'TOKEN_INVALID' });
    await this.mail.syncNewsletterContact(row.email, true);
    await this.mail
      .newsletterWelcome(row.email, { events: `${this.env.FRONTEND_URL}/events`, unsubscribe: this.link('unsubscribe', unsubscribe) })
      .catch((err: Error) => this.log.error(`Newsletter welcome failed: ${err.message}`));
    return { email: row.email };
  }
  /** Works with the permanent unsubscribe token, or with a pending confirm token. Idempotent. */
  async unsubscribe(token: string) {
    const hash = sha256(token);
    const [row] = await this.db
      .update(newsletterSubscribers)
      .set({ status: 'unsubscribed', unsubscribedAt: new Date(), confirmTokenHash: null })
      .where(sql`${newsletterSubscribers.unsubscribeTokenHash} = ${hash} OR ${newsletterSubscribers.confirmTokenHash} = ${hash}`)
      .returning({ email: newsletterSubscribers.email });
    if (!row) throw new NotFoundException({ message: 'This unsubscribe link is not valid', errorCode: 'TOKEN_INVALID' });
    await this.mail.syncNewsletterContact(row.email, false);
    return { email: row.email };
  }
  async count() {
    const [r] = (await this.db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM newsletter_subscribers WHERE status = 'confirmed'`)).rows;
    return r.n;
  }
}
