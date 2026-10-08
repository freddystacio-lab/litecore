import {
  ConflictException,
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
  UserRole,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  ProductRecord,
  ProductsService,
  productSelect,
} from '../products/products.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { CreateStockInDto } from './dto/create-stock-in.dto';

const inventoryMovementSelect = {
  id: true,
  productId: true,
  type: true,
  quantityDelta: true,
  stockBefore: true,
  stockAfter: true,
  unitCostCents: true,
  reason: true,
  documentNumber: true,
  supplierId: true,
  sourceType: true,
  sourceId: true,
  notes: true,
  createdById: true,
  occurredAt: true,
  createdAt: true,
} satisfies Prisma.InventoryMovementSelect;

type InventoryMovementRecord = Prisma.InventoryMovementGetPayload<{
  select: typeof inventoryMovementSelect;
}>;

const inventorySummaryMovementSelect = {
  ...inventoryMovementSelect,
  product: {
    select: {
      id: true,
      name: true,
      unitOfMeasure: true,
    },
  },
} satisfies Prisma.InventoryMovementSelect;

type InventorySummaryMovementRecord = Prisma.InventoryMovementGetPayload<{
  select: typeof inventorySummaryMovementSelect;
}>;

const inventorySummaryProductSelect = {
  id: true,
  name: true,
  brand: true,
  internalCode: true,
  barcode: true,
  currentStock: true,
  minimumStock: true,
  unitOfMeasure: true,
} satisfies Prisma.ProductSelect;

type InventorySummaryProductRecord = Prisma.ProductGetPayload<{
  select: typeof inventorySummaryProductSelect;
}>;

type LockedInventoryProduct = {
  id: string;
  active: boolean;
  controlsStock: boolean;
  currentStock: Prisma.Decimal;
};

type InventoryActor = {
  id: string;
  role: UserRole;
};

export type InventoryOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
    private readonly productsService: ProductsService,
  ) {}

  async getSummary(context?: InventoryOperationContext) {
    const recentWindowFrom = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const stockProducts = await this.prisma.product.findMany({
      where: {
        active: true,
        controlsStock: true,
      },
      select: inventorySummaryProductSelect,
      orderBy: [{ name: 'asc' }, { createdAt: 'desc' }],
    });

    const lowStockProducts = stockProducts.filter(
      (product) => product.currentStock.lessThanOrEqualTo(product.minimumStock),
    );
    const outOfStockProducts = stockProducts.filter((product) =>
      product.currentStock.equals(0),
    );
    const negativeStockProducts = stockProducts.filter((product) =>
      product.currentStock.isNegative(),
    );

    const recentMovements = await this.prisma.inventoryMovement.findMany({
      where: {
        product: {
          active: true,
          controlsStock: true,
        },
      },
      select: inventorySummaryMovementSelect,
      orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
      take: 8,
    });

    const recentAdjustments = await this.prisma.inventoryMovement.findMany({
      where: {
        type: InventoryMovementType.ADJUSTMENT,
        occurredAt: { gte: recentWindowFrom },
        product: {
          active: true,
          controlsStock: true,
        },
      },
      select: {
        productId: true,
        occurredAt: true,
        product: {
          select: {
            name: true,
          },
        },
      },
      orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
    });

    return {
      recentWindowFrom,
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length,
      negativeStockCount: negativeStockProducts.length,
      lowStockProducts: lowStockProducts
        .map((product) => this.toSummaryProduct(product))
        .slice(0, 8),
      outOfStockProducts: outOfStockProducts
        .map((product) => this.toSummaryProduct(product))
        .slice(0, 8),
      negativeStockProducts: negativeStockProducts
        .map((product) => this.toSummaryProduct(product))
        .slice(0, 8),
      recentMovements: recentMovements.map((movement) =>
        this.toSummaryMovementResponse(movement, context),
      ),
      mostAdjustedProducts: this.toMostAdjustedProducts(recentAdjustments),
    };
  }

  async listProductMovements(
    productId: string,
    context?: InventoryOperationContext,
  ) {
    await this.ensureProductExists(productId);
    const movements = await this.prisma.inventoryMovement.findMany({
      where: { productId },
      select: inventoryMovementSelect,
      orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });
    return movements.map((movement) => this.toMovementResponse(movement, context));
  }

  async createStockIn(
    input: CreateStockInDto,
    context?: InventoryOperationContext,
  ) {
    const actor = this.requireActor(context);
    await this.ensureActiveSupplier(input.supplierId);

    const result = await this.prisma.$transaction(
      async (transaction) => {
        const lockedProduct = await this.lockProduct(input.productId, transaction);
        await this.ensureMovementAllowed(lockedProduct, actor, context);

        const stockBefore = lockedProduct.currentStock;
        const quantityDelta = new Prisma.Decimal(input.quantity.toString());
        const stockAfter = stockBefore.plus(quantityDelta);

        await transaction.product.update({
          where: { id: lockedProduct.id },
          data: { currentStock: stockAfter },
          select: { id: true },
        });

        const movement = await transaction.inventoryMovement.create({
          data: {
            productId: lockedProduct.id,
            type: InventoryMovementType.STOCK_IN,
            quantityDelta,
            stockBefore,
            stockAfter,
            unitCostCents: input.unitCostCents ?? null,
            reason: input.reason,
            supplierId: input.supplierId ?? null,
            documentNumber: input.documentNumber ?? null,
            sourceType: input.sourceType ?? InventoryMovementSourceType.MANUAL,
            sourceId: input.sourceId ?? null,
            notes: input.notes ?? null,
            occurredAt: input.occurredAt ?? new Date(),
            createdById: actor.id,
          },
          select: inventoryMovementSelect,
        });
        const product = await transaction.product.findUniqueOrThrow({
          where: { id: lockedProduct.id },
          select: productSelect,
        });

        return { movement, product };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordMovement(
      'inventory.stock_in_created',
      'Inventory stock-in created.',
      'Se ingreso stock del producto.',
      result.product,
      result.movement,
      actor,
      context,
    );

    return {
      product: this.productsService.toProductResponse(result.product, context),
      movement: this.toMovementResponse(result.movement, context),
    };
  }

  async adjustStock(
    input: AdjustStockDto,
    context?: InventoryOperationContext,
  ) {
    const actor = this.requireActor(context);
    await this.ensureActiveSupplier(input.supplierId);

    const result = await this.prisma.$transaction(
      async (transaction) => {
        const lockedProduct = await this.lockProduct(input.productId, transaction);
        await this.ensureMovementAllowed(lockedProduct, actor, context);

        const stockBefore = lockedProduct.currentStock;
        const stockAfter = new Prisma.Decimal(input.physicalStock.toString());
        const quantityDelta = stockAfter.minus(stockBefore);

        if (quantityDelta.isZero()) {
          await this.recordMovementBlocked(
            lockedProduct.id,
            'INVENTORY_ADJUSTMENT_NO_CHANGE',
            actor,
            context,
          );
          throw new ConflictException({
            code: 'INVENTORY_ADJUSTMENT_NO_CHANGE',
            message: 'Adjustment physical stock is equal to current stock.',
          });
        }

        if (stockAfter.isNegative()) {
          await this.recordMovementBlocked(
            lockedProduct.id,
            'INVENTORY_NEGATIVE_STOCK_NOT_ALLOWED',
            actor,
            context,
          );
          throw new ConflictException({
            code: 'INVENTORY_NEGATIVE_STOCK_NOT_ALLOWED',
            message: 'Negative stock is not allowed.',
          });
        }

        await transaction.product.update({
          where: { id: lockedProduct.id },
          data: { currentStock: stockAfter },
          select: { id: true },
        });

        const movement = await transaction.inventoryMovement.create({
          data: {
            productId: lockedProduct.id,
            type: InventoryMovementType.ADJUSTMENT,
            quantityDelta,
            stockBefore,
            stockAfter,
            unitCostCents: input.unitCostCents ?? null,
            reason: input.reason,
            supplierId: input.supplierId ?? null,
            documentNumber: input.documentNumber ?? null,
            sourceType: input.sourceType ?? InventoryMovementSourceType.ADJUSTMENT,
            sourceId: input.sourceId ?? null,
            notes: input.notes ?? null,
            occurredAt: input.occurredAt ?? new Date(),
            createdById: actor.id,
          },
          select: inventoryMovementSelect,
        });
        const product = await transaction.product.findUniqueOrThrow({
          where: { id: lockedProduct.id },
          select: productSelect,
        });

        return { movement, product };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordMovement(
      'inventory.adjustment_created',
      'Inventory adjustment created.',
      'Se ajusto el stock del producto.',
      result.product,
      result.movement,
      actor,
      context,
    );

    return {
      product: this.productsService.toProductResponse(result.product, context),
      movement: this.toMovementResponse(result.movement, context),
    };
  }

  private requireActor(context?: InventoryOperationContext): InventoryActor {
    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to use inventory.',
      });
    }
    return {
      id: context.actorUserId,
      role: context.actorRole,
    };
  }

  private async ensureProductExists(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product not found.',
      });
    }
  }

  private async ensureActiveSupplier(supplierId?: string) {
    if (!supplierId) {
      return;
    }
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: supplierId, active: true },
      select: { id: true },
    });
    if (!supplier) {
      throw new NotFoundException({
        code: 'SUPPLIER_NOT_FOUND',
        message: 'Active supplier not found.',
      });
    }
  }

  private async lockProduct(
    productId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<LockedInventoryProduct> {
    const products = await transaction.$queryRaw<LockedInventoryProduct[]>`
      SELECT "id", "active", "controlsStock", "currentStock"
      FROM "Product"
      WHERE "id" = ${productId}
      FOR UPDATE
    `;
    const product = products[0];
    if (!product) {
      throw new NotFoundException({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product not found.',
      });
    }
    return product;
  }

  private async ensureMovementAllowed(
    product: LockedInventoryProduct,
    actor: InventoryActor,
    context?: InventoryOperationContext,
  ) {
    if (!product.active) {
      await this.recordMovementBlocked(
        product.id,
        'INVENTORY_PRODUCT_INACTIVE',
        actor,
        context,
      );
      throw new ConflictException({
        code: 'INVENTORY_PRODUCT_INACTIVE',
        message: 'Inventory movements require an active product.',
      });
    }

    if (!product.controlsStock) {
      await this.recordMovementBlocked(
        product.id,
        'INVENTORY_PRODUCT_DOES_NOT_CONTROL_STOCK',
        actor,
        context,
      );
      throw new ConflictException({
        code: 'INVENTORY_PRODUCT_DOES_NOT_CONTROL_STOCK',
        message: 'This product does not control stock.',
      });
    }
  }

  private async recordMovement(
    action: 'inventory.stock_in_created' | 'inventory.adjustment_created',
    message: string,
    title: string,
    product: ProductRecord,
    movement: InventoryMovementRecord,
    actor: InventoryActor,
    context?: InventoryOperationContext,
  ) {
    const metadata = {
      productId: product.id,
      movementId: movement.id,
      type: movement.type,
      reason: movement.reason,
      quantityDelta: movement.quantityDelta.toFixed(3),
      stockBefore: movement.stockBefore.toFixed(3),
      stockAfter: movement.stockAfter.toFixed(3),
      hasSupplier: Boolean(movement.supplierId),
      hasDocumentNumber: Boolean(movement.documentNumber),
      hasNotes: Boolean(movement.notes),
      sourceType: movement.sourceType,
      sourceId: movement.sourceId,
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'Product',
      entityId: product.id,
      layer: 'service',
      module: 'inventory',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.PRODUCT,
      entityId: product.id,
      actorUserId: actor.id,
      action,
      title,
      metadata,
    });
  }

  private async recordMovementBlocked(
    productId: string,
    code: string,
    actor: InventoryActor,
    context?: InventoryOperationContext,
  ) {
    await this.systemEvents.recordAudit({
      action: 'inventory.movement_blocked',
      message: 'Inventory movement blocked.',
      actorUserId: actor.id,
      entityType: 'Product',
      entityId: productId,
      layer: 'service',
      module: 'inventory',
      context,
      metadata: {
        productId,
        code,
      },
    });
  }

  private toMovementResponse(
    movement: InventoryMovementRecord,
    context?: InventoryOperationContext,
  ) {
    return {
      ...movement,
      quantityDelta: movement.quantityDelta.toFixed(3),
      stockBefore: movement.stockBefore.toFixed(3),
      stockAfter: movement.stockAfter.toFixed(3),
      unitCostCents:
        context?.actorRole === UserRole.STAFF ? null : movement.unitCostCents,
    };
  }

  private toSummaryProduct(product: InventorySummaryProductRecord) {
    return {
      ...product,
      currentStock: product.currentStock.toFixed(3),
      minimumStock: product.minimumStock.toFixed(3),
    };
  }

  private toSummaryMovementResponse(
    movement: InventorySummaryMovementRecord,
    context?: InventoryOperationContext,
  ) {
    return {
      ...this.toMovementResponse(movement, context),
      product: movement.product,
    };
  }

  private toMostAdjustedProducts(
    adjustments: Array<{
      occurredAt: Date;
      product: { name: string };
      productId: string;
    }>,
  ) {
    const byProduct = new Map<
      string,
      { adjustmentCount: number; latestAdjustmentAt: Date; productName: string }
    >();

    for (const adjustment of adjustments) {
      const current = byProduct.get(adjustment.productId);
      if (!current) {
        byProduct.set(adjustment.productId, {
          adjustmentCount: 1,
          latestAdjustmentAt: adjustment.occurredAt,
          productName: adjustment.product.name,
        });
        continue;
      }

      current.adjustmentCount += 1;
      if (adjustment.occurredAt > current.latestAdjustmentAt) {
        current.latestAdjustmentAt = adjustment.occurredAt;
      }
    }

    return [...byProduct.entries()]
      .map(([productId, value]) => ({ productId, ...value }))
      .sort((left, right) => {
        if (right.adjustmentCount !== left.adjustmentCount) {
          return right.adjustmentCount - left.adjustmentCount;
        }
        return (
          right.latestAdjustmentAt.getTime() - left.latestAdjustmentAt.getTime()
        );
      })
      .slice(0, 5);
  }
}
