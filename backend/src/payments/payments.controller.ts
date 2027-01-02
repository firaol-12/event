import { Body, Controller, Headers, HttpCode, NotFoundException, Post, Req } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { SkipThrottle } from '../common/throttle.js';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import type Stripe from 'stripe';
import type { Database } from '../db/database.js';
import { bookings, paymentEvents } from '../db/schema.js';
import { CurrentUser, Public, SkipOriginCheck, type AuthUser } from '../common/auth.decorators.js';
import { BookingsService } from '../bookings/bookings.service.js';
import { PaymentsService } from './payments.service.js';

@Controller('payments')
export class PaymentsController {

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly payments: PaymentsService,
    private readonly bookings: BookingsService,
  ) {}

  /** Stripe → us. The signature proves the call is from Stripe; event ids make retries safe. */
  @Public()
  @SkipOriginCheck()
  @SkipThrottle()
  @HttpCode(200)
  @Post('stripe/webhook')
  async stripe(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature?: string) {
    const event = this.payments.stripeEvent(req.rawBody, signature);
    const [seen] = await this.db.select().from(paymentEvents).where(eq(paymentEvents.id, event.id));
    if (seen) return { received: true };

    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const paid = PaymentsService.paidFromSession(event.data.object as Stripe.Checkout.Session);
      if (paid) {
        await this.bookings.confirmPaid({
          provider: 'stripe',
          bookingId: paid.bookingId,
          paymentRef: paid.sessionId,
          paymentIntent: paid.paymentIntent,
          amount: paid.amount,
          currency: paid.currency,
        });
      }
    }
    await this.db.insert(paymentEvents).values({ id: event.id, provider: 'stripe' }).onConflictDoNothing();
    return { received: true };
  }

  /**
   * The development test checkout. It exists only when no Stripe key is set and never in
   * production, and it confirms through the same confirmPaid() path as the webhooks.
   */
  @Post('test/complete')
  @HttpCode(200)
  async testComplete(@CurrentUser() user: AuthUser, @Body('bookingId', { schema: z.uuid() }) bookingId: string) {
    const [b] = await this.db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, user.id)));
    if (!b || b.provider === 'free' || !b.paymentRef?.startsWith('test_') || this.payments.mode() !== 'test-checkout') {
      throw new NotFoundException();
    }
    await this.bookings.confirmPaid({ provider: b.provider, paymentRef: b.paymentRef, amount: b.amount, currency: b.currency });
    return this.bookings.getForUser(user, b.id);
  }
}
