import { ActivityLogEntityType } from '@prisma/client';

export type ActivityLogMetadata = Record<string, unknown>;

export type RecordActivityLogInput = {
  entityType: ActivityLogEntityType;
  entityId: string;
  action: string;
  title: string;
  description?: string | null;
  actorUserId?: string;
  metadata?: ActivityLogMetadata;
};
