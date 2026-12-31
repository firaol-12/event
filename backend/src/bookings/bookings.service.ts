import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { HOLD_MINUTES, type BookingInput, type BookingView, type CheckoutResult, type PaymentProvider } from '@eventsphere/shared';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import type { Database, Tx } from '../db/database.js';
import { bookings, events, organizers, tickets, users } from '../db/schema.js';
import QRCode from 'qrcode';
import { randomToken } from '../common/crypto.js';
import type { AuthUser } from '../common/auth.decorators.js';
import { MailService } from '../mail/mail.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';

type BookingRow = typeof bookings.$inferSelect;

export interface PaidNotice {
  provider: Exclude<PaymentProvider, 'free'>;
  bookingId?: string;
  paymentRef: string;
  paymentIntent?: string;
  /** Amount the provider collected, in whole currency units */
  amount: number;
  currency: string;
}

const conflict = (message: string, errorCode: string) => new ConflictException({ message, errorCode });

@Injectable()
export class BookingsService {
  private readonly log = new Logger(BookingsService.name);

  constructor(
    @InjectDrizzle() private readonly db: Database,
    @InjectEnv() private readonly env: Env,
    private readonly payments: PaymentsService,
    private readonly mail: MailService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Holds seats for HOLD_MINUTES. The event row is locked (SELECT ... FOR UPDATE), so two
   * buyers can never take the last seat at the same time.
   */
  async hold(user: AuthUser, input: BookingInput): Promise<BookingView> {
    const id = await this.db.transaction(async (tx) => {
      const [event] = await tx
        .select({ e: events })
        .from(events)
        .innerJoin(organizers, eq(organizers.id, events.organizerId))
        .where(and(eq(events.id, input.eventId), eq(events.status, 'published'), eq(organizers.status, 'approved')))
        .for('update', { of: events });
      if (!event) throw new NotFoundException({ message: 'This event is not on sale', errorCode: 'EVENT_NOT_ON_SALE' });
      const e = event.e;
      if (e.startsAt <= new Date()) throw conflict('This event has already started', 'EVENT_STARTED');

      // A new hold replaces this user's earlier unpaid hold for the same event
      const released = await tx
        .update(bookings)
        .set({ status: 'expired' })
        .where(and(eq(bookings.userId, user.id), eq(bookings.eventId, e.id), eq(bookings.status, 'held')))
        .returning({ quantity: bookings.quantity });
      const seatsLeft = e.seatsLeft + released.reduce((s, b) => s + b.quantity, 0);
      if (seatsLeft < input.quantity) {
        throw conflict(seatsLeft === 0 ? 'Sold out' : `Only ${seatsLeft} seats left`, 'NOT_ENOUGH_SEATS');
      }

      await tx.update(events).set({ seatsLeft: seatsLeft - input.quantity }).where(eq(events.id, e.id));
      const [b] = await tx
        .insert(bookings)
        .values({
          eventId: e.id,
          userId: user.id,
          quantity: input.quantity,
          status: 'held',
          holdExpiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
          provider: e.price === 0 ? 'free' : 'stripe',
          amount: e.price * input.quantity,
          currency: e.currency,
        })
        .returning({ id: bookings.id });
      return b.id;
    });
    return this.getForUser(user, id);
  }

  /** Free bookings are confirmed at once. Paid ones get a checkout URL; the webhook confirms them. */
  async checkout(user: AuthUser, id: string): Promise<CheckoutResult> {
    const [row] = await this.db
      .select({ b: bookings, title: events.title })
      .from(bookings)
      .innerJoin(events, eq(events.id, bookings.eventId))
      .where(and(eq(bookings.id, id), eq(bookings.userId, user.id)));
    if (!row) throw new NotFoundException({ message: 'Booking not found', errorCode: 'BOOKING_NOT_FOUND' });
    const b = row.b;
    if (b.status === 'confirmed') return { status: 'confirmed' };
    if (b.status !== 'held' || b.holdExpiresAt <= new Date()) {
      throw conflict('Your hold expired. The seats went back on sale.', 'HOLD_EXPIRED');
    }

    if (b.amount === 0) {
      await this.confirm(b.id, { provider: 'free' });
      return { status: 'confirmed' };
    }

    const session = await this.payments.startCheckout({
      bookingId: b.id,
      eventId: b.eventId,
      eventTitle: row.title,
      quantity: b.quantity,
      unitPrice: b.amount / b.quantity,
      amount: b.amount,
      currency: b.currency,
      customer: { email: user.email, name: user.name },
    });
    await this.db.update(bookings).set({ provider: 'stripe', paymentRef: session.paymentRef }).where(eq(bookings.id, b.id));
    return { status: 'held', redirectUrl: session.redirectUrl };
  }

  /**
   * Called when the buyer comes back from Stripe Checkout. Asks Stripe itself whether the session
   * was paid, so nothing from the browser is trusted, and confirms through the same path as the webhook.
   */
  async syncStripe(user: AuthUser, id: string, sessionId: string): Promise<BookingView> {
    const [b] = await this.db.select().from(bookings).where(and(eq(bookings.id, id), eq(bookings.userId, user.id)));
    if (!b) throw new NotFoundException({ message: 'Booking not found', errorCode: 'BOOKING_NOT_FOUND' });
    if (b.status !== 'confirmed' && b.paymentRef === sessionId) {
      const paid = await this.payments.retrievePaid(sessionId);
      if (paid && (paid.bookingId ?? b.id) === b.id) {
        await this.confirmPaid({ provider: 'stripe', bookingId: b.id, paymentRef: paid.sessionId, paymentIntent: paid.paymentIntent, amount: paid.amount, currency: paid.currency });
      }
    }
    return this.getForUser(user, id);
  }

  /** Called by payment webhooks only, after the provider confirmed the money arrived. */
  async confirmPaid(notice: PaidNotice) {
    const [b] = await this.db
      .select()
      .from(bookings)
      .where(notice.bookingId ? eq(bookings.id, notice.bookingId) : eq(bookings.paymentRef, notice.paymentRef));
    if (!b) {
      this.log.warn(`Payment ${notice.paymentRef} (${notice.provider}) matches no booking`);
      return;
    }
    if (b.amount !== notice.amount || b.currency !== notice.currency.toUpperCase()) {
      this.log.error(`Payment ${notice.paymentRef} amount ${notice.amount} ${notice.currency} != booking ${b.id} ${b.amount} ${b.currency}`);
      return;
    }
    await this.confirm(b.id, notice);
  }

  /**
   * Confirms a booking and issues its ticket. Idempotent: confirming twice is a no-op.
   * If the hold expired before the payment arrived, the seats are taken again when still
   * available; otherwise the payment is refunded.
   */
  private async confirm(bookingId: string, p: { provider: PaymentProvider; paymentRef?: string; paymentIntent?: string }) {
    const result = await this.db.transaction(async (tx) => {
      const [b] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).for('update');
      if (!b || b.status === 'confirmed') return { kind: 'noop' as const };
      if (b.status !== 'held') {
        const retaken = await this.retakeSeats(tx, b);
        if (!retaken) {
          await tx
            .update(bookings)
            .set({ paymentIntent: p.paymentIntent ?? b.paymentIntent, refundStatus: 'pending' })
            .where(eq(bookings.id, b.id));
          return { kind: 'refund' as const, booking: { ...b, paymentIntent: p.paymentIntent ?? b.paymentIntent } };
        }
      }
      await tx
        .update(bookings)
        .set({
          status: 'confirmed',
          confirmedAt: new Date(),
          provider: p.provider,
          ...(p.paymentRef ? { paymentRef: p.paymentRef } : {}),
          ...(p.paymentIntent ? { paymentIntent: p.paymentIntent } : {}),
        })
        .where(eq(bookings.id, b.id));
      await tx.insert(tickets).values({ bookingId: b.id, qrToken: `ES-${randomToken(12)}` }).onConflictDoNothing();
      return { kind: 'confirmed' as const, booking: b };
    });

    if (result.kind === 'refund') {
      this.log.warn(`Booking ${bookingId} was paid after its seats were resold; refunding`);
      await this.refund(result.booking);
      await this.notifications.notify(result.booking.userId, {
        kind: 'refund',
        title: 'Your payment is being refunded',
        body: 'The seats sold out before your payment arrived, so we sent the money back.',
        link: '/tickets',
      });
    }
    if (result.kind === 'confirmed') void this.sendConfirmation(result.booking);
  }

  private async retakeSeats(tx: Tx, b: BookingRow) {
    if (b.status === 'cancelled') return false;
    const [e] = await tx.select().from(events).where(eq(events.id, b.eventId)).for('update');
    if (!e || e.status !== 'published' || e.startsAt <= new Date() || e.seatsLeft < b.quantity) return false;
    await tx.update(events).set({ seatsLeft: e.seatsLeft - b.quantity }).where(eq(events.id, e.id));
    return true;
  }

  private async refund(b: BookingRow) {
    const status = await this.payments.refund(b.provider, { paymentRef: b.paymentRef, paymentIntent: b.paymentIntent });
    await this.db.update(bookings).set({ refundStatus: status }).where(eq(bookings.id, b.id));
    return status;
  }

  private async sendConfirmation(b: BookingRow) {
    try {
      const [row] = await this.db
        .select({ email: users.email, name: users.name, title: events.title, startsAt: events.startsAt, venue: events.venue, city: events.city, qrToken: tickets.qrToken })
        .from(users)
        .innerJoin(events, eq(events.id, b.eventId))
        .innerJoin(tickets, eq(tickets.bookingId, b.id))
        .where(eq(users.id, b.userId));
      if (row) {
        await this.notifications.notify(b.userId, {
          kind: 'booking',
          title: `You're going to ${row.title}`,
          body: `${b.quantity} ticket${b.quantity > 1 ? 's' : ''}. Show the QR code at the entrance.`,
          link: `/tickets?new=${b.id}`,
        });
        // Same value as the QR on the tickets page, so the organizer's scanner reads either
        const qrPng = await QRCode.toBuffer(row.qrToken, { type: 'png', width: 480, margin: 2, errorCorrectionLevel: 'M' });
        await this.mail.bookingConfirmed(
          { email: row.email, name: row.name },
          {
            eventTitle: row.title,
            quantity: b.quantity,
            ticketsUrl: `${this.env.FRONTEND_URL}/tickets?new=${b.id}`,
            when: new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Addis_Ababa' }).format(row.startsAt),
            venue: `${row.venue}, ${row.city}`,
            qrToken: row.qrToken,
            qrPng,
          },
        );
      }
    } catch (err) {
      this.log.error(`Confirmation email for ${b.id} failed: ${(err as Error).message}`);
    }
  }

  /** Cancels a held or confirmed booking, releases the seats and refunds a paid booking. */
  async cancel(user: AuthUser, id: string): Promise<BookingView> {
    const cancelled = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .select({ b: bookings, checkedInAt: tickets.checkedInAt })
        .from(bookings)
        .leftJoin(tickets, eq(tickets.bookingId, bookings.id))
        .where(and(eq(bookings.id, id), eq(bookings.userId, user.id)))
        .for('update', { of: bookings });
      if (!row) throw new NotFoundException({ message: 'Booking not found', errorCode: 'BOOKING_NOT_FOUND' });
      const b = row.b;
      if (b.status !== 'held' && b.status !== 'confirmed') throw conflict(`This booking is already ${b.status}`, 'NOT_CANCELLABLE');
      if (row.checkedInAt) throw conflict('Checked-in tickets cannot be cancelled', 'ALREADY_CHECKED_IN');
      const [e] = await tx.select().from(events).where(eq(events.id, b.eventId)).for('update');
      if (e.startsAt <= new Date()) throw conflict('The event has already started', 'EVENT_STARTED');

      await tx.update(bookings).set({ status: 'cancelled', cancelledAt: new Date() }).where(eq(bookings.id, b.id));
      await tx.update(events).set({ seatsLeft: sql`${events.seatsLeft} + ${b.quantity}` }).where(eq(events.id, e.id));
      return b;
    });
    if (cancelled.status === 'confirmed' && cancelled.amount > 0) await this.refund(cancelled);
    return this.getForUser(user, id);
  }

  /**
   * Called when the organizer cancels an event: every held or confirmed booking is cancelled,
   * paid ones are refunded and ticket holders get an email. Returns how many were cancelled.
   */
  async cancelAllForEvent(eventId: string, eventTitle: string) {
    const open = await this.db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(bookings)
        .where(and(eq(bookings.eventId, eventId), inArray(bookings.status, ['held', 'confirmed'])))
        .for('update');
      if (rows.length) {
        await tx
          .update(bookings)
          .set({ status: 'cancelled', cancelledAt: new Date() })
          .where(inArray(bookings.id, rows.map((r) => r.id)));
      }
      return rows;
    });
    let refunded = 0;
    for (const b of open) {
      if (b.status !== 'confirmed') continue;
      if (b.amount > 0 && (await this.refund(b)) === 'refunded') refunded++;
      await this.notifications.notify(b.userId, {
        kind: 'refund',
        title: `Cancelled: ${eventTitle}`,
        body: b.amount > 0 ? 'The organizer cancelled this event. Your payment is being refunded.' : 'The organizer cancelled this event.',
        link: '/tickets',
      });
      const [u] = await this.db.select({ email: users.email, name: users.name }).from(users).where(eq(users.id, b.userId));
      if (u) {
        await this.mail
          .eventCancelled(u, { eventTitle, refund: b.amount > 0, ticketsUrl: `${this.env.FRONTEND_URL}/tickets` })
          .catch((err: Error) => this.log.error(`Cancellation email for ${b.id} failed: ${err.message}`));
      }
    }
    return { cancelled: open.length, refunded };
  }
  /**
   * Emails and notifies ticket holders of events starting within the next 24 hours. Each
   * booking is claimed with one UPDATE … RETURNING, so a reminder goes out once even if two
   * API instances run this at the same time.
   */
  async sendReminders(): Promise<number> {
    const due = await this.db.execute<{ id: string; user_id: string; quantity: number; title: string; starts_at: Date; venue: string; city: string; email: string; name: string }>(sql`
      UPDATE bookings b SET reminder_sent_at = now()
      FROM events e, users u
      WHERE e.id = b.event_id AND u.id = b.user_id
        AND b.status = 'confirmed' AND b.reminder_sent_at IS NULL
        AND e.status = 'published' AND e.starts_at > now() AND e.starts_at <= now() + interval '24 hours'
      RETURNING b.id, b.user_id, b.quantity, e.title, e.starts_at, e.venue, e.city, u.email, u.name
    `);
    const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Addis_Ababa' });
    for (const r of due.rows) {
      const when = fmt.format(new Date(r.starts_at));
      await this.notifications.notify(r.user_id, {
        kind: 'reminder',
        title: `${r.title} starts ${when}`,
        body: `${r.venue}, ${r.city}. Have your QR ticket ready.`,
        link: `/tickets?new=${r.id}`,
      });
      await this.mail
        .eventReminder({ email: r.email, name: r.name }, { eventTitle: r.title, when, venue: `${r.venue}, ${r.city}`, ticketsUrl: `${this.env.FRONTEND_URL}/tickets?new=${r.id}` })
        .catch((err: Error) => this.log.error(`Reminder email for ${r.id} failed: ${err.message}`));
    }
    return due.rows.length;
  }
  /** Releases seats of holds that ran out. One statement, so it is atomic. */
  async expireHolds(): Promise<number> {
    const res = await this.db.execute<{ n: number }>(sql`
      WITH expired AS (
        UPDATE bookings SET status = 'expired'
        WHERE status = 'held' AND hold_expires_at < now()
        RETURNING event_id, quantity
      ), totals AS (
        SELECT event_id, sum(quantity)::int AS q FROM expired GROUP BY event_id
      ), released AS (
        UPDATE events SET seats_left = seats_left + totals.q FROM totals WHERE events.id = totals.event_id RETURNING 1
      )
      SELECT (SELECT count(*) FROM expired)::int AS n
    `);
    return res.rows[0]?.n ?? 0;
  }

  completeFinishedEvents() {
    return this.db
      .update(events)
      .set({ status: 'completed' })
      .where(and(eq(events.status, 'published'), sql`${events.endsAt} < now()`));
  }

  async listForUser(user: AuthUser): Promise<BookingView[]> {
    return this.views(eq(bookings.userId, user.id));
  }

  async getForUser(user: AuthUser, id: string): Promise<BookingView> {
    const [view] = await this.views(and(eq(bookings.userId, user.id), eq(bookings.id, id))!);
    if (!view) throw new NotFoundException({ message: 'Booking not found', errorCode: 'BOOKING_NOT_FOUND' });
    return view;
  }

  private async views(where: ReturnType<typeof eq>): Promise<BookingView[]> {
    const rows = await this.db
      .select({ b: bookings, t: tickets, e: { id: events.id, title: events.title, coverUrl: events.coverUrl, startsAt: events.startsAt, currency: events.currency, venue: events.venue } })
      .from(bookings)
      .innerJoin(events, eq(events.id, bookings.eventId))
      .leftJoin(tickets, eq(tickets.bookingId, bookings.id))
      .where(where)
      .orderBy(desc(bookings.createdAt))
      .limit(100);
    return rows.map(({ b, t, e }) => ({
      id: b.id,
      eventId: b.eventId,
      userId: b.userId,
      quantity: b.quantity,
      status: b.status,
      holdExpiresAt: b.holdExpiresAt.toISOString(),
      provider: b.provider,
      amount: b.amount,
      currency: b.currency,
      createdAt: b.createdAt.toISOString(),
      ...(t && b.status === 'confirmed'
        ? { ticket: { id: t.id, bookingId: b.id, qrToken: t.qrToken, checkedInAt: t.checkedInAt?.toISOString() ?? null } }
        : {}),
      event: { ...e, startsAt: e.startsAt.toISOString() },
    }));
  }
}
