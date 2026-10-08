import { Module } from '@nestjs/common';
import { ActivityLogsModule } from '../activity-logs/activity-logs.module';
import { AttachmentsModule } from '../attachments/attachments.module';
import { SystemEventsModule } from '../system-events/system-events.module';
import { DocumentPdfService } from './document-pdf.service';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [AttachmentsModule, SystemEventsModule, ActivityLogsModule],
  controllers: [DocumentsController],
  providers: [DocumentsService, DocumentPdfService],
})
export class DocumentsModule {}
