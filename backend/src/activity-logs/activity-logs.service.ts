import { Injectable, Logger } from '@nestjs/common';
import { ActivityLogEntityType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RecordActivityLogInput } from './activity-logs.types';

const activityLogSelect = {
  id: true,
  entityType: true,
  entityId: true,
  actorUserId: true,
  actorUser: {
    select: {
      id: true,
      name: true,
    },
  },
  action: true,
  title: true,
  description: true,
  metadata: true,
  createdAt: true,
} satisfies Prisma.ActivityLogSelect;

export type ActivityLogResponse = Prisma.ActivityLogGetPayload<{
  select: typeof activityLogSelect;
}>;

@Injectable()
export class ActivityLogsService {
  private readonly logger = new Logger(ActivityLogsService.name);

  constructor(private readonly prisma: PrismaService) {}

  findByEntity(
    entityType: ActivityLogEntityType,
    entityId: string,
  ): Promise<ActivityLogResponse[]> {
    return this.prisma.activityLog.findMany({
      where: {
        entityType: {
          in: this.compatibleEntityTypes(entityType),
        },
        entityId,
      },
      select: activityLogSelect,
      orderBy: [
        {
          createdAt: 'desc',
        },
      ],
      take: 100,
    });
  }

  private compatibleEntityTypes(
    entityType: ActivityLogEntityType,
  ): ActivityLogEntityType[] {
    switch (entityType) {
      case ActivityLogEntityType.CUSTOMER:
      case ActivityLogEntityType.TUTOR:
        return [ActivityLogEntityType.TUTOR, ActivityLogEntityType.CUSTOMER];
      case ActivityLogEntityType.SUBJECT:
      case ActivityLogEntityType.PET:
        return [ActivityLogEntityType.PET, ActivityLogEntityType.SUBJECT];
      case ActivityLogEntityType.BOOKING:
      case ActivityLogEntityType.APPOINTMENT:
        return [
          ActivityLogEntityType.APPOINTMENT,
          ActivityLogEntityType.BOOKING,
        ];
      case ActivityLogEntityType.SUBJECT_RECORD:
      case ActivityLogEntityType.CLINICAL_RECORD:
        return [
          ActivityLogEntityType.CLINICAL_RECORD,
          ActivityLogEntityType.SUBJECT_RECORD,
        ];
      default:
        return [entityType];
    }
  }

  async record(input: RecordActivityLogInput): Promise<void> {
    try {
      await this.prisma.activityLog.create({
        data: {
          entityType: input.entityType,
          entityId: input.entityId,
          actorUserId: input.actorUserId,
          action: input.action,
          title: input.title,
          description: input.description ?? null,
          metadata: this.toMetadata(input.metadata),
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Could not record activity log: ${message}`);
    }
  }

  private toMetadata(
    metadata: RecordActivityLogInput['metadata'],
  ): Prisma.InputJsonValue | undefined {
    if (!metadata || Object.keys(metadata).length === 0) {
      return undefined;
    }

    return metadata as Prisma.InputJsonValue;
  }
}
