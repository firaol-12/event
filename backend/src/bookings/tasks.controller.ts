import { Controller, Get, Headers, UnauthorizedException } from '@nestjs/common';
import { Public } from '../common/auth.decorators.js';
import { BookingsTasks } from './bookings.tasks.js';

/** Runs the background jobs on demand, because Vercel does not keep timers alive. */
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: BookingsTasks) {}

  @Public()
  @Get('run')
  async run(@Headers('authorization') auth?: string) {
    const secret = process.env.CRON_SECRET;
    if (!secret || auth !== `Bearer ${secret}`) throw new UnauthorizedException();
    await this.tasks.releaseExpiredHolds();
    await this.tasks.reminders();
    await this.tasks.housekeeping();
    return { ok: true };
  }
}
