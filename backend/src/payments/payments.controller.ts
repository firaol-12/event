import { Body, Controller, Get, Headers, HttpCode, Logger, NotFoundException, Post, Query, Req } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { SkipThrottle } from '@nestjs/throttler';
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
  private readonly log = new Logger(PaymentsController.name);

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
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.payment_status === 'paid') {
        await this.bookings.confirmPaid({
          provider: 'stripe',
          bookingId: s.metadata?.bookingId ?? s.client_reference_id ?? undefined,
          paymentRef: s.id,
          paymentIntent: typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id,
          amount: (s.amount_total ?? 0) / 100,
          currency: s.currency ?? '',
        });
      }
    }
    await this.db.insert(paymentEvents).values({ id: event.id, provider: 'stripe' }).onConflictDoNothing();
    return { received: true };
  }

  @Public()
  @SkipOriginCheck()
  @SkipThrottle()
  @HttpCode(200)
  @Post('chapa/webhook')
  async chapaWebhook(@Req() req: RawBodyRequest<Request>, @Body() body: { tx_ref?: unknown; trx_ref?: unknown }) {
    this.payments.checkChapaSignature(req.rawBody, req.headers);
    const txRef = typeof body?.tx_ref === 'string' ? body.tx_ref : typeof body?.trx_ref === 'string' ? body.trx_ref : '';
    await this.settleChapa(txRef);
    return { received: true };
  }

  /** Chapa also calls this URL after payment. We verify with Chapa's API before trusting it. */
  @Public()
  @SkipThrottle()
  @Get('chapa/callback')
  async chapaCallback(@Query('trx_ref') trxRef?: string, @Query('tx_ref') txRef?: string) {
    await this.settleChapa(trxRef ?? txRef ?? '');
    return { received: true };
  }

  private async settleChapa(txRef: string) {
    const v = await this.payments.verifyChapa(txRef);
    if (!v || v.status !== 'success') {
      this.log.warn(`Chapa ${txRef || '(no ref)'} not verified as paid`);
      return;
    }
    await this.bookings.confirmPaid({ provider: 'chapa', paymentRef: v.txRef, amount: v.amount, currency: v.currency });
  }

  /**
   * The development test checkout. It exists only when no provider key is set and never in
   * production, and it confirms through the same confirmPaid() path as the webhooks.
   */
  @Post('test/complete')
  @HttpCode(200)
  async testComplete(@CurrentUser() user: AuthUser, @Body('bookingId', { schema: z.uuid() }) bookingId: string) {
    const [b] = await this.db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, user.id)));
    if (!b || b.provider === 'free' || !b.paymentRef?.startsWith('test_') || this.payments.mode(b.provider) !== 'test-checkout') {
      throw new NotFoundException();
    }
    await this.bookings.confirmPaid({ provider: b.provider, paymentRef: b.paymentRef, amount: b.amount, currency: b.currency });
    return this.bookings.getForUser(user, b.id);
  }
}
