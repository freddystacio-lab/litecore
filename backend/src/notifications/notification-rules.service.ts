import { Injectable } from '@nestjs/common';
import {
  AppointmentStatus,
  NotificationCategory,
  NotificationSeverity,
  Prisma,
  ReminderStatus,
  SaleStatus,
  UserRole,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { NotificationsService } from './notifications.service';

const UPCOMING_BOOKING_WINDOW_HOURS = 24;
const OLD_PENDING_SALE_DAYS = 7;
const MAX_RULE_MATCHES = 100;

export type NotificationRuleSyncResult = {
  inventory: {
    lowStock: number;
    outOfStock: number;
  };
  reminders: {
    overdue: number;
  };
  bookings: {
    upcomingUnconfirmed: number;
  };
  sales: {
    pendingOld: number;
  };
};

@Injectable()
export class NotificationRulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly systemEvents: SystemEventsService,
  ) {}

  async runInitialNotificationRules(
    now = new Date(),
    context?: SystemEventContext,
  ): Promise<NotificationRuleSyncResult> {
    const [inventory, reminders, bookings, sales] = await Promise.all([
      this.syncInventoryNotifications(now),
      this.syncReminderNotifications(now),
      this.syncBookingNotifications(now),
      this.syncSalesNotifications(now),
    ]);

    const result = {
      inventory,
      reminders,
      bookings,
      sales,
    };

    await this.recordSyncEvent(result, context);
    return result;
  }

  async syncInventoryNotifications(now = new Date()) {
    const products = await this.prisma.product.findMany({
      where: {
        active: true,
        controlsStock: true,
      },
      select: {
        id: true,
        name: true,
        currentStock: true,
        minimumStock: true,
        unitOfMeasure: true,
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
      take: MAX_RULE_MATCHES,
    });

    let lowStock = 0;
    let outOfStock = 0;

    for (const product of products) {
      const currentStock = this.toNumber(product.currentStock);
      const minimumStock = this.toNumber(product.minimumStock);

      if (currentStock <= 0) {
        outOfStock += 1;
        await this.notifications.createOrUpdateByDedupeKey({
          category: NotificationCategory.INVENTORY,
          severity: NotificationSeverity.CRITICAL,
          title: 'Producto sin stock',
          summary: `${product.name} esta sin stock disponible.`,
          recipientRole: UserRole.ADMIN,
          relatedEntityType: 'Product',
          relatedEntityId: product.id,
          sourceAction: 'inventory.out_of_stock',
          dedupeKey: `inventory.out_of_stock:${product.id}`,
          metadata: {
            productId: product.id,
            currentStock,
            minimumStock,
            unitOfMeasure: product.unitOfMeasure,
            evaluatedAt: now,
          },
        });
        continue;
      }

      if (currentStock <= minimumStock) {
        lowStock += 1;
        await this.notifications.createOrUpdateByDedupeKey({
          category: NotificationCategory.INVENTORY,
          severity: NotificationSeverity.WARNING,
          title: 'Producto bajo stock',
          summary: `${product.name} esta en o bajo su minimo configurado.`,
          recipientRole: UserRole.ADMIN,
          relatedEntityType: 'Product',
          relatedEntityId: product.id,
          sourceAction: 'inventory.low_stock',
          dedupeKey: `inventory.low_stock:${product.id}`,
          metadata: {
            productId: product.id,
            currentStock,
            minimumStock,
            unitOfMeasure: product.unitOfMeasure,
            evaluatedAt: now,
          },
        });
      }
    }

    return { lowStock, outOfStock };
  }

  async syncReminderNotifications(now = new Date()) {
    const reminders = await this.prisma.reminder.findMany({
      where: {
        status: ReminderStatus.PENDING,
        dueAt: { lt: now },
      },
      select: {
        id: true,
        dueAt: true,
        petId: true,
        appointmentId: true,
        workSessionId: true,
      },
      orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
      take: MAX_RULE_MATCHES,
    });

    for (const reminder of reminders) {
      await this.notifications.createOrUpdateByDedupeKey({
        category: NotificationCategory.REMINDERS,
        severity: NotificationSeverity.ACTION_REQUIRED,
        title: 'Recordatorio vencido pendiente',
        summary: 'Hay un recordatorio pendiente con fecha vencida.',
        recipientRole: UserRole.ADMIN,
        relatedEntityType: 'Reminder',
        relatedEntityId: reminder.id,
        sourceAction: 'reminder.overdue',
        dedupeKey: `reminder.overdue:${reminder.id}`,
        metadata: {
          reminderId: reminder.id,
          petId: reminder.petId,
          appointmentId: reminder.appointmentId,
          workSessionId: reminder.workSessionId,
          dueAt: reminder.dueAt,
          evaluatedAt: now,
        },
      });
    }

    return { overdue: reminders.length };
  }

  async syncBookingNotifications(now = new Date()) {
    const windowEnd = new Date(
      now.getTime() + UPCOMING_BOOKING_WINDOW_HOURS * 60 * 60 * 1000,
    );
    const appointments = await this.prisma.appointment.findMany({
      where: {
        status: AppointmentStatus.SCHEDULED,
        startAt: {
          gte: now,
          lte: windowEnd,
        },
      },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        petId: true,
        serviceId: true,
      },
      orderBy: [{ startAt: 'asc' }, { id: 'asc' }],
      take: MAX_RULE_MATCHES,
    });

    for (const appointment of appointments) {
      await this.notifications.createOrUpdateByDedupeKey({
        category: NotificationCategory.AGENDA,
        severity: NotificationSeverity.ACTION_REQUIRED,
        title: 'Cita proxima sin confirmar',
        summary: 'Hay una cita programada dentro de 24 horas que sigue sin confirmar.',
        recipientRole: UserRole.ADMIN,
        relatedEntityType: 'Appointment',
        relatedEntityId: appointment.id,
        sourceAction: 'booking.upcoming_unconfirmed',
        dedupeKey: `booking.upcoming_unconfirmed:${appointment.id}`,
        metadata: {
          appointmentId: appointment.id,
          petId: appointment.petId,
          serviceId: appointment.serviceId,
          startAt: appointment.startAt,
          endAt: appointment.endAt,
          windowHours: UPCOMING_BOOKING_WINDOW_HOURS,
          evaluatedAt: now,
        },
      });
    }

    return { upcomingUnconfirmed: appointments.length };
  }

  async syncSalesNotifications(now = new Date()) {
    const threshold = new Date(
      now.getTime() - OLD_PENDING_SALE_DAYS * 24 * 60 * 60 * 1000,
    );
    const sales = await this.prisma.sale.findMany({
      where: {
        status: SaleStatus.PENDING,
        createdAt: { lt: threshold },
      },
      select: {
        id: true,
        number: true,
        createdAt: true,
        issuedAt: true,
        createdById: true,
        totalCents: true,
        currencyCode: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: MAX_RULE_MATCHES,
    });

    for (const sale of sales) {
      const ageDays = Math.floor(
        (now.getTime() - sale.createdAt.getTime()) / (24 * 60 * 60 * 1000),
      );

      await this.notifications.createOrUpdateByDedupeKey({
        category: NotificationCategory.SALES_PAYMENTS,
        severity: NotificationSeverity.WARNING,
        title: 'Venta pendiente antigua',
        summary: `La venta ${sale.number} sigue pendiente hace mas de ${OLD_PENDING_SALE_DAYS} dias.`,
        recipientRole: UserRole.ADMIN,
        relatedEntityType: 'Sale',
        relatedEntityId: sale.id,
        sourceAction: 'sale.pending_old',
        dedupeKey: `sale.pending_old:${sale.id}`,
        metadata: {
          saleId: sale.id,
          saleNumber: sale.number,
          createdById: sale.createdById,
          createdAt: sale.createdAt,
          issuedAt: sale.issuedAt,
          ageDays,
          thresholdDays: OLD_PENDING_SALE_DAYS,
          totalCents: sale.totalCents,
          currencyCode: sale.currencyCode,
          evaluatedAt: now,
        },
      });
    }

    return { pendingOld: sales.length };
  }

  private async recordSyncEvent(
    result: NotificationRuleSyncResult,
    context?: SystemEventContext,
  ): Promise<void> {
    await this.systemEvents.recordAudit({
      action: 'notification_rules.synced',
      message: 'Initial notification rules evaluated.',
      entityType: 'Notification',
      entityId: 'rules',
      layer: 'service',
      module: 'notifications',
      context,
      metadata: {
        inventoryLowStock: result.inventory.lowStock,
        inventoryOutOfStock: result.inventory.outOfStock,
        overdueReminders: result.reminders.overdue,
        upcomingUnconfirmedBookings: result.bookings.upcomingUnconfirmed,
        oldPendingSales: result.sales.pendingOld,
      },
    });
  }

  private toNumber(value: Prisma.Decimal): number {
    return Number(value.toString());
  }
}
