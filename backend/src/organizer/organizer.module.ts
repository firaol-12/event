import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module.js';
import { OrganizerController } from './organizer.controller.js';
import { OrganizerService } from './organizer.service.js';
import { UploadsService } from './uploads.service.js';
import { PosterService } from './poster.service.js';

@Module({
  imports: [BookingsModule],
  controllers: [OrganizerController],
  providers: [OrganizerService, UploadsService, PosterService],
})
export class OrganizerModule {}
