import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AppointmentStatus,
  CashMovementType,
  CashSessionStatus,
  InventoryMovementType,
  NotificationCategory,
  NotificationSeverity,
  NotificationStatus,
  PaymentMethod,
  Prisma,
  SaleStatus,
  UserRole,
  WorkSessionStatus,
} from '@prisma/client';
import {
  DEFAULT_BUSINESS_TIME_ZONE,
  businessDayRange,
  isCalendarDate,
  isValidTimeZone,
} from '../common/time/business-day';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

type ReportsActor = {
  id: string;
  role: UserRole;
};

export type ReportsOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

type DashboardRange = {
  businessDate: string;
  from: Date;
  to: Date;
  timeZone: string;
};

const paymentMethods = [
  PaymentMethod.CASH,
  PaymentMethod.CARD,
  PaymentMethod.BANK_TRANSFER,
  PaymentMethod.OTHER,
];

const appointmentStatuses = [
  AppointmentStatus.SCHEDULED,
  AppointmentStatus.CONFIRMED,
  AppointmentStatus.COMPLETED,
  AppointmentStatus.CANCELLED,
  AppointmentStatus.NO_SHOW,
];

const terminalWorkSessionStatuses = [
  WorkSessionStatus.COMPLETED,
  WorkSessionStatus.CANCELLED,
];

const actionableSeverities = [
  NotificationSeverity.ACTION_REQUIRED,
  NotificationSeverity.WARNING,
  NotificationSeverity.CRITICAL,
];

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(
    query: DashboardQueryDto,
    context?: ReportsOperationContext,
  ) {
    const actor = this.requireActor(context);
    const range = await this.resolveBusinessDayRange(query.date);
    const [
      cash,
      sales,
      payments,
      inventory,
      operations,
      notifications,
    ] = await Promise.all([
      this.getCash(actor),
      this.getSales(actor, range),
      this.getPayments(actor, range),
      this.getInventory(),
      this.getOperations(actor, range),
      this.getNotifications(actor),
    ]);

    return {
      businessDate: range.businessDate,
      range: {
        from: range.from,
        to: range.to,
        timeZone: range.timeZone,
        startInclusive: true,
        endExclusive: true,
      },
      cash,
      sales,
      payments,
      inventory,
      operations,
      notifications,
      generatedAt: new Date(),
    };
  }

  private requireActor(context?: ReportsOperationContext): ReportsActor {
    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to use Reports.',
      });
    }

    return {
      id: context.actorUserId,
      role: context.actorRole,
    };
  }

  // A business day runs from local midnight to the next local midnight in
  // BusinessSettings.timeZone, so evening activity in Chile stays on its own day.
  private async resolveBusinessDayRange(date?: string): Promise<DashboardRange> {
    if (date !== undefined && !isCalendarDate(date)) {
      throw new BadRequestException({
        code: 'REPORTS_INVALID_DATE',
        message: 'date must be a valid YYYY-MM-DD calendar date.',
      });
    }

    const settings = await this.prisma.businessSettings.findUnique({
      where: { id: 'default' },
      select: { timeZone: true },
    });
    const timeZone =
      settings?.timeZone && isValidTimeZone(settings.timeZone)
        ? settings.timeZone
        : DEFAULT_BUSINESS_TIME_ZONE;

    return businessDayRange(timeZone, date);
  }

  private async getCash(actor: ReportsActor) {
    const [openSession, lastClosedSession] = await Promise.all([
      this.prisma.cashSession.findFirst({
        where: { status: CashSessionStatus.OPEN },
        select: {
          id: true,
          status: true,
          openingFloatCents: true,
          openedAt: true,
          openedById: true,
          payments: {
            select: {
              amountCents: true,
              method: true,
              voidedAt: true,
            },
          },
          movements: {
            select: {
              amountCents: true,
              type: true,
              voidedAt: true,
            },
          },
        },
        orderBy: { openedAt: 'desc' },
      }),
      this.prisma.cashSession.findFirst({
        where: { status: CashSessionStatus.CLOSED },
        select: {
          id: true,
          status: true,
          openedAt: true,
          closedAt: true,
          differenceCents: true,
        },
        orderBy: [{ closedAt: 'desc' }, { openedAt: 'desc' }],
      }),
    ]);

    return {
      status: openSession ? 'OPEN' : lastClosedSession ? 'CLOSED' : 'NONE',
      openSession: openSession
        ? {
            id: openSession.id,
            status: openSession.status,
            openedAt: openSession.openedAt,
            openedById: openSession.openedById,
            expectedCashCents:
              actor.role === UserRole.ADMIN
                ? this.calculateExpectedCash(openSession)
                : null,
          }
        : null,
      lastClosedSession: lastClosedSession
        ? {
            id: lastClosedSession.id,
            status: lastClosedSession.status,
            openedAt: lastClosedSession.openedAt,
            closedAt: lastClosedSession.closedAt,
            differenceCents:
              actor.role === UserRole.ADMIN
                ? lastClosedSession.differenceCents
                : null,
          }
        : null,
    };
  }

  private calculateExpectedCash(session: {
    openingFloatCents: number;
    payments: Array<{
      amountCents: number;
      method: PaymentMethod;
      voidedAt: Date | null;
    }>;
    movements: Array<{
      amountCents: number;
      type: CashMovementType;
      voidedAt: Date | null;
    }>;
  }): number {
    const cashPaymentsCents = session.payments
      .filter(
        (payment) =>
          payment.method === PaymentMethod.CASH && payment.voidedAt === null,
      )
      .reduce((sum, payment) => sum + payment.amountCents, 0);
    const activeMovements = session.movements.filter(
      (movement) => movement.voidedAt === null,
    );
    const movementInCents = activeMovements
      .filter((movement) => this.isMovementIn(movement.type))
      .reduce((sum, movement) => sum + movement.amountCents, 0);
    const movementOutCents = activeMovements
      .filter((movement) => this.isMovementOut(movement.type))
      .reduce((sum, movement) => sum + movement.amountCents, 0);

    return (
      session.openingFloatCents +
      cashPaymentsCents +
      movementInCents -
      movementOutCents
    );
  }

  private isMovementIn(type: CashMovementType): boolean {
    return (
      type === CashMovementType.ADMIN_IN ||
      type === CashMovementType.ADMIN_CORRECTION_IN
    );
  }

  private isMovementOut(type: CashMovementType): boolean {
    return (
      type === CashMovementType.ADMIN_OUT ||
      type === CashMovementType.PETTY_CASH_EXPENSE ||
      type === CashMovementType.ADMIN_CORRECTION_OUT
    );
  }

  private async getSales(actor: ReportsActor, range: DashboardRange) {
    const accessWhere = this.saleAccessWhere(actor);
    const [confirmedAggregate, pendingSales] = await Promise.all([
      this.prisma.sale.aggregate({
        where: {
          AND: [
            accessWhere,
            {
              status: SaleStatus.CONFIRMED,
              confirmedAt: { gte: range.from, lt: range.to },
            },
          ],
        },
        _count: { _all: true },
        _sum: { totalCents: true },
      }),
      this.prisma.sale.findMany({
        where: {
          AND: [
            accessWhere,
            {
              status: SaleStatus.PENDING,
              issuedAt: { gte: range.from, lt: range.to },
            },
          ],
        },
        select: {
          totalCents: true,
          payments: {
            select: {
              amountCents: true,
              voidedAt: true,
            },
          },
        },
      }),
    ]);

    return {
      confirmedCount: confirmedAggregate._count._all,
      confirmedTotalCents: confirmedAggregate._sum.totalCents ?? 0,
      pendingCount: pendingSales.length,
      pendingBalanceCents: pendingSales.reduce(
        (sum, sale) => sum + this.saleBalanceCents(sale),
        0,
      ),
    };
  }

  private saleBalanceCents(sale: {
    totalCents: number;
    payments: Array<{ amountCents: number; voidedAt: Date | null }>;
  }): number {
    const activePaidCents = sale.payments
      .filter((payment) => payment.voidedAt === null)
      .reduce((sum, payment) => sum + payment.amountCents, 0);
    return sale.totalCents - activePaidCents;
  }

  private async getPayments(actor: ReportsActor, range: DashboardRange) {
    const saleAccessWhere = this.saleAccessWhere(actor);
    const [activePayments, voidedPayments] = await Promise.all([
      this.prisma.payment.findMany({
        where: {
          voidedAt: null,
          receivedAt: { gte: range.from, lt: range.to },
          sale: saleAccessWhere,
        },
        select: {
          amountCents: true,
          method: true,
        },
      }),
      this.prisma.payment.findMany({
        where: {
          voidedAt: { gte: range.from, lt: range.to },
          sale: saleAccessWhere,
        },
        select: {
          amountCents: true,
        },
      }),
    ]);

    return {
      activeCount: activePayments.length,
      activeTotalCents: activePayments.reduce(
        (sum, payment) => sum + payment.amountCents,
        0,
      ),
      byMethod: paymentMethods.map((method) => {
        const matching = activePayments.filter(
          (payment) => payment.method === method,
        );
        return {
          method,
          activeCount: matching.length,
          activeAmountCents: matching.reduce(
            (sum, payment) => sum + payment.amountCents,
            0,
          ),
        };
      }),
      voidedCount: voidedPayments.length,
      voidedTotalCents: voidedPayments.reduce(
        (sum, payment) => sum + payment.amountCents,
        0,
      ),
    };
  }

  private async getInventory() {
    const [products, recentAdjustments] = await Promise.all([
      this.prisma.product.findMany({
        where: {
          active: true,
          controlsStock: true,
        },
        select: {
          id: true,
          name: true,
          internalCode: true,
          currentStock: true,
          minimumStock: true,
          unitOfMeasure: true,
        },
        orderBy: [{ name: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.inventoryMovement.findMany({
        where: {
          type: InventoryMovementType.ADJUSTMENT,
          product: {
            active: true,
            controlsStock: true,
          },
        },
        select: {
          id: true,
          productId: true,
          quantityDelta: true,
          occurredAt: true,
          product: {
            select: {
              name: true,
            },
          },
        },
        orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
        take: 5,
      }),
    ]);

    const lowStockProducts = products.filter((product) =>
      product.currentStock.lessThanOrEqualTo(product.minimumStock),
    );
    const outOfStockProducts = products.filter((product) =>
      product.currentStock.equals(0),
    );
    const negativeStockProducts = products.filter((product) =>
      product.currentStock.isNegative(),
    );

    return {
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length,
      negativeStockCount: negativeStockProducts.length,
      lowStockProducts: lowStockProducts
        .map((product) => this.toInventoryProduct(product))
        .slice(0, 8),
      outOfStockProducts: outOfStockProducts
        .map((product) => this.toInventoryProduct(product))
        .slice(0, 8),
      negativeStockProducts: negativeStockProducts
        .map((product) => this.toInventoryProduct(product))
        .slice(0, 8),
      recentAdjustments: recentAdjustments.map((movement) => ({
        id: movement.id,
        productId: movement.productId,
        productName: movement.product.name,
        quantityDelta: movement.quantityDelta.toFixed(3),
        occurredAt: movement.occurredAt,
      })),
    };
  }

  private toInventoryProduct(product: {
    id: string;
    name: string;
    internalCode: string | null;
    currentStock: Prisma.Decimal;
    minimumStock: Prisma.Decimal;
    unitOfMeasure: string;
  }) {
    return {
      ...product,
      currentStock: product.currentStock.toFixed(3),
      minimumStock: product.minimumStock.toFixed(3),
    };
  }

  private async getOperations(actor: ReportsActor, range: DashboardRange) {
    const workSessionAccessWhere = this.workSessionAccessWhere(actor);
    const [
      appointmentsByStatus,
      inProgressWorkSessions,
      closedWorkSessionsByStatus,
    ] = await Promise.all([
      this.prisma.appointment.groupBy({
        by: ['status'],
        where: {
          startAt: { gte: range.from, lt: range.to },
        },
        _count: { _all: true },
      }),
      this.prisma.workSession.count({
        where: {
          AND: [
            workSessionAccessWhere,
            { status: WorkSessionStatus.IN_PROGRESS },
          ],
        },
      }),
      this.prisma.workSession.groupBy({
        by: ['status'],
        where: {
          AND: [
            workSessionAccessWhere,
            {
              status: { in: terminalWorkSessionStatuses },
              closedAt: { gte: range.from, lt: range.to },
            },
          ],
        },
        _count: { _all: true },
      }),
    ]);

    return {
      appointmentsByStatus: appointmentStatuses.map((status) => ({
        status,
        count:
          appointmentsByStatus.find((item) => item.status === status)?._count
            ._all ?? 0,
      })),
      inProgressWorkSessions,
      closedWorkSessionsByStatus: terminalWorkSessionStatuses.map((status) => ({
        status,
        count:
          closedWorkSessionsByStatus.find((item) => item.status === status)
            ?._count._all ?? 0,
      })),
    };
  }

  private async getNotifications(actor: ReportsActor) {
    const visibleWhere = this.visibleNotificationWhere(actor);
    const [unreadCount, unreadActionable, unreadByCategory] = await Promise.all([
      this.prisma.notification.count({
        where: {
          AND: [visibleWhere, { status: NotificationStatus.UNREAD }],
        },
      }),
      this.prisma.notification.groupBy({
        by: ['severity'],
        where: {
          AND: [
            visibleWhere,
            {
              status: NotificationStatus.UNREAD,
              severity: { in: actionableSeverities },
            },
          ],
        },
        _count: { _all: true },
      }),
      this.prisma.notification.groupBy({
        by: ['category'],
        where: {
          AND: [visibleWhere, { status: NotificationStatus.UNREAD }],
        },
        _count: { _all: true },
      }),
    ]);

    return {
      unreadCount,
      unreadActionableBySeverity: actionableSeverities.map((severity) => ({
        severity,
        count:
          unreadActionable.find((item) => item.severity === severity)?._count
            ._all ?? 0,
      })),
      unreadByCategory: Object.values(NotificationCategory).map((category) => ({
        category,
        count:
          unreadByCategory.find((item) => item.category === category)?._count
            ._all ?? 0,
      })),
    };
  }

  private saleAccessWhere(actor: ReportsActor): Prisma.SaleWhereInput {
    if (actor.role === UserRole.ADMIN) {
      return {};
    }

    return {
      OR: [
        { createdById: actor.id },
        { workSession: { professionalId: actor.id } },
      ],
    };
  }

  private workSessionAccessWhere(
    actor: ReportsActor,
  ): Prisma.WorkSessionWhereInput {
    if (actor.role === UserRole.ADMIN) {
      return {};
    }

    return { professionalId: actor.id };
  }

  private visibleNotificationWhere(
    actor: ReportsActor,
  ): Prisma.NotificationWhereInput {
    const visible: Prisma.NotificationWhereInput[] = [
      { recipientUserId: actor.id },
      { recipientUserId: null, recipientRole: actor.role },
    ];

    if (actor.role === UserRole.ADMIN) {
      visible.push({ recipientUserId: null, recipientRole: null });
    }

    return { OR: visible };
  }
}
