import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Throttle } from '../common/throttle.js';
import { z } from 'zod';
import { bookingSchema, checkoutSchema, type BookingInput, type CheckoutInput } from '@eventsphere/shared';
import { CurrentUser, type AuthUser } from '../common/auth.decorators.js';
import { BookingsService } from './bookings.service.js';

const id = z.uuid();

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  mine(@CurrentUser() user: AuthUser) {
    return this.bookings.listForUser(user);
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post()
  hold(@CurrentUser() user: AuthUser, @Body({ schema: bookingSchema }) body: BookingInput) {
    return this.bookings.hold(user, body);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', { schema: id }) bookingId: string) {
    return this.bookings.getForUser(user, bookingId);
  }

  @HttpCode(200)
  @Post(':id/checkout')
  checkout(@CurrentUser() user: AuthUser, @Param('id', { schema: id }) bookingId: string, @Body({ schema: checkoutSchema }) _body: CheckoutInput) {
    return this.bookings.checkout(user, bookingId);
  }
  /** Called when the buyer comes back from Stripe, so the booking confirms without waiting for the webhook. */
  @HttpCode(200)
  @Post(':id/sync')
  sync(@CurrentUser() user: AuthUser, @Param('id', { schema: id }) bookingId: string, @Body('sessionId', { schema: z.string().max(255) }) sessionId: string) {
    return this.bookings.syncStripe(user, bookingId, sessionId);
  }

  @HttpCode(200)
  @Post(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id', { schema: id }) bookingId: string) {
    return this.bookings.cancel(user, bookingId);
  }
}
