import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { SystemEventCategory } from '@prisma/client';
import { SystemEventsService } from './system-events.service';

@Injectable()
export class SystemEventsLifecycleService implements OnApplicationBootstrap {
  constructor(private readonly systemEvents: SystemEventsService) {}

  async onApplicationBootstrap() {
    await this.systemEvents.record({
      category: SystemEventCategory.SYSTEM,
      action: 'api.started',
      message: 'VetLite API started.',
      layer: 'system',
      module: 'api',
      metadata: {
        service: 'vetlite-backend',
      },
    });
  }
}
