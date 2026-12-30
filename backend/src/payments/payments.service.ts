import { Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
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

export interface ChapaVerification {
  status: string;
  amount: number;
  currency: string;
  txRef: string;
}

type Paid = 'stripe' | 'chapa';
type Mode = 'live' | 'test-checkout' | 'off';

/**
 * Talks to Stripe and Chapa. Without keys, development uses a built-in test checkout page
 * that confirms through the same server-side path as a real webhook.
 */
@Injectable()
export class PaymentsService {
  private readonly log = new Logger(PaymentsService.name);
  readonly stripe?: Stripe;

  constructor(@InjectEnv() private readonly env: Env) {
    if (env.STRIPE_SECRET_KEY) this.stripe = new Stripe(env.STRIPE_SECRET_KEY);
  }

  mode(provider: Paid): Mode {
    const live = provider === 'stripe' ? !!this.env.STRIPE_SECRET_KEY : !!this.env.CHAPA_SECRET_KEY;
    if (live) return 'live';
    return this.env.isProd ? 'off' : 'test-checkout';
  }

  async startCheckout(provider: Paid, req: CheckoutRequest): Promise<{ redirectUrl: string; paymentRef: string }> {
    const mode = this.mode(provider);
    if (mode === 'off') {
      throw new ServiceUnavailableException({ message: `${provider} is not available right now`, errorCode: 'PROVIDER_UNAVAILABLE' });
    }
    if (mode === 'test-checkout') {
      const paymentRef = `test_${shortId(16)}`;
      const url = new URL('/checkout/test', this.env.FRONTEND_URL);
      url.search = new URLSearchParams({ booking: req.bookingId, provider }).toString();
      return { redirectUrl: url.toString(), paymentRef };
    }
    return provider === 'stripe' ? this.stripeCheckout(req) : this.chapaCheckout(req);
  }

  private async stripeCheckout(req: CheckoutRequest) {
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
            unit_amount: req.unitPrice * 100,
            product_data: { name: req.eventTitle },
          },
        },
      ],
      success_url: `${this.env.FRONTEND_URL}/tickets?new=${req.bookingId}`,
      cancel_url: `${this.env.FRONTEND_URL}/events/${encodeURIComponent(req.eventId)}/book`,
      // Stripe's minimum. A payment that lands after the 10-minute hold is handled in BookingsService.confirm()
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });
    if (!session.url) throw new ServiceUnavailableException({ message: 'Stripe did not return a checkout URL', errorCode: 'PROVIDER_ERROR' });
    return { redirectUrl: session.url, paymentRef: session.id };
  }

  private async chapaCheckout(req: CheckoutRequest) {
    const txRef = `es-${shortId(16)}`;
    const [first, ...rest] = req.customer.name.split(' ');
    const res = await fetch('https://api.chapa.co/v1/transaction/initialize', {
      method: 'POST',
      headers: { authorization: `Bearer ${this.env.CHAPA_SECRET_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        amount: String(req.amount),
        currency: req.currency,
        email: req.customer.email,
        first_name: first,
        last_name: rest.join(' ') || first,
        tx_ref: txRef,
        callback_url: `${this.env.API_PUBLIC_URL}/payments/chapa/callback`,
        return_url: `${this.env.FRONTEND_URL}/tickets?new=${req.bookingId}`,
        customization: { title: 'EventSphere', description: req.eventTitle.replace(/[^\w\s.-]/g, '').slice(0, 50) },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = (await res.json().catch(() => ({}))) as { status?: string; data?: { checkout_url?: string } };
    if (!res.ok || body.status !== 'success' || !body.data?.checkout_url) {
      this.log.error(`Chapa initialize failed with ${res.status}`);
      throw new ServiceUnavailableException({ message: 'Chapa checkout could not start', errorCode: 'PROVIDER_ERROR' });
    }
    return { redirectUrl: body.data.checkout_url, paymentRef: txRef };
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

  /** Chapa signs the raw body with HMAC-SHA256 and sends it in one of two headers. */
  checkChapaSignature(rawBody: Buffer | undefined, headers: Record<string, string | string[] | undefined>) {
    if (!this.env.CHAPA_WEBHOOK_SECRET) return; // The verify API call below is the real check
    const expected = createHmac('sha256', this.env.CHAPA_WEBHOOK_SECRET).update(rawBody ?? '').digest('hex');
    const given = [headers['chapa-signature'], headers['x-chapa-signature']].flat().filter(Boolean) as string[];
    const ok = given.some((g) => g.length === expected.length && timingSafeEqual(Buffer.from(g), Buffer.from(expected)));
    if (!ok) throw new UnauthorizedException({ message: 'Bad signature', errorCode: 'BAD_SIGNATURE' });
  }

  /** Asks Chapa for the transaction. Never trust the webhook body or the redirect for the result. */
  async verifyChapa(txRef: string): Promise<ChapaVerification | undefined> {
    if (!this.env.CHAPA_SECRET_KEY || !/^[\w-]{1,64}$/.test(txRef)) return undefined;
    const res = await fetch(`https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`, {
      headers: { authorization: `Bearer ${this.env.CHAPA_SECRET_KEY}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return undefined;
    const body = (await res.json()) as { data?: { status: string; amount: number | string; currency: string; tx_ref: string } };
    if (!body.data) return undefined;
    return { status: body.data.status, amount: Number(body.data.amount), currency: body.data.currency, txRef: body.data.tx_ref };
  }

  /** Returns the refund status to store on the booking. */
  async refund(provider: PaymentProvider, ref: { paymentRef: string | null; paymentIntent: string | null }) {
    if (provider === 'free') return 'none' as const;
    if (ref.paymentRef?.startsWith('test_')) return 'refunded' as const;
    if (provider === 'stripe' && this.stripe && ref.paymentIntent) {
      try {
        await this.stripe.refunds.create({ payment_intent: ref.paymentIntent });
        return 'refunded' as const;
      } catch (err) {
        this.log.error(`Stripe refund for ${ref.paymentIntent} failed: ${(err as Error).message}`);
        return 'pending' as const;
      }
    }
    // Chapa refunds are handled by the support team from the Chapa dashboard
    this.log.warn(`Manual refund needed for ${provider} payment ${ref.paymentRef}`);
    return 'manual' as const;
  }
}
