import { Module } from '@nestjs/common';
import { ActivityLogsModule } from '../activity-logs/activity-logs.module';
import { SystemEventsModule } from '../system-events/system-events.module';
import { ServicesController } from './services.controller';
import { ServicesService } from './services.service';

@Module({
  imports: [SystemEventsModule, ActivityLogsModule],
  controllers: [ServicesController],
  providers: [ServicesService],
})
export class ServicesModule {}
