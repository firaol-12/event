import { Module } from '@nestjs/common';
import { OrganizerController } from './organizer.controller.js';
import { OrganizerService } from './organizer.service.js';
import { UploadsService } from './uploads.service.js';

@Module({
  controllers: [OrganizerController],
  providers: [OrganizerService, UploadsService],
})
export class OrganizerModule {}
