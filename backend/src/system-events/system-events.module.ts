import { Module } from '@nestjs/common';
import { SystemEventsLifecycleService } from './system-events-lifecycle.service';
import { SystemEventsService } from './system-events.service';

@Module({
  providers: [SystemEventsService, SystemEventsLifecycleService],
  exports: [SystemEventsService],
})
export class SystemEventsModule {}

