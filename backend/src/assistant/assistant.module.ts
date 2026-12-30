import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module.js';
import { EventsModule } from '../events/events.module.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';

@Module({
  imports: [EventsModule, BookingsModule],
  controllers: [AssistantController],
  providers: [AssistantService],
})
export class AssistantModule {}
