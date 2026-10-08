import { Module } from '@nestjs/common';
import { SystemEventsModule } from '../system-events/system-events.module';
import { PrivacyRequestsController } from './privacy-requests.controller';
import { PrivacyRequestsService } from './privacy-requests.service';

@Module({
  controllers: [PrivacyRequestsController],
  imports: [SystemEventsModule],
  providers: [PrivacyRequestsService],
})
export class PrivacyRequestsModule {}
