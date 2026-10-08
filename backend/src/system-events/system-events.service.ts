import { Injectable, Logger } from '@nestjs/common';
import { Prisma, SystemEventCategory, SystemEventSeverity } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  RecordAuditEventInput,
  RecordSystemEventInput,
} from './system-events.types';

@Injectable()
export class SystemEventsService {
  private readonly logger = new Logger(SystemEventsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(input: RecordSystemEventInput): Promise<void> {
    try {
      await this.prisma.systemEvent.create({
        data: {
          category: input.category,
          severity: input.severity ?? SystemEventSeverity.INFO,
          action: input.action,
          message: input.message,
          actorUserId: input.actorUserId,
          entityType: input.entityType,
          entityId: input.entityId,
          requestId: input.context?.requestId,
          ipAddress: input.context?.ipAddress,
          userAgent: input.context?.userAgent,
          metadata: this.buildMetadata(input),
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Could not record system event: ${message}`);
    }
  }

  async recordAudit(input: RecordAuditEventInput): Promise<void> {
    await this.record({
      ...input,
      category: SystemEventCategory.AUDIT,
      severity: input.severity ?? SystemEventSeverity.INFO,
    });
  }

  private buildMetadata(
    input: RecordSystemEventInput,
  ): Prisma.InputJsonValue | undefined {
    const metadata = {
      ...input.metadata,
    };

    if (input.layer) {
      metadata.layer = input.layer;
    }

    if (input.module) {
      metadata.module = input.module;
    }

    return Object.keys(metadata).length > 0
      ? (metadata as Prisma.InputJsonValue)
      : undefined;
  }
}
