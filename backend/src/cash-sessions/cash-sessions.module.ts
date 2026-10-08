import { Module } from '@nestjs/common';
import { ActivityLogsModule } from '../activity-logs/activity-logs.module';
import { SystemEventsModule } from '../system-events/system-events.module';
import { CashMovementsController } from './cash-movements.controller';
import { CashSessionsController } from './cash-sessions.controller';
import { CashSessionsService } from './cash-sessions.service';

@Module({
  imports: [SystemEventsModule, ActivityLogsModule],
  controllers: [CashSessionsController, CashMovementsController],
  providers: [CashSessionsService],
  exports: [CashSessionsService],
})
export class CashSessionsModule {}
