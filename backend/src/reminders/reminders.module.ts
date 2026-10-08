import { Module } from '@nestjs/common';
import { ActivityLogsModule } from '../activity-logs/activity-logs.module';
import { SystemEventsModule } from '../system-events/system-events.module';
import { RemindersController } from './reminders.controller';
import { RemindersService } from './reminders.service';

@Module({
  imports: [SystemEventsModule, ActivityLogsModule],
  controllers: [RemindersController],
  providers: [RemindersService],
})
export class RemindersModule {}
