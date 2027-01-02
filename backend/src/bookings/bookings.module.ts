import { Module } from '@nestjs/common';
import { PaymentsController } from '../payments/payments.controller.js';
import { PaymentsService } from '../payments/payments.service.js';
import { BookingsController } from './bookings.controller.js';
import { BookingsService } from './bookings.service.js';
import { BookingsTasks } from './bookings.tasks.js';
import { TasksController } from './tasks.controller.js';

@Module({
  controllers: [BookingsController, PaymentsController, TasksController],
  providers: [BookingsService, PaymentsService, BookingsTasks],
  exports: [BookingsService],
})
export class BookingsModule {}
