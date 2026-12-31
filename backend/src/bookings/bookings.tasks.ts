import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { SessionService } from '../auth/session.service.js';
import { BookingsService } from './bookings.service.js';

@Injectable()
export class BookingsTasks {
  private readonly log = new Logger(BookingsTasks.name);

  constructor(
    private readonly bookings: BookingsService,
    private readonly sessions: SessionService,
  ) {}

  @Interval(30_000)
  async releaseExpiredHolds() {
    try {
      const n = await this.bookings.expireHolds();
      if (n) this.log.log(`Released ${n} expired hold(s)`);
    } catch (err) {
      this.log.error(`Releasing holds failed: ${(err as Error).message}`);
    }
  }

  /** Every 15 minutes: reminders for events in the next 24 hours. */
  @Interval(15 * 60_000)
  async reminders() {
    try {
      const n = await this.bookings.sendReminders();
      if (n) this.log.log(`Sent ${n} event reminder(s)`);
    } catch (err) {
      this.log.error(`Reminders failed: ${(err as Error).message}`);
    }
  }
  @Interval(10 * 60_000)
  async housekeeping() {
    try {
      await this.bookings.completeFinishedEvents();
      await this.sessions.purgeExpired();
    } catch (err) {
      this.log.error(`Housekeeping failed: ${(err as Error).message}`);
    }
  }
}
