import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import Stripe from 'stripe';
import type { PaymentProvider } from '@eventsphere/shared';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';
import { shortId } from '../common/crypto.js';

export interface CheckoutRequest {
  bookingId: string;
  eventId: string;
  eventTitle: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  currency: 'ETB' | 'USD';
  customer: { email: string; name: string };
}

/** What Stripe reports for a Checkout Session, in whole currency units. */
export interface StripePaid {
  sessionId: string;
  bookingId?: string;
  paymentIntent?: string;
  amount: number;
  currency: string;
}

type Mode = 'live' | 'test-checkout' | 'off';

/**
 * Card payments through Stripe Checkout. Without STRIPE_SECRET_KEY, development uses a
 * built-in test checkout page that confirms through the same server-side path as a webhook.
 */
@Injectable()
export class PaymentsService {
  private readonly log = new Logger(PaymentsService.name);
  readonly stripe?: Stripe;

  constructor(@InjectEnv() private readonly env: Env) {
    if (env.STRIPE_SECRET_KEY) this.stripe = new Stripe(env.STRIPE_SECRET_KEY);
  }

  mode(): Mode {
    if (this.env.STRIPE_SECRET_KEY) return 'live';
    return this.env.isProd ? 'off' : 'test-checkout';
  }

  async startCheckout(req: CheckoutRequest): Promise<{ redirectUrl: string; paymentRef: string }> {
    const mode = this.mode();
    if (mode === 'off') {
      throw new ServiceUnavailableException({ message: 'Card payments are not available right now', errorCode: 'PROVIDER_UNAVAILABLE' });
    }
    if (mode === 'test-checkout') {
      const url = new URL('/checkout/test', this.env.FRONTEND_URL);
      url.searchParams.set('booking', req.bookingId);
      return { redirectUrl: url.toString(), paymentRef: `test_${shortId(16)}` };
    }

    const session = await this.stripe!.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.customer.email,
      client_reference_id: req.bookingId,
      metadata: { bookingId: req.bookingId },
      payment_intent_data: { metadata: { bookingId: req.bookingId } },
      line_items: [
        {
          quantity: req.quantity,
          price_data: {
            currency: req.currency.toLowerCase(),
            // ETB and USD are two-decimal currencies: Stripe wants the amount in cents / santim
            unit_amount: req.unitPrice * 100,
            product_data: { name: req.eventTitle },
          },
        },
      ],
      // {CHECKOUT_SESSION_ID} is filled in by Stripe; the tickets page uses it to confirm right away
      success_url: `${this.env.FRONTEND_URL}/tickets?new=${req.bookingId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${this.env.FRONTEND_URL}/events/${encodeURIComponent(req.eventId)}/book`,
      // Stripe's minimum. A payment that lands after the 10-minute hold is handled in BookingsService.confirm()
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });
    if (!session.url) throw new ServiceUnavailableException({ message: 'Stripe did not return a checkout URL', errorCode: 'PROVIDER_ERROR' });
    return { redirectUrl: session.url, paymentRef: session.id };
  }

  /** Parses and verifies a Stripe webhook. Throws 401 when the signature is wrong. */
  stripeEvent(rawBody: Buffer | undefined, signature: string | undefined): Stripe.Event {
    if (!this.stripe || !this.env.STRIPE_WEBHOOK_SECRET) throw new ServiceUnavailableException();
    if (!rawBody || !signature) throw new UnauthorizedException();
    try {
      return this.stripe.webhooks.constructEvent(rawBody, signature, this.env.STRIPE_WEBHOOK_SECRET);
    } catch {
      throw new UnauthorizedException({ message: 'Bad signature', errorCode: 'BAD_SIGNATURE' });
    }
  }

  static paidFromSession(s: Stripe.Checkout.Session): StripePaid | undefined {
    if (s.payment_status !== 'paid') return undefined;
    return {
      sessionId: s.id,
      bookingId: s.metadata?.bookingId ?? s.client_reference_id ?? undefined,
      paymentIntent: typeof s.payment_intent === 'string' ? s.payment_intent : s.payment_intent?.id,
      amount: (s.amount_total ?? 0) / 100,
      currency: s.currency ?? '',
    };
  }

  /**
   * Asks Stripe directly whether a Checkout Session was paid. Used when the buyer returns from
   * Stripe, so bookings confirm even when webhooks can't reach this server (local development).
   */
  async retrievePaid(sessionId: string): Promise<StripePaid | undefined> {
    if (!this.stripe || !/^cs_[\w]{10,200}$/.test(sessionId)) return undefined;
    try {
      return PaymentsService.paidFromSession(await this.stripe.checkout.sessions.retrieve(sessionId));
    } catch (err) {
      this.log.warn(`Could not retrieve Stripe session: ${(err as Error).message}`);
      return undefined;
    }
  }

  /** Returns the refund status to store on the booking. */
  async refund(provider: PaymentProvider, ref: { paymentRef: string | null; paymentIntent: string | null }) {
    if (provider === 'free') return 'none' as const;
    if (ref.paymentRef?.startsWith('test_')) return 'refunded' as const;
    if (this.stripe && ref.paymentIntent) {
      try {
        await this.stripe.refunds.create({ payment_intent: ref.paymentIntent });
        return 'refunded' as const;
      } catch (err) {
        this.log.error(`Stripe refund for ${ref.paymentIntent} failed: ${(err as Error).message}`);
        return 'pending' as const;
      }
    }
    this.log.warn(`Refund needed for payment ${ref.paymentRef}, but Stripe is not configured`);
    return 'pending' as const;
  }
}
