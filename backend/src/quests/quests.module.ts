import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { QuestsController } from './quests.controller.js';
import { QuestsSeedService } from './quests.seed.js';
import { QuestsService } from './quests.service.js';

@Module({
  imports: [UsersModule],
  controllers: [QuestsController],
  providers: [QuestsService, QuestsSeedService],
  exports: [QuestsService],
})
export class QuestsModule {}
