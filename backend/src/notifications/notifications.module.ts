import { Module } from '@nestjs/common';
import { SystemEventsModule } from '../system-events/system-events.module';
import { NotificationRulesService } from './notification-rules.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  imports: [SystemEventsModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationRulesService],
  exports: [NotificationsService, NotificationRulesService],
})
export class NotificationsModule {}
