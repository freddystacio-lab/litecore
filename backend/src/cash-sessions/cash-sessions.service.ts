import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  CashMovementType,
  CashSessionStatus,
  PaymentMethod,
  Prisma,
  UserRole,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import {
  CloseCashSessionDto,
  CreateCashMovementDto,
  OpenCashSessionDto,
  VoidCashMovementDto,
} from './dto/cash-session-request.dto';

const cashSessionSummarySelect = {
  id: true,
  status: true,
  openingFloatCents: true,
  openedAt: true,
  openedById: true,
  openingNote: true,
  closedAt: true,
  closedById: true,
  closingNote: true,
  expectedCashCents: true,
  countedCashCents: true,
  differenceCents: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CashSessionSelect;

const cashMovementSelect = {
  id: true,
  cashSessionId: true,
  type: true,
  amountCents: true,
  reason: true,
  notes: true,
  occurredAt: true,
  createdById: true,
  voidedAt: true,
  voidedById: true,
  voidReason: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CashMovementSelect;

const cashSessionDetailSelect = {
  ...cashSessionSummarySelect,
  movements: {
    select: cashMovementSelect,
    orderBy: [{ occurredAt: 'asc' }, { createdAt: 'asc' }],
  },
} satisfies Prisma.CashSessionSelect;

const cashSessionReportSelect = {
  ...cashSessionDetailSelect,
  payments: {
    select: {
      id: true,
      saleId: true,
      amountCents: true,
      method: true,
      receivedAt: true,
      receivedById: true,
      voidedAt: true,
      sale: {
        select: {
          number: true,
        },
      },
    },
    orderBy: [{ receivedAt: 'asc' }, { createdAt: 'asc' }],
  },
} satisfies Prisma.CashSessionSelect;

type CashSessionSummaryRecord = Prisma.CashSessionGetPayload<{
  select: typeof cashSessionSummarySelect;
}>;
type CashMovementRecord = Prisma.CashMovementGetPayload<{
  select: typeof cashMovementSelect;
}>;
type CashSessionDetailRecord = Prisma.CashSessionGetPayload<{
  select: typeof cashSessionDetailSelect;
}>;
type CashSessionReportRecord = Prisma.CashSessionGetPayload<{
  select: typeof cashSessionReportSelect;
}>;

type AuthenticatedActor = {
  id: string;
  role: UserRole;
};

export type CashSessionOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

type CashReportCalculations = {
  cashPaymentsCents: number;
  movementInCents: number;
  movementOutCents: number;
  expectedCashCents: number;
  paymentMethodTotals: Array<{
    method: PaymentMethod;
    activeAmountCents: number;
    activeCount: number;
    voidedAmountCents: number;
    voidedCount: number;
  }>;
  movementTotals: {
    activeInCents: number;
    activeOutCents: number;
    netActiveCents: number;
    voidedInCents: number;
    voidedOutCents: number;
  };
};

@Injectable()
export class CashSessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async current(context?: CashSessionOperationContext) {
    this.requireActor(context);
    const session = await this.prisma.cashSession.findFirst({
      where: { status: CashSessionStatus.OPEN },
      select: cashSessionSummarySelect,
      orderBy: { openedAt: 'desc' },
    });

    return session ? this.toSummaryResponse(session) : null;
  }

  async findAll(context?: CashSessionOperationContext) {
    this.requireActor(context);
    const sessions = await this.prisma.cashSession.findMany({
      select: cashSessionSummarySelect,
      orderBy: [{ openedAt: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });

    return sessions.map((session) => this.toSummaryResponse(session));
  }

  async findOne(id: string, context?: CashSessionOperationContext) {
    this.requireActor(context);
    const session = await this.findSessionOrThrow(id);
    return this.toDetailResponse(session);
  }

  async open(input: OpenCashSessionDto, context?: CashSessionOperationContext) {
    const actor = this.requireAdmin(context, 'Only ADMIN can open cash sessions.');
    let opened: CashSessionSummaryRecord;

    try {
      opened = await this.prisma.$transaction(
        async (transaction) => {
          const existingOpen = await transaction.cashSession.findFirst({
            where: { status: CashSessionStatus.OPEN },
            select: { id: true },
          });

          if (existingOpen) {
            throw new ConflictException({
              code: 'CASH_SESSION_ALREADY_OPEN',
              message: 'There is already an open cash session.',
              details: { cashSessionId: existingOpen.id },
            });
          }

          return transaction.cashSession.create({
            data: {
              openingFloatCents: input.openingFloatCents,
              openingNote: input.openingNote ?? null,
              openedById: actor.id,
              openedAt: new Date(),
            },
            select: cashSessionSummarySelect,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          code: 'CASH_SESSION_ALREADY_OPEN',
          message: 'There is already an open cash session.',
        });
      }
      throw error;
    }

    await this.recordSessionEvent(
      'cash_session.opened',
      'Cash session opened.',
      'Se abrio caja.',
      opened,
      actor,
      context,
    );

    return this.toSummaryResponse(opened);
  }

  async createMovement(
    cashSessionId: string,
    input: CreateCashMovementDto,
    context?: CashSessionOperationContext,
  ) {
    const actor = this.requireAdmin(
      context,
      'Only ADMIN can create cash movements.',
    );

    const movement = await this.prisma.$transaction(
      async (transaction) => {
        await this.lockCashSession(cashSessionId, transaction);
        const session = await transaction.cashSession.findUnique({
          where: { id: cashSessionId },
          select: { id: true, status: true },
        });

        if (!session) {
          throw new NotFoundException({
            code: 'CASH_SESSION_NOT_FOUND',
            message: 'Cash session not found.',
          });
        }

        this.ensureOpenSession(session);

        return transaction.cashMovement.create({
          data: {
            cashSessionId: session.id,
            type: input.type,
            amountCents: input.amountCents,
            reason: input.reason,
            notes: input.notes ?? null,
            occurredAt: new Date(),
            createdById: actor.id,
          },
          select: cashMovementSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordMovementEvent(
      'cash_movement.created',
      'Cash movement created.',
      'Se registro movimiento de caja.',
      movement,
      actor,
      context,
    );

    return this.toMovementResponse(movement);
  }

  async voidMovement(
    cashMovementId: string,
    input: VoidCashMovementDto,
    context?: CashSessionOperationContext,
  ) {
    const actor = this.requireAdmin(
      context,
      'Only ADMIN can void cash movements.',
    );

    const movement = await this.prisma.$transaction(
      async (transaction) => {
        await this.lockCashMovement(cashMovementId, transaction);
        const current = await transaction.cashMovement.findUnique({
          where: { id: cashMovementId },
          select: {
            ...cashMovementSelect,
            cashSession: {
              select: {
                id: true,
                status: true,
              },
            },
          },
        });

        if (!current) {
          throw new NotFoundException({
            code: 'CASH_MOVEMENT_NOT_FOUND',
            message: 'Cash movement not found.',
          });
        }

        await this.lockCashSession(current.cashSessionId, transaction);
        this.ensureOpenSession(current.cashSession);

        if (current.voidedAt) {
          throw new ConflictException({
            code: 'CASH_MOVEMENT_ALREADY_VOIDED',
            message: 'Cash movement is already voided.',
          });
        }

        return transaction.cashMovement.update({
          where: { id: current.id },
          data: {
            voidedAt: new Date(),
            voidedById: actor.id,
            voidReason: input.reason,
          },
          select: cashMovementSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordMovementEvent(
      'cash_movement.voided',
      'Cash movement voided.',
      'Se anulo movimiento de caja.',
      movement,
      actor,
      context,
    );

    return this.toMovementResponse(movement);
  }

  async close(
    cashSessionId: string,
    input: CloseCashSessionDto,
    context?: CashSessionOperationContext,
  ) {
    const actor = this.requireAdmin(
      context,
      'Only ADMIN can close cash sessions.',
    );

    const closed = await this.prisma.$transaction(
      async (transaction) => {
        await this.lockCashSession(cashSessionId, transaction);
        const session = await transaction.cashSession.findUnique({
          where: { id: cashSessionId },
          select: cashSessionReportSelect,
        });

        if (!session) {
          throw new NotFoundException({
            code: 'CASH_SESSION_NOT_FOUND',
            message: 'Cash session not found.',
          });
        }

        this.ensureOpenSession(session);
        const calculations = this.calculateReport(session);
        const differenceCents =
          input.countedCashCents - calculations.expectedCashCents;

        if (differenceCents !== 0 && !input.closingNote) {
          throw new BadRequestException({
            code: 'CASH_SESSION_CLOSING_NOTE_REQUIRED',
            message: 'Closing note is required when cash difference is not zero.',
            details: {
              cashSessionId: session.id,
              expectedCashCents: calculations.expectedCashCents,
              countedCashCents: input.countedCashCents,
              differenceCents,
            },
          });
        }

        return transaction.cashSession.update({
          where: { id: session.id },
          data: {
            status: CashSessionStatus.CLOSED,
            closedAt: new Date(),
            closedById: actor.id,
            closingNote: input.closingNote ?? null,
            expectedCashCents: calculations.expectedCashCents,
            countedCashCents: input.countedCashCents,
            differenceCents,
          },
          select: cashSessionReportSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordSessionEvent(
      'cash_session.closed',
      'Cash session closed.',
      'Se cerro caja.',
      closed,
      actor,
      context,
    );

    return this.toReportResponse(closed);
  }

  async report(id: string, context?: CashSessionOperationContext) {
    this.requireActor(context);
    const session = await this.prisma.cashSession.findUnique({
      where: { id },
      select: cashSessionReportSelect,
    });

    if (!session) {
      throw new NotFoundException({
        code: 'CASH_SESSION_NOT_FOUND',
        message: 'Cash session not found.',
      });
    }

    return this.toReportResponse(session);
  }

  private requireActor(context?: CashSessionOperationContext): AuthenticatedActor {
    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to use Cash Sessions.',
      });
    }

    return {
      id: context.actorUserId,
      role: context.actorRole,
    };
  }

  private requireAdmin(
    context: CashSessionOperationContext | undefined,
    message: string,
  ): AuthenticatedActor {
    const actor = this.requireActor(context);
    if (actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException({
        code: 'AUTH_ROLE_DENIED',
        message,
      });
    }

    return actor;
  }

  private async findSessionOrThrow(
    id: string,
  ): Promise<CashSessionDetailRecord> {
    const session = await this.prisma.cashSession.findUnique({
      where: { id },
      select: cashSessionDetailSelect,
    });

    if (!session) {
      throw new NotFoundException({
        code: 'CASH_SESSION_NOT_FOUND',
        message: 'Cash session not found.',
      });
    }

    return session;
  }

  private ensureOpenSession(session: {
    id: string;
    status: CashSessionStatus;
  }): void {
    if (session.status !== CashSessionStatus.OPEN) {
      throw new ConflictException({
        code: 'CASH_SESSION_CLOSED',
        message: 'Closed cash sessions cannot be mutated.',
        details: { cashSessionId: session.id, status: session.status },
      });
    }
  }

  private calculateReport(
    session: Pick<CashSessionReportRecord, 'openingFloatCents' | 'payments' | 'movements'>,
  ): CashReportCalculations {
    const methods = [
      PaymentMethod.CASH,
      PaymentMethod.CARD,
      PaymentMethod.BANK_TRANSFER,
      PaymentMethod.OTHER,
    ];
    const paymentMethodTotals = methods.map((method) => {
      const matching = session.payments.filter((payment) => payment.method === method);
      const active = matching.filter((payment) => !payment.voidedAt);
      const voided = matching.filter((payment) => Boolean(payment.voidedAt));

      return {
        method,
        activeAmountCents: active.reduce((sum, payment) => sum + payment.amountCents, 0),
        activeCount: active.length,
        voidedAmountCents: voided.reduce((sum, payment) => sum + payment.amountCents, 0),
        voidedCount: voided.length,
      };
    });

    const activeMovements = session.movements.filter((movement) => !movement.voidedAt);
    const voidedMovements = session.movements.filter((movement) => Boolean(movement.voidedAt));
    const activeInCents = activeMovements
      .filter((movement) => this.isMovementIn(movement.type))
      .reduce((sum, movement) => sum + movement.amountCents, 0);
    const activeOutCents = activeMovements
      .filter((movement) => this.isMovementOut(movement.type))
      .reduce((sum, movement) => sum + movement.amountCents, 0);
    const voidedInCents = voidedMovements
      .filter((movement) => this.isMovementIn(movement.type))
      .reduce((sum, movement) => sum + movement.amountCents, 0);
    const voidedOutCents = voidedMovements
      .filter((movement) => this.isMovementOut(movement.type))
      .reduce((sum, movement) => sum + movement.amountCents, 0);
    const cashPaymentsCents =
      paymentMethodTotals.find((total) => total.method === PaymentMethod.CASH)
        ?.activeAmountCents ?? 0;
    const expectedCashCents =
      session.openingFloatCents + cashPaymentsCents + activeInCents - activeOutCents;

    return {
      cashPaymentsCents,
      movementInCents: activeInCents,
      movementOutCents: activeOutCents,
      expectedCashCents,
      paymentMethodTotals,
      movementTotals: {
        activeInCents,
        activeOutCents,
        netActiveCents: activeInCents - activeOutCents,
        voidedInCents,
        voidedOutCents,
      },
    };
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

  private async lockCashSession(
    cashSessionId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const rows = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "CashSession"
      WHERE "id" = ${cashSessionId}
      FOR UPDATE
    `;

    if (rows.length === 0) {
      throw new NotFoundException({
        code: 'CASH_SESSION_NOT_FOUND',
        message: 'Cash session not found.',
      });
    }
  }

  private async lockCashMovement(
    cashMovementId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const rows = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "CashMovement"
      WHERE "id" = ${cashMovementId}
      FOR UPDATE
    `;

    if (rows.length === 0) {
      throw new NotFoundException({
        code: 'CASH_MOVEMENT_NOT_FOUND',
        message: 'Cash movement not found.',
      });
    }
  }

  private async recordSessionEvent(
    action: 'cash_session.opened' | 'cash_session.closed',
    message: string,
    title: string,
    session: CashSessionSummaryRecord,
    actor: AuthenticatedActor,
    context?: CashSessionOperationContext,
  ): Promise<void> {
    const metadata = {
      cashSessionId: session.id,
      status: session.status,
      openingFloatCents: session.openingFloatCents,
      expectedCashCents: session.expectedCashCents,
      countedCashCents: session.countedCashCents,
      differenceCents: session.differenceCents,
      hasOpeningNote: Boolean(session.openingNote),
      hasClosingNote: Boolean(session.closingNote),
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'CashSession',
      entityId: session.id,
      layer: 'service',
      module: 'cash-sessions',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CASH_SESSION,
      entityId: session.id,
      actorUserId: actor.id,
      action,
      title,
      metadata,
    });
  }

  private async recordMovementEvent(
    action: 'cash_movement.created' | 'cash_movement.voided',
    message: string,
    title: string,
    movement: CashMovementRecord,
    actor: AuthenticatedActor,
    context?: CashSessionOperationContext,
  ): Promise<void> {
    const metadata = {
      cashSessionId: movement.cashSessionId,
      cashMovementId: movement.id,
      movementType: movement.type,
      amountCents: movement.amountCents,
      hasReason: Boolean(movement.reason),
      hasNotes: Boolean(movement.notes),
      isVoided: Boolean(movement.voidedAt),
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'CashMovement',
      entityId: movement.id,
      layer: 'service',
      module: 'cash-sessions',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CASH_SESSION,
      entityId: movement.cashSessionId,
      actorUserId: actor.id,
      action,
      title,
      metadata,
    });
  }

  private toSummaryResponse(session: CashSessionSummaryRecord) {
    const { openingNote, closingNote, ...fields } = session;
    return {
      ...fields,
      hasOpeningNote: Boolean(openingNote),
      hasClosingNote: Boolean(closingNote),
    };
  }

  private toDetailResponse(session: CashSessionDetailRecord) {
    const { movements, ...fields } = session;
    return {
      ...this.toSummaryResponse(fields),
      openingNote: session.openingNote,
      closingNote: session.closingNote,
      movements: movements.map((movement) => this.toMovementResponse(movement)),
    };
  }

  private toMovementResponse(movement: CashMovementRecord) {
    return {
      ...movement,
      isVoided: Boolean(movement.voidedAt),
    };
  }

  private toReportResponse(session: CashSessionReportRecord) {
    const calculations = this.calculateReport(session);
    return {
      ...this.toDetailResponse(session),
      cashPaymentsCents: calculations.cashPaymentsCents,
      movementInCents: calculations.movementInCents,
      movementOutCents: calculations.movementOutCents,
      currentExpectedCashCents: calculations.expectedCashCents,
      paymentMethodTotals: calculations.paymentMethodTotals,
      movementTotals: calculations.movementTotals,
      payments: session.payments.map((payment) => ({
        id: payment.id,
        saleId: payment.saleId,
        saleNumber: payment.sale.number,
        method: payment.method,
        amountCents: payment.amountCents,
        receivedAt: payment.receivedAt,
        receivedById: payment.receivedById,
        isVoided: Boolean(payment.voidedAt),
      })),
    };
  }
}
