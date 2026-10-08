import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  NotificationCategory,
  NotificationSeverity,
  NotificationStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { ListNotificationsQueryDto } from './dto/list-notifications-query.dto';

const notificationSelect = {
  id: true,
  category: true,
  severity: true,
  title: true,
  summary: true,
  status: true,
  recipientUserId: true,
  recipientRole: true,
  relatedEntityType: true,
  relatedEntityId: true,
  sourceAction: true,
  dedupeKey: true,
  metadata: true,
  readAt: true,
  dismissedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.NotificationSelect;

type NotificationRecord = Prisma.NotificationGetPayload<{
  select: typeof notificationSelect;
}>;

type AuthenticatedActor = {
  id: string;
  role: UserRole;
};

export type NotificationOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

export type CreateNotificationInput = {
  category: NotificationCategory;
  severity: NotificationSeverity;
  title: string;
  summary?: string | null;
  recipientUserId?: string | null;
  recipientRole?: UserRole | null;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  sourceAction?: string | null;
  dedupeKey?: string | null;
  metadata?: unknown;
  actorUserId?: string;
};

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
  ) {}

  async findAll(
    query: ListNotificationsQueryDto,
    context?: NotificationOperationContext,
  ) {
    const actor = this.requireActor(context);
    const notifications = await this.prisma.notification.findMany({
      where: {
        AND: [
          this.visibleWhere(actor),
          query.status ? { status: query.status } : {},
          query.category ? { category: query.category } : {},
          query.severity ? { severity: query.severity } : {},
        ],
      },
      select: notificationSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit ?? 50,
    });

    return notifications.map((notification) =>
      this.toNotificationResponse(notification),
    );
  }

  async findOne(id: string, context?: NotificationOperationContext) {
    const actor = this.requireActor(context);
    const notification = await this.findVisibleOrThrow(id, actor);
    return this.toNotificationResponse(notification);
  }

  async markRead(id: string, context?: NotificationOperationContext) {
    const actor = this.requireActor(context);
    const current = await this.findVisibleOrThrow(id, actor);

    if (current.status !== NotificationStatus.UNREAD) {
      return this.toNotificationResponse(current);
    }

    const updated = await this.prisma.notification.update({
      where: { id: current.id },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date(),
      },
      select: notificationSelect,
    });

    await this.recordNotificationEvent(
      'notification.read',
      'Notification marked as read.',
      updated,
      actor.id,
      context,
    );

    return this.toNotificationResponse(updated);
  }

  async dismiss(id: string, context?: NotificationOperationContext) {
    const actor = this.requireActor(context);
    const current = await this.findVisibleOrThrow(id, actor);

    if (current.status === NotificationStatus.DISMISSED) {
      return this.toNotificationResponse(current);
    }

    const updated = await this.prisma.notification.update({
      where: { id: current.id },
      data: {
        status: NotificationStatus.DISMISSED,
        dismissedAt: new Date(),
      },
      select: notificationSelect,
    });

    await this.recordNotificationEvent(
      'notification.dismissed',
      'Notification dismissed.',
      updated,
      actor.id,
      context,
    );

    return this.toNotificationResponse(updated);
  }

  async createNotification(input: CreateNotificationInput) {
    await this.validateRecipient(input.recipientUserId);

    const created = await this.prisma.notification.create({
      data: this.toCreateData(input),
      select: notificationSelect,
    });

    await this.recordNotificationEvent(
      'notification.created',
      'Notification created.',
      created,
      input.actorUserId,
    );

    return this.toNotificationResponse(created);
  }

  async createOrUpdateByDedupeKey(input: CreateNotificationInput) {
    if (!input.dedupeKey) {
      return this.createNotification(input);
    }

    await this.validateRecipient(input.recipientUserId);

    const existing = await this.prisma.notification.findUnique({
      where: { dedupeKey: input.dedupeKey },
      select: notificationSelect,
    });

    if (!existing) {
      return this.createNotification(input);
    }

    const updated = await this.prisma.notification.update({
      where: { id: existing.id },
      data: this.toUpdateData(input),
      select: notificationSelect,
    });

    return this.toNotificationResponse(updated);
  }

  private requireActor(
    context?: NotificationOperationContext,
  ): AuthenticatedActor {
    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to use Notifications.',
      });
    }

    return {
      id: context.actorUserId,
      role: context.actorRole,
    };
  }

  private visibleWhere(actor: AuthenticatedActor): Prisma.NotificationWhereInput {
    const visible: Prisma.NotificationWhereInput[] = [
      { recipientUserId: actor.id },
      { recipientUserId: null, recipientRole: actor.role },
    ];

    if (actor.role === UserRole.ADMIN) {
      visible.push({ recipientUserId: null, recipientRole: null });
    }

    return { OR: visible };
  }

  private async findVisibleOrThrow(
    id: string,
    actor: AuthenticatedActor,
  ): Promise<NotificationRecord> {
    const notification = await this.prisma.notification.findFirst({
      where: {
        AND: [{ id }, this.visibleWhere(actor)],
      },
      select: notificationSelect,
    });

    if (!notification) {
      throw new NotFoundException({
        code: 'NOTIFICATION_NOT_FOUND',
        message: 'Notification not found.',
      });
    }

    return notification;
  }

  private async validateRecipient(recipientUserId?: string | null) {
    if (!recipientUserId) {
      return;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: recipientUserId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'NOTIFICATION_RECIPIENT_NOT_FOUND',
        message: 'Notification recipient user not found.',
      });
    }
  }

  private toCreateData(
    input: CreateNotificationInput,
  ): Prisma.NotificationCreateInput {
    return {
      category: input.category,
      severity: input.severity,
      title: this.limitText(input.title, 160),
      summary: input.summary ? this.limitText(input.summary, 500) : null,
      recipientUser: input.recipientUserId
        ? { connect: { id: input.recipientUserId } }
        : undefined,
      recipientRole: input.recipientRole ?? null,
      relatedEntityType: input.relatedEntityType
        ? this.limitText(input.relatedEntityType, 80)
        : null,
      relatedEntityId: input.relatedEntityId
        ? this.limitText(input.relatedEntityId, 80)
        : null,
      sourceAction: input.sourceAction
        ? this.limitText(input.sourceAction, 120)
        : null,
      dedupeKey: input.dedupeKey ? this.limitText(input.dedupeKey, 240) : null,
      metadata: this.sanitizeMetadata(input.metadata),
    };
  }

  private toUpdateData(
    input: CreateNotificationInput,
  ): Prisma.NotificationUpdateInput {
    return {
      category: input.category,
      severity: input.severity,
      title: this.limitText(input.title, 160),
      summary: input.summary ? this.limitText(input.summary, 500) : null,
      recipientUser: input.recipientUserId
        ? { connect: { id: input.recipientUserId } }
        : { disconnect: true },
      recipientRole: input.recipientRole ?? null,
      relatedEntityType: input.relatedEntityType
        ? this.limitText(input.relatedEntityType, 80)
        : null,
      relatedEntityId: input.relatedEntityId
        ? this.limitText(input.relatedEntityId, 80)
        : null,
      sourceAction: input.sourceAction
        ? this.limitText(input.sourceAction, 120)
        : null,
      metadata: this.sanitizeMetadata(input.metadata),
    };
  }

  private sanitizeMetadata(value: unknown): Prisma.InputJsonValue | undefined {
    const sanitized = this.sanitizeJsonValue(value, 0);
    return sanitized === undefined ? undefined : sanitized;
  }

  private sanitizeJsonValue(
    value: unknown,
    depth: number,
  ): Prisma.InputJsonValue | undefined {
    if (value === undefined || value === null || depth > 4) {
      return undefined;
    }

    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : undefined;
    }

    if (typeof value === 'string') {
      return this.limitText(value, 240);
    }

    if (value instanceof Date) {
      return value.toISOString();
    }

    if (Array.isArray(value)) {
      return value
        .slice(0, 20)
        .map((item) => this.sanitizeJsonValue(item, depth + 1))
        .filter((item) => item !== undefined) as Prisma.InputJsonArray;
    }

    if (typeof value === 'object') {
      const entries = Object.entries(value as Record<string, unknown>).slice(
        0,
        30,
      );
      const output: Record<string, Prisma.InputJsonValue> = {};

      for (const [key, item] of entries) {
        if (this.isForbiddenMetadataKey(key)) {
          continue;
        }

        const sanitized = this.sanitizeJsonValue(item, depth + 1);
        if (sanitized !== undefined) {
          output[this.limitText(key, 80)] = sanitized;
        }
      }

      return Object.keys(output).length > 0
        ? (output as Prisma.InputJsonObject)
        : undefined;
    }

    return undefined;
  }

  private isForbiddenMetadataKey(key: string): boolean {
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    const exactForbidden = new Set([
      'authorization',
      'auth',
      'jwt',
      'password',
      'passwordhash',
      'resettoken',
      'storagekey',
      'secret',
      'token',
      'reference',
      'paymentreference',
      'cardnumber',
      'snapshot',
      'content',
      'notes',
      'diagnosis',
      'treatment',
    ]);

    return (
      exactForbidden.has(normalized) ||
      normalized.includes('password') ||
      normalized.includes('token') ||
      normalized.includes('secret') ||
      normalized.includes('storagekey')
    );
  }

  private limitText(value: string, maxLength: number): string {
    return value.trim().slice(0, maxLength);
  }

  private async recordNotificationEvent(
    action:
      | 'notification.created'
      | 'notification.read'
      | 'notification.dismissed',
    message: string,
    notification: NotificationRecord,
    actorUserId?: string,
    context?: NotificationOperationContext,
  ): Promise<void> {
    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId,
      entityType: 'Notification',
      entityId: notification.id,
      layer: 'service',
      module: 'notifications',
      context,
      metadata: {
        notificationId: notification.id,
        category: notification.category,
        severity: notification.severity,
        status: notification.status,
        recipientUserId: notification.recipientUserId,
        recipientRole: notification.recipientRole,
        relatedEntityType: notification.relatedEntityType,
        relatedEntityId: notification.relatedEntityId,
        sourceAction: notification.sourceAction,
        hasDedupeKey: Boolean(notification.dedupeKey),
      },
    });
  }

  private toNotificationResponse(notification: NotificationRecord) {
    return {
      ...notification,
      metadata: notification.metadata as Record<string, unknown> | null,
    };
  }
}
