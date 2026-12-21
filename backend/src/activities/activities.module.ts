import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { ActivitiesController } from './activities.controller.js';
import { UploadsService } from './uploads.service.js';
import { ActivitiesService } from './activities.service.js';

@Module({
  imports: [UsersModule],
  controllers: [ActivitiesController],
  providers: [ActivitiesService, UploadsService],
})
export class ActivitiesModule {}
