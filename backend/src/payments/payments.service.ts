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
  CashSessionStatus,
  PaymentMethod,
  Prisma,
  SaleStatus,
  UserRole,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreatePaymentDto, VoidPaymentDto } from './dto/create-payment.dto';

const paymentSelect = {
  id: true,
  saleId: true,
  cashSessionId: true,
  amountCents: true,
  method: true,
  reference: true,
  notes: true,
  receivedAt: true,
  receivedById: true,
  voidedAt: true,
  voidedById: true,
  voidReason: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PaymentSelect;

const saleForPaymentSelect = {
  id: true,
  number: true,
  status: true,
  totalCents: true,
  createdById: true,
  payments: {
    select: {
      id: true,
      amountCents: true,
      voidedAt: true,
    },
  },
  workSession: {
    select: {
      professionalId: true,
    },
  },
} satisfies Prisma.SaleSelect;

const paymentWithSaleSelect = {
  ...paymentSelect,
  cashSession: {
    select: {
      id: true,
      status: true,
    },
  },
  sale: {
    select: saleForPaymentSelect,
  },
} satisfies Prisma.PaymentSelect;

type PaymentRecord = Prisma.PaymentGetPayload<{ select: typeof paymentSelect }>;
type PaymentWithSaleRecord = Prisma.PaymentGetPayload<{
  select: typeof paymentWithSaleSelect;
}>;
type SaleForPaymentRecord = Prisma.SaleGetPayload<{
  select: typeof saleForPaymentSelect;
}>;

type AuthenticatedActor = {
  id: string;
  role: UserRole;
};

export type PaymentOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async listForSale(saleId: string, context?: PaymentOperationContext) {
    const actor = this.requireActor(context);
    const sale = await this.findAccessibleSale(saleId, actor);
    const payments = await this.prisma.payment.findMany({
      where: { saleId: sale.id },
      select: paymentSelect,
      orderBy: [{ receivedAt: 'desc' }, { createdAt: 'desc' }],
    });

    return payments.map((payment) => this.toPaymentResponse(payment));
  }

  async createForSale(
    saleId: string,
    input: CreatePaymentDto,
    context?: PaymentOperationContext,
  ) {
    const actor = this.requireActor(context);
    this.ensureReferenceIsSafe(input);
    let previousPaidCents = 0;
    let newPaidCents = 0;
    let balanceCents = 0;
    let saleForAudit: SaleForPaymentRecord | undefined;
    let cashSessionId = '';

    const payment = await this.prisma.$transaction(
      async (transaction) => {
        await this.lockSale(saleId, transaction);
        const sale = await transaction.sale.findUnique({
          where: { id: saleId },
          select: saleForPaymentSelect,
        });

        if (!sale) {
          throw new NotFoundException({
            code: 'SALE_NOT_FOUND',
            message: 'Sale not found.',
          });
        }

        this.ensureSaleAccessible(sale, actor);
        this.ensureSaleCanReceivePayment(sale);

        previousPaidCents = this.sumActivePayments(sale.payments);
        newPaidCents = previousPaidCents + input.amountCents;
        balanceCents = sale.totalCents - newPaidCents;
        saleForAudit = sale;

        if (newPaidCents > sale.totalCents) {
          throw new ConflictException({
            code: 'PAYMENT_OVERPAYMENT',
            message: 'Payment amount exceeds the sale balance.',
            details: {
              saleId: sale.id,
              paidCents: previousPaidCents,
              amountCents: input.amountCents,
              totalCents: sale.totalCents,
            },
          });
        }

        const cashSession = await this.findAndLockOpenCashSession(transaction);
        cashSessionId = cashSession.id;

        return transaction.payment.create({
          data: {
            saleId: sale.id,
            cashSessionId: cashSession.id,
            amountCents: input.amountCents,
            method: input.method,
            reference: input.reference ?? null,
            notes: input.notes ?? null,
            receivedAt: input.receivedAt ? new Date(input.receivedAt) : new Date(),
            receivedById: actor.id,
          },
          select: paymentSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordPaymentMutation(
      'payment.created',
      'Payment created.',
      'Se registro un pago.',
      saleForAudit,
      payment,
      actor,
      context,
      previousPaidCents,
      newPaidCents,
      balanceCents,
    );
    await this.recordPaymentLinkedToCashSession(
      saleForAudit,
      payment,
      cashSessionId,
      actor,
      context,
    );

    return this.toPaymentResponse(payment);
  }

  async voidPayment(
    paymentId: string,
    input: VoidPaymentDto,
    context?: PaymentOperationContext,
  ) {
    const actor = this.requireActor(context);
    if (actor.role !== UserRole.ADMIN) {
      throw new ForbiddenException({
        code: 'AUTH_ROLE_DENIED',
        message: 'Only ADMIN can void payments.',
      });
    }

    let previousPaidCents = 0;
    let newPaidCents = 0;
    let balanceCents = 0;
    let saleForAudit: SaleForPaymentRecord | undefined;

    const payment = await this.prisma.$transaction(
      async (transaction) => {
        await this.lockPayment(paymentId, transaction);
        const currentPayment = await transaction.payment.findUnique({
          where: { id: paymentId },
          select: paymentWithSaleSelect,
        });

        if (!currentPayment) {
          throw new NotFoundException({
            code: 'PAYMENT_NOT_FOUND',
            message: 'Payment not found.',
          });
        }

        await this.lockSale(currentPayment.saleId, transaction);

        if (currentPayment.voidedAt) {
          throw new ConflictException({
            code: 'PAYMENT_ALREADY_VOIDED',
            message: 'Payment is already voided.',
          });
        }

        if (
          currentPayment.cashSession?.status === CashSessionStatus.CLOSED
        ) {
          throw new ConflictException({
            code: 'PAYMENT_CASH_SESSION_CLOSED',
            message:
              'Payments linked to a closed cash session cannot be voided.',
            details: {
              paymentId: currentPayment.id,
              cashSessionId: currentPayment.cashSession.id,
            },
          });
        }

        previousPaidCents = this.sumActivePayments(currentPayment.sale.payments);
        newPaidCents = previousPaidCents - currentPayment.amountCents;
        balanceCents = currentPayment.sale.totalCents - newPaidCents;
        saleForAudit = currentPayment.sale;

        return transaction.payment.update({
          where: { id: currentPayment.id },
          data: {
            voidedAt: new Date(),
            voidedById: actor.id,
            voidReason: input.reason,
          },
          select: paymentSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordPaymentMutation(
      'payment.voided',
      'Payment voided.',
      'Se anulo un pago.',
      saleForAudit,
      payment,
      actor,
      context,
      previousPaidCents,
      newPaidCents,
      balanceCents,
    );

    return this.toPaymentResponse(payment);
  }

  private requireActor(context?: PaymentOperationContext): AuthenticatedActor {
    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to use Payments.',
      });
    }

    return {
      id: context.actorUserId,
      role: context.actorRole,
    };
  }

  private async findAccessibleSale(
    saleId: string,
    actor: AuthenticatedActor,
  ): Promise<SaleForPaymentRecord> {
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      select: saleForPaymentSelect,
    });

    if (!sale) {
      throw new NotFoundException({
        code: 'SALE_NOT_FOUND',
        message: 'Sale not found.',
      });
    }

    this.ensureSaleAccessible(sale, actor);
    return sale;
  }

  private ensureSaleAccessible(
    sale: SaleForPaymentRecord,
    actor: AuthenticatedActor,
  ): void {
    if (
      actor.role === UserRole.STAFF &&
      sale.createdById !== actor.id &&
      sale.workSession?.professionalId !== actor.id
    ) {
      throw new ForbiddenException({
        code: 'SALE_MANAGEMENT_DENIED',
        message:
          'STAFF can only manage payments for sales they created or assigned WorkSession sales.',
      });
    }
  }

  private ensureSaleCanReceivePayment(sale: SaleForPaymentRecord): void {
    if (
      sale.status !== SaleStatus.PENDING &&
      sale.status !== SaleStatus.CONFIRMED
    ) {
      throw new ConflictException({
        code: 'PAYMENT_SALE_STATUS_NOT_ALLOWED',
        message: 'Only PENDING or CONFIRMED sales can receive payments.',
        details: {
          saleId: sale.id,
          status: sale.status,
        },
      });
    }
  }

  private ensureReferenceIsSafe(input: CreatePaymentDto): void {
    if (input.method !== PaymentMethod.CARD || !input.reference) {
      return;
    }

    const digits = input.reference.replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 19) {
      throw new BadRequestException({
        code: 'PAYMENT_CARD_DATA_FORBIDDEN',
        message: 'Do not store full card numbers in payment references.',
      });
    }
  }

  private sumActivePayments(
    payments: Array<{ amountCents: number; voidedAt: Date | null }>,
  ): number {
    return payments.reduce(
      (sum, payment) =>
        payment.voidedAt === null ? sum + payment.amountCents : sum,
      0,
    );
  }

  private async lockSale(
    saleId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const rows = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "Sale"
      WHERE "id" = ${saleId}
      FOR UPDATE
    `;

    if (rows.length === 0) {
      throw new NotFoundException({
        code: 'SALE_NOT_FOUND',
        message: 'Sale not found.',
      });
    }
  }

  private async lockPayment(
    paymentId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const rows = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "Payment"
      WHERE "id" = ${paymentId}
      FOR UPDATE
    `;

    if (rows.length === 0) {
      throw new NotFoundException({
        code: 'PAYMENT_NOT_FOUND',
        message: 'Payment not found.',
      });
    }
  }

  private async findAndLockOpenCashSession(
    transaction: Prisma.TransactionClient,
  ): Promise<{ id: string }> {
    const rows = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "CashSession"
      WHERE "status" = 'OPEN'
      ORDER BY "openedAt" DESC
      LIMIT 1
      FOR UPDATE
    `;
    const cashSession = rows[0];

    if (!cashSession) {
      throw new ConflictException({
        code: 'CASH_SESSION_REQUIRED',
        message: 'An open cash session is required to register payments.',
      });
    }

    return cashSession;
  }

  private async recordPaymentMutation(
    action: 'payment.created' | 'payment.voided',
    message: string,
    title: string,
    sale: SaleForPaymentRecord | undefined,
    payment: PaymentRecord,
    actor: AuthenticatedActor,
    context: PaymentOperationContext | undefined,
    previousPaidCents: number,
    newPaidCents: number,
    balanceCents: number,
  ): Promise<void> {
    const metadata = {
      saleId: sale?.id ?? payment.saleId,
      saleNumber: sale?.number,
      paymentId: payment.id,
      cashSessionId: payment.cashSessionId,
      amountCents: payment.amountCents,
      method: payment.method,
      hasReference: Boolean(payment.reference),
      hasNotes: Boolean(payment.notes),
      previousPaidCents,
      newPaidCents,
      balanceCents,
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'Payment',
      entityId: payment.id,
      layer: 'service',
      module: 'payments',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.SALE,
      entityId: metadata.saleId,
      actorUserId: actor.id,
      action,
      title,
      metadata,
    });
  }

  private async recordPaymentLinkedToCashSession(
    sale: SaleForPaymentRecord | undefined,
    payment: PaymentRecord,
    cashSessionId: string,
    actor: AuthenticatedActor,
    context: PaymentOperationContext | undefined,
  ): Promise<void> {
    const metadata = {
      saleId: sale?.id ?? payment.saleId,
      saleNumber: sale?.number,
      paymentId: payment.id,
      cashSessionId,
      amountCents: payment.amountCents,
      method: payment.method,
    };

    await this.systemEvents.recordAudit({
      action: 'payment.linked_to_cash_session',
      message: 'Payment linked to cash session.',
      actorUserId: actor.id,
      entityType: 'Payment',
      entityId: payment.id,
      layer: 'service',
      module: 'payments',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.SALE,
      entityId: metadata.saleId,
      actorUserId: actor.id,
      action: 'payment.linked_to_cash_session',
      title: 'Pago asociado a caja.',
      metadata,
    });
  }

  private toPaymentResponse(payment: PaymentRecord) {
    return {
      ...payment,
      isVoided: Boolean(payment.voidedAt),
    };
  }
}
