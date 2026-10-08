import { Module } from '@nestjs/common';
import { PresetsModule } from '../presets/presets.module';
import { SystemEventsModule } from '../system-events/system-events.module';
import { BusinessSettingsController } from './business-settings.controller';
import { BusinessSettingsService } from './business-settings.service';

@Module({
  imports: [PresetsModule, SystemEventsModule],
  controllers: [BusinessSettingsController],
  providers: [BusinessSettingsService],
})
export class BusinessSettingsModule {}
