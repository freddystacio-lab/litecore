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
  InventoryMovementReason,
  InventoryMovementSourceType,
  InventoryMovementType,
  Prisma,
  QuoteItemType,
  QuoteStatus,
  SaleItemSourceType,
  SaleItemStockHandling,
  SaleItemType,
  SaleSourceType,
  SaleStatus,
  UserRole,
  WorkSessionStatus,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import {
  businessDatePart,
  resolveBusinessTimeZone,
} from '../common/time/business-day';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import {
  CreateSaleDto,
  CreateSaleItemDto,
  SaleReasonDto,
  UpdateSaleDiscountDto,
} from './dto/create-sale.dto';
import { ListSalesQueryDto } from './dto/list-sales-query.dto';

const saleSummarySelect = {
  id: true,
  number: true,
  status: true,
  sourceType: true,
  sourceId: true,
  quoteId: true,
  workSessionId: true,
  tutorId: true,
  petId: true,
  createdById: true,
  confirmedById: true,
  cancelledById: true,
  voidedById: true,
  issuedAt: true,
  confirmedAt: true,
  cancelledAt: true,
  voidedAt: true,
  cancellationReason: true,
  voidReason: true,
  customerNameSnapshot: true,
  customerPhoneSnapshot: true,
  customerEmailSnapshot: true,
  subjectNameSnapshot: true,
  professionalNameSnapshot: true,
  currencyCode: true,
  subtotalCents: true,
  discountCents: true,
  totalCents: true,
  createdAt: true,
  updatedAt: true,
  payments: {
    select: {
      amountCents: true,
      voidedAt: true,
    },
  },
  _count: {
    select: {
      items: true,
    },
  },
} satisfies Prisma.SaleSelect;

const saleDetailSelect = {
  ...saleSummarySelect,
  notes: true,
  items: {
    select: {
      id: true,
      itemType: true,
      sourceType: true,
      sourceId: true,
      serviceId: true,
      productId: true,
      quoteItemId: true,
      inventoryMovementId: true,
      stockHandling: true,
      description: true,
      productNameSnapshot: true,
      productInternalCodeSnapshot: true,
      productBarcodeSnapshot: true,
      productUnitOfMeasureSnapshot: true,
      quantity: true,
      unitPriceCents: true,
      lineTotalCents: true,
      sortOrder: true,
      createdAt: true,
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  },
  workSession: {
    select: {
      professionalId: true,
    },
  },
} satisfies Prisma.SaleSelect;

const serviceSnapshotSelect = {
  id: true,
  name: true,
  description: true,
  priceCents: true,
  active: true,
} satisfies Prisma.ServiceSelect;

const productSaleSnapshotSelect = {
  id: true,
  internalCode: true,
  barcode: true,
  name: true,
  salePriceCents: true,
  unitOfMeasure: true,
  active: true,
  controlsStock: true,
} satisfies Prisma.ProductSelect;

const quoteForSaleSelect = {
  id: true,
  number: true,
  status: true,
  discountCents: true,
  tutorId: true,
  petId: true,
  workSessionId: true,
  createdById: true,
  customerNameSnapshot: true,
  customerPhoneSnapshot: true,
  customerEmailSnapshot: true,
  subjectNameSnapshot: true,
  professionalNameSnapshot: true,
  currencyCode: true,
  sale: {
    select: {
      id: true,
    },
  },
  workSession: {
    select: {
      professionalId: true,
    },
  },
  items: {
    select: {
      id: true,
      itemType: true,
      serviceId: true,
      productId: true,
      description: true,
      productNameSnapshot: true,
      productInternalCodeSnapshot: true,
      productBarcodeSnapshot: true,
      productUnitOfMeasureSnapshot: true,
      quantity: true,
      unitPriceCents: true,
      lineTotalCents: true,
      sortOrder: true,
      product: {
        select: {
          controlsStock: true,
        },
      },
    },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  },
} satisfies Prisma.QuoteSelect;

const workSessionForSaleSelect = {
  id: true,
  status: true,
  petId: true,
  tutorId: true,
  professionalId: true,
  petNameSnapshot: true,
  tutorNameSnapshot: true,
  tutorPhoneSnapshot: true,
  tutorEmailSnapshot: true,
  professionalNameSnapshot: true,
  sale: {
    select: {
      id: true,
    },
  },
  services: {
    select: {
      id: true,
      serviceId: true,
      serviceNameSnapshot: true,
      serviceDescriptionSnapshot: true,
      unitPriceCentsSnapshot: true,
      quantity: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  },
  products: {
    where: { voidedAt: null },
    select: {
      id: true,
      productId: true,
      productNameSnapshot: true,
      productInternalCodeSnapshot: true,
      productBarcodeSnapshot: true,
      productUnitOfMeasureSnapshot: true,
      unitPriceCentsSnapshot: true,
      quantity: true,
      inventoryMovementId: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.WorkSessionSelect;

type SaleSummaryRecord = Prisma.SaleGetPayload<{
  select: typeof saleSummarySelect;
}>;
type SaleDetailRecord = Prisma.SaleGetPayload<{
  select: typeof saleDetailSelect;
}>;
type ProductSaleSnapshot = Prisma.ProductGetPayload<{
  select: typeof productSaleSnapshotSelect;
}>;
type QuoteForSale = Prisma.QuoteGetPayload<{ select: typeof quoteForSaleSelect }>;
type WorkSessionForSale = Prisma.WorkSessionGetPayload<{
  select: typeof workSessionForSaleSelect;
}>;

type AuthenticatedActor = {
  id: string;
  role: UserRole;
};

type SaleSourceSnapshot = {
  tutorId: string | null;
  petId: string | null;
  customerNameSnapshot: string | null;
  customerPhoneSnapshot: string | null;
  customerEmailSnapshot: string | null;
  subjectNameSnapshot: string | null;
  professionalNameSnapshot: string | null;
};

type PreparedSaleItem = {
  itemType: SaleItemType;
  sourceType: SaleItemSourceType;
  sourceId: string | null;
  serviceId: string | null;
  productId: string | null;
  quoteItemId: string | null;
  stockHandling: SaleItemStockHandling;
  description: string;
  productNameSnapshot: string | null;
  productInternalCodeSnapshot: string | null;
  productBarcodeSnapshot: string | null;
  productUnitOfMeasureSnapshot: ProductSaleSnapshot['unitOfMeasure'] | null;
  quantity: Prisma.Decimal;
  unitPriceCents: number;
  lineTotalCents: number;
  sortOrder: number;
};

type LockedSaleProduct = {
  id: string;
  controlsStock: boolean;
  currentStock: Prisma.Decimal;
};

type InventoryMovementAudit = {
  id: string;
  productId: string;
  type: InventoryMovementType;
  quantityDelta: Prisma.Decimal;
  stockBefore: Prisma.Decimal;
  stockAfter: Prisma.Decimal;
  reason: InventoryMovementReason;
  sourceType: InventoryMovementSourceType | null;
  sourceId: string | null;
};

export type SaleOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async findAll(query: ListSalesQueryDto = {}, context?: SaleOperationContext) {
    const actor = this.requireActor(context);
    const sales = await this.prisma.sale.findMany({
      where: this.buildListWhere(query, actor),
      select: saleSummarySelect,
      orderBy: [{ issuedAt: 'desc' }, { createdAt: 'desc' }],
    });

    return sales.map((sale) => this.toSummaryResponse(sale));
  }

  async findOne(id: string, context?: SaleOperationContext) {
    const actor = this.requireActor(context);
    const sale = await this.findAccessibleSale(id, actor);
    return this.toDetailResponse(sale);
  }

  async createDirect(input: CreateSaleDto, context?: SaleOperationContext) {
    const actor = this.requireActor(context);
    this.assertDiscountChangeAllowed(actor, input.discountCents, 0);
    const [source, items, currencyCode] = await Promise.all([
      this.resolveDirectSource(input, actor),
      this.prepareDirectItems(input.items ?? []),
      this.resolveCurrencyCode(),
    ]);

    return this.createSaleRecord(
      {
        status: input.status ?? SaleStatus.DRAFT,
        sourceType: SaleSourceType.DIRECT,
        sourceId: null,
        quoteId: null,
        workSessionId: null,
        notes: input.notes ?? null,
        discountCents: input.discountCents ?? 0,
      },
      source,
      items,
      currencyCode,
      actor,
      context,
    );
  }

  async createFromQuote(quoteId: string, context?: SaleOperationContext) {
    const actor = this.requireActor(context);
    const quote = await this.findQuoteForSale(quoteId, actor);
    const items = this.prepareItemsFromQuote(quote);

    const sale = await this.createSaleRecord(
      {
        status: SaleStatus.DRAFT,
        sourceType: SaleSourceType.QUOTE,
        sourceId: quote.id,
        quoteId: quote.id,
        workSessionId: quote.workSessionId,
        notes: null,
        discountCents: quote.discountCents,
      },
      {
        tutorId: quote.tutorId,
        petId: quote.petId,
        customerNameSnapshot: quote.customerNameSnapshot,
        customerPhoneSnapshot: quote.customerPhoneSnapshot,
        customerEmailSnapshot: quote.customerEmailSnapshot,
        subjectNameSnapshot: quote.subjectNameSnapshot,
        professionalNameSnapshot: quote.professionalNameSnapshot,
      },
      items,
      quote.currencyCode,
      actor,
      context,
      true,
    );

    return sale;
  }

  async createFromWorkSession(
    workSessionId: string,
    context?: SaleOperationContext,
  ) {
    const actor = this.requireActor(context);
    const workSession = await this.findWorkSessionForSale(workSessionId, actor);
    const items = this.prepareItemsFromWorkSession(workSession);

    return this.createSaleRecord(
      {
        status: SaleStatus.DRAFT,
        sourceType: SaleSourceType.WORK_SESSION,
        sourceId: workSession.id,
        quoteId: null,
        workSessionId: workSession.id,
        notes: null,
        discountCents: 0,
      },
      {
        tutorId: workSession.tutorId,
        petId: workSession.petId,
        customerNameSnapshot: workSession.tutorNameSnapshot,
        customerPhoneSnapshot: workSession.tutorPhoneSnapshot,
        customerEmailSnapshot: workSession.tutorEmailSnapshot,
        subjectNameSnapshot: workSession.petNameSnapshot,
        professionalNameSnapshot: workSession.professionalNameSnapshot,
      },
      items,
      await this.resolveCurrencyCode(),
      actor,
      context,
    );
  }

  async updateDiscount(
    id: string,
    input: UpdateSaleDiscountDto,
    context?: SaleOperationContext,
  ) {
    const actor = this.requireActor(context);
    let previousDiscountCents = 0;

    const sale = await this.prisma.$transaction(async (transaction) => {
      await this.lockSale(id, transaction);
      const currentSale = await transaction.sale.findUnique({
        where: { id },
        select: saleDetailSelect,
      });

      if (!currentSale) {
        throw new NotFoundException({
          code: 'SALE_NOT_FOUND',
          message: 'Sale not found.',
        });
      }

      this.ensureSaleAccessible(currentSale, actor);
      this.assertDiscountChangeAllowed(
        actor,
        input.discountCents,
        currentSale.discountCents,
      );

      if (
        currentSale.status !== SaleStatus.DRAFT &&
        currentSale.status !== SaleStatus.PENDING
      ) {
        throw new ConflictException({
          code: 'SALE_NOT_EDITABLE',
          message: 'Only DRAFT or PENDING sales can change their discount.',
          details: { saleId: currentSale.id, status: currentSale.status },
        });
      }

      const totals = this.calculateTotals(
        currentSale.subtotalCents,
        input.discountCents,
      );
      const paidCents = currentSale.payments
        .filter((payment) => payment.voidedAt === null)
        .reduce((sum, payment) => sum + payment.amountCents, 0);

      if (totals.totalCents < paidCents) {
        throw new ConflictException({
          code: 'SALE_DISCOUNT_BELOW_PAID',
          message: 'Discount would leave the sale total below its active payments.',
          details: { totalCents: totals.totalCents, paidCents },
        });
      }

      previousDiscountCents = currentSale.discountCents;
      await transaction.sale.update({
        where: { id: currentSale.id },
        data: {
          discountCents: totals.discountCents,
          totalCents: totals.totalCents,
        },
        select: { id: true },
      });

      return transaction.sale.findUniqueOrThrow({
        where: { id: currentSale.id },
        select: saleDetailSelect,
      });
    });

    await this.recordSaleMutation(
      'sale.discount_updated',
      'Sale discount updated.',
      'Se actualizo el descuento de la venta.',
      sale,
      actor,
      context,
      undefined,
      previousDiscountCents,
    );

    return this.toDetailResponse(sale);
  }

  async confirm(id: string, context?: SaleOperationContext) {
    const actor = this.requireActor(context);
    const movements: InventoryMovementAudit[] = [];

    const sale = await this.prisma.$transaction(
      async (transaction) => {
        await this.lockSale(id, transaction);
        const currentSale = await transaction.sale.findUnique({
          where: { id },
          select: saleDetailSelect,
        });

        if (!currentSale) {
          throw new NotFoundException({
            code: 'SALE_NOT_FOUND',
            message: 'Sale not found.',
          });
        }

        this.ensureSaleAccessible(currentSale, actor);

        if (currentSale.status === SaleStatus.CONFIRMED) {
          throw new ConflictException({
            code: 'SALE_ALREADY_CONFIRMED',
            message: 'Sale is already confirmed.',
          });
        }

        if (
          currentSale.status === SaleStatus.CANCELLED ||
          currentSale.status === SaleStatus.VOIDED
        ) {
          throw new ConflictException({
            code: 'SALE_NOT_EDITABLE',
            message: 'Cancelled or voided sales cannot be confirmed.',
          });
        }

        for (const item of currentSale.items) {
          if (item.stockHandling !== SaleItemStockHandling.SALE_MOVES_STOCK) {
            continue;
          }

          if (!item.productId) {
            continue;
          }

          const product = await this.lockProduct(item.productId, transaction);
          if (!product.controlsStock) {
            await transaction.saleItem.update({
              where: { id: item.id },
              data: { stockHandling: SaleItemStockHandling.NO_STOCK_CONTROL },
              select: { id: true },
            });
            continue;
          }

          const stockBefore = product.currentStock;
          const quantityDelta = item.quantity.negated();
          const stockAfter = stockBefore.plus(quantityDelta);

          if (stockAfter.isNegative()) {
            throw new ConflictException({
              code: 'STOCK_NOT_ENOUGH',
              message:
                'Stock is not enough to confirm this sale. Review quantities or adjust inventory.',
              details: {
                saleId: currentSale.id,
                saleItemId: item.id,
                productId: product.id,
              },
            });
          }

          await transaction.product.update({
            where: { id: product.id },
            data: { currentStock: stockAfter },
            select: { id: true },
          });

          const movement = await transaction.inventoryMovement.create({
            data: {
              productId: product.id,
              type: InventoryMovementType.SALE_OUT,
              quantityDelta,
              stockBefore,
              stockAfter,
              reason: InventoryMovementReason.OTHER,
              sourceType: InventoryMovementSourceType.SALE_ITEM,
              sourceId: item.id,
              createdById: actor.id,
            },
            select: {
              id: true,
              productId: true,
              type: true,
              quantityDelta: true,
              stockBefore: true,
              stockAfter: true,
              reason: true,
              sourceType: true,
              sourceId: true,
            },
          });
          movements.push(movement);

          await transaction.saleItem.update({
            where: { id: item.id },
            data: { inventoryMovementId: movement.id },
            select: { id: true },
          });
        }

        await transaction.sale.update({
          where: { id: currentSale.id },
          data: {
            status: SaleStatus.CONFIRMED,
            confirmedAt: new Date(),
            confirmedById: actor.id,
          },
          select: { id: true },
        });

        return transaction.sale.findUniqueOrThrow({
          where: { id: currentSale.id },
          select: saleDetailSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordSaleMutation(
      'sale.confirmed',
      'Sale confirmed.',
      'Se confirmo la venta.',
      sale,
      actor,
      context,
      SaleStatus.DRAFT,
    );
    await this.recordInventoryMovements(
      'inventory.sale_out',
      'Inventory sale-out created.',
      'Se desconto stock por venta.',
      sale,
      movements,
      actor,
      context,
    );

    return this.toDetailResponse(sale);
  }

  async cancel(
    id: string,
    input: SaleReasonDto,
    context?: SaleOperationContext,
  ) {
    const actor = this.requireActor(context);
    const sale = await this.findAccessibleSale(id, actor);

    if (
      sale.status !== SaleStatus.DRAFT &&
      sale.status !== SaleStatus.PENDING
    ) {
      throw new ConflictException({
        code: 'SALE_NOT_EDITABLE',
        message: 'Only DRAFT or PENDING sales can be cancelled.',
        details: {
          saleId: sale.id,
          status: sale.status,
        },
      });
    }

    const cancelled = await this.prisma.sale.update({
      where: { id: sale.id },
      data: {
        status: SaleStatus.CANCELLED,
        cancelledAt: new Date(),
        cancelledById: actor.id,
        cancellationReason: input.reason,
      },
      select: saleDetailSelect,
    });

    await this.recordSaleMutation(
      'sale.cancelled',
      'Sale cancelled.',
      'Se cancelo la venta.',
      cancelled,
      actor,
      context,
      sale.status,
    );

    return this.toDetailResponse(cancelled);
  }

  async void(id: string, input: SaleReasonDto, context?: SaleOperationContext) {
    const actor = this.requireActor(context);
    const movements: InventoryMovementAudit[] = [];

    const sale = await this.prisma.$transaction(
      async (transaction) => {
        await this.lockSale(id, transaction);
        const currentSale = await transaction.sale.findUnique({
          where: { id },
          select: saleDetailSelect,
        });

        if (!currentSale) {
          throw new NotFoundException({
            code: 'SALE_NOT_FOUND',
            message: 'Sale not found.',
          });
        }

        if (currentSale.status !== SaleStatus.CONFIRMED) {
          throw new ConflictException({
            code: 'SALE_NOT_EDITABLE',
            message: 'Only CONFIRMED sales can be voided.',
            details: {
              saleId: currentSale.id,
              status: currentSale.status,
            },
          });
        }

        for (const item of currentSale.items) {
          if (!item.inventoryMovementId || !item.productId) {
            continue;
          }

          const product = await this.lockProduct(item.productId, transaction);
          const stockBefore = product.currentStock;
          const quantityDelta = item.quantity;
          const stockAfter = stockBefore.plus(quantityDelta);

          await transaction.product.update({
            where: { id: product.id },
            data: { currentStock: stockAfter },
            select: { id: true },
          });

          const movement = await transaction.inventoryMovement.create({
            data: {
              productId: product.id,
              type: InventoryMovementType.SALE_VOID,
              quantityDelta,
              stockBefore,
              stockAfter,
              reason: InventoryMovementReason.RETURN,
              sourceType: InventoryMovementSourceType.SALE_ITEM,
              sourceId: item.id,
              createdById: actor.id,
            },
            select: {
              id: true,
              productId: true,
              type: true,
              quantityDelta: true,
              stockBefore: true,
              stockAfter: true,
              reason: true,
              sourceType: true,
              sourceId: true,
            },
          });
          movements.push(movement);
        }

        await transaction.sale.update({
          where: { id: currentSale.id },
          data: {
            status: SaleStatus.VOIDED,
            voidedAt: new Date(),
            voidedById: actor.id,
            voidReason: input.reason,
          },
          select: { id: true },
        });

        return transaction.sale.findUniqueOrThrow({
          where: { id: currentSale.id },
          select: saleDetailSelect,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordSaleMutation(
      'sale.voided',
      'Sale voided.',
      'Se anulo la venta.',
      sale,
      actor,
      context,
      SaleStatus.CONFIRMED,
    );
    await this.recordInventoryMovements(
      'inventory.sale_void',
      'Inventory sale void created.',
      'Se reverso stock por anulacion de venta.',
      sale,
      movements,
      actor,
      context,
    );

    return this.toDetailResponse(sale);
  }

  private async createSaleRecord(
    source: {
      status: SaleStatus;
      sourceType: SaleSourceType;
      sourceId: string | null;
      quoteId: string | null;
      workSessionId: string | null;
      notes: string | null;
      discountCents: number;
    },
    snapshots: SaleSourceSnapshot,
    items: PreparedSaleItem[],
    currencyCode: string,
    actor: AuthenticatedActor,
    context: SaleOperationContext | undefined,
    markQuoteConverted = false,
  ) {
    if (items.length < 1) {
      throw new BadRequestException({
        code: 'SALE_REQUIRES_ITEMS',
        message: 'Sale requires at least one item.',
      });
    }

    const totals = this.calculateTotals(
      this.sumLineTotals(items),
      source.discountCents,
    );
    const sale = await this.prisma.$transaction(async (transaction) => {
      const created = await transaction.sale.create({
        data: {
          number: await this.generateSaleNumber(transaction),
          status: source.status,
          sourceType: source.sourceType,
          sourceId: source.sourceId,
          quoteId: source.quoteId,
          workSessionId: source.workSessionId,
          tutorId: snapshots.tutorId,
          petId: snapshots.petId,
          createdById: actor.id,
          customerNameSnapshot: snapshots.customerNameSnapshot,
          customerPhoneSnapshot: snapshots.customerPhoneSnapshot,
          customerEmailSnapshot: snapshots.customerEmailSnapshot,
          subjectNameSnapshot: snapshots.subjectNameSnapshot,
          professionalNameSnapshot: snapshots.professionalNameSnapshot,
          currencyCode,
          subtotalCents: totals.subtotalCents,
          discountCents: totals.discountCents,
          totalCents: totals.totalCents,
          notes: source.notes,
          items: {
            create: items.map((item) => this.toSaleItemCreateInput(item)),
          },
        },
        select: { id: true },
      });

      if (markQuoteConverted && source.quoteId) {
        await transaction.quote.update({
          where: { id: source.quoteId },
          data: { status: QuoteStatus.CONVERTED },
          select: { id: true },
        });
      }

      return transaction.sale.findUniqueOrThrow({
        where: { id: created.id },
        select: saleDetailSelect,
      });
    });

    await this.recordSaleMutation(
      'sale.created',
      'Sale created.',
      'Se creo la venta.',
      sale,
      actor,
      context,
    );

    return this.toDetailResponse(sale);
  }

  private requireActor(context?: SaleOperationContext): AuthenticatedActor {
    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to use Sales.',
      });
    }

    return {
      id: context.actorUserId,
      role: context.actorRole,
    };
  }

  private async findAccessibleSale(
    id: string,
    actor: AuthenticatedActor,
  ): Promise<SaleDetailRecord> {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      select: saleDetailSelect,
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
    sale: SaleDetailRecord,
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
          'STAFF can only manage sales they created or sales linked to assigned WorkSessions.',
      });
    }
  }

  private async findQuoteForSale(
    quoteId: string,
    actor: AuthenticatedActor,
  ): Promise<QuoteForSale> {
    const quote = await this.prisma.quote.findUnique({
      where: { id: quoteId },
      select: quoteForSaleSelect,
    });

    if (!quote) {
      throw new NotFoundException({
        code: 'QUOTE_NOT_FOUND',
        message: 'Quote not found.',
      });
    }

    if (
      actor.role === UserRole.STAFF &&
      quote.createdById !== actor.id &&
      quote.workSession?.professionalId !== actor.id
    ) {
      throw new ForbiddenException({
        code: 'SALE_MANAGEMENT_DENIED',
        message:
          'STAFF can only convert quotes they created or assigned WorkSession quotes.',
      });
    }

    if (quote.status !== QuoteStatus.ACCEPTED) {
      throw new ConflictException({
        code: 'QUOTE_NOT_ACCEPTED',
        message: 'Only ACCEPTED quotes can be converted to a sale.',
      });
    }

    if (quote.sale) {
      throw new ConflictException({
        code: 'SALE_SOURCE_ALREADY_USED',
        message: 'This quote already has a sale.',
      });
    }

    return quote;
  }

  private async findWorkSessionForSale(
    workSessionId: string,
    actor: AuthenticatedActor,
  ): Promise<WorkSessionForSale> {
    const workSession = await this.prisma.workSession.findUnique({
      where: { id: workSessionId },
      select: workSessionForSaleSelect,
    });

    if (!workSession) {
      throw new NotFoundException({
        code: 'WORK_SESSION_NOT_FOUND',
        message: 'WorkSession not found.',
      });
    }

    if (
      actor.role === UserRole.STAFF &&
      workSession.professionalId !== actor.id
    ) {
      throw new ForbiddenException({
        code: 'SALE_MANAGEMENT_DENIED',
        message: 'STAFF can only create sales from assigned WorkSessions.',
      });
    }

    if (workSession.status !== WorkSessionStatus.COMPLETED) {
      throw new ConflictException({
        code: 'WORK_SESSION_NOT_COMPLETED',
        message: 'Only COMPLETED WorkSessions can be converted to a sale.',
      });
    }

    if (workSession.sale) {
      throw new ConflictException({
        code: 'SALE_SOURCE_ALREADY_USED',
        message: 'This WorkSession already has a sale.',
      });
    }

    return workSession;
  }

  private async resolveDirectSource(
    input: CreateSaleDto,
    actor: AuthenticatedActor,
  ): Promise<SaleSourceSnapshot> {
    const [pet, tutor, user] = await Promise.all([
      input.petId
        ? this.prisma.pet.findUnique({
            where: { id: input.petId },
            select: {
              id: true,
              name: true,
              tutorId: true,
              tutor: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  phone: true,
                  email: true,
                },
              },
            },
          })
        : null,
      input.tutorId
        ? this.prisma.tutor.findUnique({
            where: { id: input.tutorId },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
            },
          })
        : null,
      this.prisma.user.findUnique({
        where: { id: actor.id },
        select: { name: true },
      }),
    ]);

    if (input.petId && !pet) {
      throw new NotFoundException({
        code: 'PET_NOT_FOUND',
        message: 'Pet not found for this Sale.',
      });
    }

    if (input.tutorId && !tutor) {
      throw new NotFoundException({
        code: 'TUTOR_NOT_FOUND',
        message: 'Tutor not found for this Sale.',
      });
    }

    if (pet && tutor && pet.tutorId !== tutor.id) {
      throw new ConflictException({
        code: 'SALE_PET_TUTOR_MISMATCH',
        message: 'Sale pet must belong to the selected tutor.',
      });
    }

    const sourceTutor = pet?.tutor ?? tutor;
    return {
      tutorId: sourceTutor?.id ?? null,
      petId: pet?.id ?? null,
      customerNameSnapshot:
        this.formatTutorName(sourceTutor) ?? input.customerName ?? null,
      customerPhoneSnapshot: sourceTutor?.phone ?? input.customerPhone ?? null,
      customerEmailSnapshot: sourceTutor?.email ?? null,
      subjectNameSnapshot: pet?.name ?? input.subjectName ?? null,
      professionalNameSnapshot: user?.name ?? null,
    };
  }

  private async prepareDirectItems(
    items: CreateSaleItemDto[],
  ): Promise<PreparedSaleItem[]> {
    const prepared: PreparedSaleItem[] = [];

    for (const [index, item] of items.entries()) {
      if (item.itemType === SaleItemType.SERVICE) {
        prepared.push(await this.prepareServiceItem(item, index));
        continue;
      }

      if (item.itemType === SaleItemType.PRODUCT) {
        prepared.push(await this.prepareProductItem(item, index));
        continue;
      }

      prepared.push(this.prepareManualItem(item, index));
    }

    return prepared;
  }

  private async prepareServiceItem(
    item: CreateSaleItemDto,
    index: number,
  ): Promise<PreparedSaleItem> {
    if (!item.serviceId) {
      throw new BadRequestException({
        code: 'SALE_SERVICE_ITEM_REQUIRES_SERVICE',
        message: 'SERVICE sale items require serviceId.',
      });
    }

    const service = await this.prisma.service.findUnique({
      where: { id: item.serviceId },
      select: serviceSnapshotSelect,
    });

    if (!service) {
      throw new NotFoundException({
        code: 'SERVICE_NOT_FOUND',
        message: 'Service not found for this Sale.',
      });
    }

    if (!service.active) {
      throw new ConflictException({
        code: 'SALE_SERVICE_INACTIVE',
        message: 'Only active Services can be sold directly.',
      });
    }

    return this.buildPreparedItem({
      itemType: SaleItemType.SERVICE,
      sourceType: SaleItemSourceType.DIRECT,
      sourceId: null,
      serviceId: service.id,
      productId: null,
      quoteItemId: null,
      stockHandling: SaleItemStockHandling.NOT_STOCK_ITEM,
      description: service.description
        ? `${service.name} - ${service.description}`.slice(0, 500)
        : service.name,
      productNameSnapshot: null,
      productInternalCodeSnapshot: null,
      productBarcodeSnapshot: null,
      productUnitOfMeasureSnapshot: null,
      quantity: item.quantity,
      unitPriceCents: service.priceCents ?? 0,
      sortOrder: item.sortOrder ?? index,
    });
  }

  private async prepareProductItem(
    item: CreateSaleItemDto,
    index: number,
  ): Promise<PreparedSaleItem> {
    if (!item.productId) {
      throw new BadRequestException({
        code: 'SALE_PRODUCT_ITEM_REQUIRES_PRODUCT',
        message: 'PRODUCT sale items require productId.',
      });
    }

    const product = await this.prisma.product.findUnique({
      where: { id: item.productId },
      select: productSaleSnapshotSelect,
    });

    if (!product) {
      throw new NotFoundException({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product not found for this Sale.',
      });
    }

    if (!product.active) {
      throw new ConflictException({
        code: 'SALE_PRODUCT_INACTIVE',
        message: 'Only active Products can be sold directly.',
      });
    }

    return this.buildPreparedItem({
      itemType: SaleItemType.PRODUCT,
      sourceType: SaleItemSourceType.DIRECT,
      sourceId: null,
      serviceId: null,
      productId: product.id,
      quoteItemId: null,
      stockHandling: product.controlsStock
        ? SaleItemStockHandling.SALE_MOVES_STOCK
        : SaleItemStockHandling.NO_STOCK_CONTROL,
      description: product.name,
      productNameSnapshot: product.name,
      productInternalCodeSnapshot: product.internalCode,
      productBarcodeSnapshot: product.barcode,
      productUnitOfMeasureSnapshot: product.unitOfMeasure,
      quantity: item.quantity,
      unitPriceCents: product.salePriceCents,
      sortOrder: item.sortOrder ?? index,
    });
  }

  private prepareManualItem(
    item: CreateSaleItemDto,
    index: number,
  ): PreparedSaleItem {
    if (!item.description) {
      throw new BadRequestException({
        code: 'SALE_MANUAL_ITEM_REQUIRES_DESCRIPTION',
        message: 'MANUAL sale items require description.',
      });
    }

    if (item.unitPriceCents === undefined) {
      throw new BadRequestException({
        code: 'SALE_MANUAL_ITEM_REQUIRES_PRICE',
        message: 'MANUAL sale items require unitPriceCents.',
      });
    }

    return this.buildPreparedItem({
      itemType: SaleItemType.MANUAL,
      sourceType: SaleItemSourceType.DIRECT,
      sourceId: null,
      serviceId: null,
      productId: null,
      quoteItemId: null,
      stockHandling: SaleItemStockHandling.NOT_STOCK_ITEM,
      description: item.description,
      productNameSnapshot: null,
      productInternalCodeSnapshot: null,
      productBarcodeSnapshot: null,
      productUnitOfMeasureSnapshot: null,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      sortOrder: item.sortOrder ?? index,
    });
  }

  private prepareItemsFromQuote(quote: QuoteForSale): PreparedSaleItem[] {
    return quote.items.map((item, index) => {
      const itemType = item.itemType as unknown as SaleItemType;
      return this.buildPreparedItem({
        itemType,
        sourceType: SaleItemSourceType.QUOTE_ITEM,
        sourceId: item.id,
        serviceId: item.serviceId,
        productId: item.productId,
        quoteItemId: item.id,
        stockHandling: this.stockHandlingFromQuoteItem(item),
        description: item.description,
        productNameSnapshot: item.productNameSnapshot,
        productInternalCodeSnapshot: item.productInternalCodeSnapshot,
        productBarcodeSnapshot: item.productBarcodeSnapshot,
        productUnitOfMeasureSnapshot: item.productUnitOfMeasureSnapshot,
        quantity: item.quantity.toNumber(),
        unitPriceCents: item.unitPriceCents,
        sortOrder: item.sortOrder ?? index,
      });
    });
  }

  private stockHandlingFromQuoteItem(
    item: QuoteForSale['items'][number],
  ): SaleItemStockHandling {
    if (item.itemType !== QuoteItemType.PRODUCT) {
      return SaleItemStockHandling.NOT_STOCK_ITEM;
    }

    return item.product?.controlsStock
      ? SaleItemStockHandling.SALE_MOVES_STOCK
      : SaleItemStockHandling.NO_STOCK_CONTROL;
  }

  private prepareItemsFromWorkSession(
    workSession: WorkSessionForSale,
  ): PreparedSaleItem[] {
    const serviceItems = workSession.services.map((item, index) =>
      this.buildPreparedItem({
        itemType: SaleItemType.SERVICE,
        sourceType: SaleItemSourceType.WORK_SESSION_SERVICE,
        sourceId: item.id,
        serviceId: item.serviceId,
        productId: null,
        quoteItemId: null,
        stockHandling: SaleItemStockHandling.NOT_STOCK_ITEM,
        description: item.serviceDescriptionSnapshot
          ? `${item.serviceNameSnapshot} - ${item.serviceDescriptionSnapshot}`.slice(
              0,
              500,
            )
          : item.serviceNameSnapshot,
        productNameSnapshot: null,
        productInternalCodeSnapshot: null,
        productBarcodeSnapshot: null,
        productUnitOfMeasureSnapshot: null,
        quantity: item.quantity.toNumber(),
        unitPriceCents: item.unitPriceCentsSnapshot ?? 0,
        sortOrder: index,
      }),
    );

    const productItems = workSession.products.map((item, index) =>
      this.buildPreparedItem({
        itemType: SaleItemType.PRODUCT,
        sourceType: SaleItemSourceType.WORK_SESSION_PRODUCT,
        sourceId: item.id,
        serviceId: null,
        productId: item.productId,
        quoteItemId: null,
        stockHandling: SaleItemStockHandling.ALREADY_MOVED,
        description: item.productNameSnapshot,
        productNameSnapshot: item.productNameSnapshot,
        productInternalCodeSnapshot: item.productInternalCodeSnapshot,
        productBarcodeSnapshot: item.productBarcodeSnapshot,
        productUnitOfMeasureSnapshot: item.productUnitOfMeasureSnapshot,
        quantity: item.quantity.toNumber(),
        unitPriceCents: item.unitPriceCentsSnapshot ?? 0,
        sortOrder: serviceItems.length + index,
      }),
    );

    return [...serviceItems, ...productItems];
  }

  private buildPreparedItem(input: {
    itemType: SaleItemType;
    sourceType: SaleItemSourceType;
    sourceId: string | null;
    serviceId: string | null;
    productId: string | null;
    quoteItemId: string | null;
    stockHandling: SaleItemStockHandling;
    description: string;
    productNameSnapshot: string | null;
    productInternalCodeSnapshot: string | null;
    productBarcodeSnapshot: string | null;
    productUnitOfMeasureSnapshot: ProductSaleSnapshot['unitOfMeasure'] | null;
    quantity: number;
    unitPriceCents: number;
    sortOrder: number;
  }): PreparedSaleItem {
    const quantity = new Prisma.Decimal(input.quantity.toString());
    const lineTotalCents = quantity
      .mul(input.unitPriceCents)
      .toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP)
      .toNumber();

    return {
      ...input,
      quantity,
      lineTotalCents,
    };
  }

  private sumLineTotals(items: PreparedSaleItem[]): number {
    return items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  }

  // D9: fixed discount capped at the subtotal, so the total is never negative
  // (mirrors Sale_total_consistency_check).
  private calculateTotals(subtotalCents: number, discountCents: number) {
    if (discountCents > subtotalCents) {
      throw new BadRequestException({
        code: 'SALE_DISCOUNT_EXCEEDS_SUBTOTAL',
        message: 'Sale discount cannot exceed the subtotal.',
        details: { subtotalCents, discountCents },
      });
    }

    return {
      subtotalCents,
      discountCents,
      totalCents: subtotalCents - discountCents,
    };
  }

  // Only ADMIN applies or changes a discount; STAFF may resend the current value.
  private assertDiscountChangeAllowed(
    actor: AuthenticatedActor,
    requestedDiscountCents: number | undefined,
    currentDiscountCents: number,
  ): void {
    if (
      actor.role !== UserRole.ADMIN &&
      requestedDiscountCents !== undefined &&
      requestedDiscountCents !== currentDiscountCents
    ) {
      throw new ForbiddenException({
        code: 'SALE_DISCOUNT_ADMIN_ONLY',
        message: 'Only ADMIN can apply or change a sale discount.',
      });
    }
  }

  private toSaleItemCreateInput(
    item: PreparedSaleItem,
  ): Prisma.SaleItemCreateWithoutSaleInput {
    return {
      itemType: item.itemType,
      sourceType: item.sourceType,
      sourceId: item.sourceId,
      service: item.serviceId ? { connect: { id: item.serviceId } } : undefined,
      product: item.productId ? { connect: { id: item.productId } } : undefined,
      quoteItem: item.quoteItemId
        ? { connect: { id: item.quoteItemId } }
        : undefined,
      stockHandling: item.stockHandling,
      description: item.description,
      productNameSnapshot: item.productNameSnapshot,
      productInternalCodeSnapshot: item.productInternalCodeSnapshot,
      productBarcodeSnapshot: item.productBarcodeSnapshot,
      productUnitOfMeasureSnapshot: item.productUnitOfMeasureSnapshot,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
      sortOrder: item.sortOrder,
    };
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

  private async lockProduct(
    productId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<LockedSaleProduct> {
    const products = await transaction.$queryRaw<LockedSaleProduct[]>`
      SELECT "id", "controlsStock", "currentStock"
      FROM "Product"
      WHERE "id" = ${productId}
      FOR UPDATE
    `;
    const product = products[0];
    if (!product) {
      throw new NotFoundException({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product not found for this Sale.',
      });
    }

    return product;
  }

  private buildListWhere(
    query: ListSalesQueryDto,
    actor: AuthenticatedActor,
  ): Prisma.SaleWhereInput {
    const where: Prisma.SaleWhereInput = {};

    if (actor.role === UserRole.STAFF) {
      where.OR = [
        { createdById: actor.id },
        { workSession: { professionalId: actor.id } },
      ];
    }

    if (query.status) {
      where.status = query.status;
    }
    if (query.sourceType) {
      where.sourceType = query.sourceType;
    }
    if (query.tutorId) {
      where.tutorId = query.tutorId;
    }
    if (query.petId) {
      where.petId = query.petId;
    }
    if (query.search) {
      const searchWhere = [
        { number: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
        {
          customerNameSnapshot: {
            contains: query.search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
        {
          subjectNameSnapshot: {
            contains: query.search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
      ];
      where.AND = [{ OR: searchWhere }];
    }

    return where;
  }

  private async resolveCurrencyCode(): Promise<string> {
    const settings = await this.prisma.businessSettings.findUnique({
      where: { id: 'default' },
      select: { currencyCode: true },
    });
    return settings?.currencyCode ?? 'CLP';
  }

  private async generateSaleNumber(
    transaction: Prisma.TransactionClient,
  ): Promise<string> {
    // The date in the number is the business date (BusinessSettings.timeZone),
    // so an evening sale in Chile is not numbered with the next UTC day.
    const settings = await transaction.businessSettings.findUnique({
      where: { id: 'default' },
      select: { timeZone: true },
    });
    const datePart = businessDatePart(
      new Date(),
      resolveBusinessTimeZone(settings?.timeZone),
    );

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
      const number = `S-${datePart}-${suffix}`;
      const existing = await transaction.sale.findUnique({
        where: { number },
        select: { id: true },
      });

      if (!existing) {
        return number;
      }
    }

    throw new ConflictException({
      code: 'SALE_NUMBER_GENERATION_FAILED',
      message: 'Could not generate a unique sale number.',
    });
  }

  private async recordSaleMutation(
    action:
      | 'sale.created'
      | 'sale.confirmed'
      | 'sale.cancelled'
      | 'sale.voided'
      | 'sale.discount_updated',
    message: string,
    title: string,
    sale: SaleDetailRecord,
    actor: AuthenticatedActor,
    context?: SaleOperationContext,
    previousStatus?: SaleStatus,
    previousDiscountCents?: number,
  ): Promise<void> {
    const metadata = {
      ...this.buildSafeMetadata(sale, previousStatus),
      ...(previousDiscountCents !== undefined
        ? { previousDiscountCents, newDiscountCents: sale.discountCents }
        : {}),
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'Sale',
      entityId: sale.id,
      layer: 'service',
      module: 'sales',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.SALE,
      entityId: sale.id,
      actorUserId: actor.id,
      action,
      title,
      metadata,
    });
  }

  private async recordInventoryMovements(
    action: 'inventory.sale_out' | 'inventory.sale_void',
    message: string,
    title: string,
    sale: SaleDetailRecord,
    movements: InventoryMovementAudit[],
    actor: AuthenticatedActor,
    context?: SaleOperationContext,
  ): Promise<void> {
    for (const movement of movements) {
      const metadata = {
        saleId: sale.id,
        saleNumber: sale.number,
        movementId: movement.id,
        productId: movement.productId,
        type: movement.type,
        reason: movement.reason,
        quantityDelta: movement.quantityDelta.toFixed(3),
        stockBefore: movement.stockBefore.toFixed(3),
        stockAfter: movement.stockAfter.toFixed(3),
        sourceType: movement.sourceType,
        sourceId: movement.sourceId,
      };

      await this.systemEvents.recordAudit({
        action,
        message,
        actorUserId: actor.id,
        entityType: 'Product',
        entityId: movement.productId,
        layer: 'service',
        module: 'inventory',
        context,
        metadata,
      });

      await this.activityLogs.record({
        entityType: ActivityLogEntityType.PRODUCT,
        entityId: movement.productId,
        actorUserId: actor.id,
        action,
        title,
        metadata,
      });
    }
  }

  private buildSafeMetadata(
    sale: SaleDetailRecord,
    previousStatus?: SaleStatus,
  ) {
    return {
      saleId: sale.id,
      saleNumber: sale.number,
      previousStatus,
      newStatus: sale.status,
      sourceType: sale.sourceType,
      sourceId: sale.sourceId,
      itemCount: sale._count.items,
      productItemCount: sale.items.filter(
        (item) => item.itemType === SaleItemType.PRODUCT,
      ).length,
      serviceItemCount: sale.items.filter(
        (item) => item.itemType === SaleItemType.SERVICE,
      ).length,
      manualItemCount: sale.items.filter(
        (item) => item.itemType === SaleItemType.MANUAL,
      ).length,
      subtotalCents: sale.subtotalCents,
      discountCents: sale.discountCents,
      totalCents: sale.totalCents,
      hasTutor: Boolean(sale.tutorId),
      hasPet: Boolean(sale.petId),
      hasQuote: Boolean(sale.quoteId),
      hasWorkSession: Boolean(sale.workSessionId),
      hasReason: Boolean(sale.cancellationReason || sale.voidReason),
    };
  }

  private toSummaryResponse(sale: SaleSummaryRecord) {
    const { _count, cancellationReason, voidReason, payments, ...fields } =
      sale;
    const paymentSummary = this.buildPaymentSummary(payments, sale.totalCents);
    return {
      ...fields,
      itemCount: _count.items,
      hasCancellationReason: Boolean(cancellationReason),
      hasVoidReason: Boolean(voidReason),
      ...paymentSummary,
    };
  }

  private toDetailResponse(sale: SaleDetailRecord) {
    const {
      _count,
      items,
      payments,
      workSession: _workSession,
      ...fields
    } = sale;
    const paymentSummary = this.buildPaymentSummary(payments, sale.totalCents);
    return {
      ...fields,
      itemCount: _count.items,
      hasCancellationReason: Boolean(sale.cancellationReason),
      hasVoidReason: Boolean(sale.voidReason),
      ...paymentSummary,
      items: items.map((item) => ({
        ...item,
        quantity: item.quantity.toFixed(3),
      })),
    };
  }

  private formatTutorName(
    tutor: { firstName: string; lastName: string } | null,
  ): string | null {
    return tutor ? `${tutor.firstName} ${tutor.lastName}`.trim() : null;
  }

  private buildPaymentSummary(
    payments: Array<{ amountCents: number; voidedAt: Date | null }>,
    totalCents: number,
  ) {
    const activePayments = payments.filter((payment) => !payment.voidedAt);
    const paidCents = activePayments.reduce(
      (sum, payment) => sum + payment.amountCents,
      0,
    );

    return {
      paidCents,
      balanceCents: totalCents - paidCents,
      paymentCount: activePayments.length,
      hasVoidedPayments: payments.some((payment) => Boolean(payment.voidedAt)),
    };
  }
}
