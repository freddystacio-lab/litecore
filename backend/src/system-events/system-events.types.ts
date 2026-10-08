import { SystemEventCategory, SystemEventSeverity } from '@prisma/client';

export type SystemEventLayer =
  | 'http'
  | 'validation'
  | 'controller'
  | 'service'
  | 'prisma'
  | 'system'
  | 'security'
  | 'auth';

export type SystemEventMetadata = Record<string, unknown> & {
  layer?: SystemEventLayer;
  module?: string;
};

export type SystemEventContext = {
  requestId?: string;
  ipAddress?: string;
  userAgent?: string;
};

export type RecordSystemEventInput = {
  category: SystemEventCategory;
  severity?: SystemEventSeverity;
  action: string;
  message: string;
  actorUserId?: string;
  entityType?: string;
  entityId?: string;
  layer?: SystemEventLayer;
  module?: string;
  metadata?: SystemEventMetadata;
  context?: SystemEventContext;
};

export type RecordAuditEventInput = Omit<
  RecordSystemEventInput,
  'category' | 'severity'
> & {
  severity?: SystemEventSeverity;
};
