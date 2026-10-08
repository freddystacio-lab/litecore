import { Module } from '@nestjs/common';
import { ActivityLogsModule } from '../activity-logs/activity-logs.module';
import { AttachmentsModule } from '../attachments/attachments.module';
import { DocumentPdfService } from '../documents/document-pdf.service';
import { SystemEventsModule } from '../system-events/system-events.module';
import { QuotesController } from './quotes.controller';
import { QuotesService } from './quotes.service';

@Module({
  imports: [SystemEventsModule, ActivityLogsModule, AttachmentsModule],
  controllers: [QuotesController],
  providers: [QuotesService, DocumentPdfService],
})
export class QuotesModule {}
