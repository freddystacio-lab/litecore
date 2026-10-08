import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  InventoryMovementReason,
  InventoryMovementSourceType,
  InventoryMovementType,
  ProductUnitOfMeasure,
} from '@prisma/client';
import { ProductResponseDto } from '../../products/dto/product-response.dto';

export class InventoryMovementResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  productId!: string;

  @ApiProperty({
    enum: InventoryMovementType,
    enumName: 'InventoryMovementType',
    example: InventoryMovementType.STOCK_IN,
  })
  type!: InventoryMovementType;

  @ApiProperty({ example: '5.000' })
  quantityDelta!: string;

  @ApiProperty({ example: '10.000' })
  stockBefore!: string;

  @ApiProperty({ example: '15.000' })
  stockAfter!: string;

  @ApiPropertyOptional({ example: 700000, nullable: true })
  unitCostCents!: number | null;

  @ApiProperty({
    enum: InventoryMovementReason,
    enumName: 'InventoryMovementReason',
    example: InventoryMovementReason.PURCHASE,
  })
  reason!: InventoryMovementReason;

  @ApiPropertyOptional({ example: 'FACT-123', nullable: true })
  documentNumber!: string | null;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  supplierId!: string | null;

  @ApiPropertyOptional({
    enum: InventoryMovementSourceType,
    enumName: 'InventoryMovementSourceType',
    nullable: true,
    example: InventoryMovementSourceType.MANUAL,
  })
  sourceType!: InventoryMovementSourceType | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  sourceId!: string | null;

  @ApiPropertyOptional({ example: 'Compra inicial.', nullable: true })
  notes!: string | null;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  createdById!: string;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  occurredAt!: Date;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  createdAt!: Date;
}

export class InventoryOperationResponseDto {
  @ApiProperty({ type: ProductResponseDto })
  product!: ProductResponseDto;

  @ApiProperty({ type: InventoryMovementResponseDto })
  movement!: InventoryMovementResponseDto;
}

export class InventorySummaryProductDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Antiparasitario 10 kg' })
  name!: string;

  @ApiPropertyOptional({ example: 'VetBrand', nullable: true })
  brand!: string | null;

  @ApiPropertyOptional({ example: 'SKU-001', nullable: true })
  internalCode!: string | null;

  @ApiPropertyOptional({ example: '7801234567890', nullable: true })
  barcode!: string | null;

  @ApiProperty({ example: '0.000' })
  currentStock!: string;

  @ApiProperty({ example: '2.000' })
  minimumStock!: string;

  @ApiProperty({
    enum: ProductUnitOfMeasure,
    enumName: 'ProductUnitOfMeasure',
    example: ProductUnitOfMeasure.UNIT,
  })
  unitOfMeasure!: ProductUnitOfMeasure;
}

export class InventorySummaryMovementProductDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Antiparasitario 10 kg' })
  name!: string;

  @ApiProperty({
    enum: ProductUnitOfMeasure,
    enumName: 'ProductUnitOfMeasure',
    example: ProductUnitOfMeasure.UNIT,
  })
  unitOfMeasure!: ProductUnitOfMeasure;
}

export class InventorySummaryMovementDto extends InventoryMovementResponseDto {
  @ApiProperty({ type: InventorySummaryMovementProductDto })
  product!: InventorySummaryMovementProductDto;
}

export class InventoryAdjustmentHotspotDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  productId!: string;

  @ApiProperty({ example: 'Antiparasitario 10 kg' })
  productName!: string;

  @ApiProperty({ example: 3 })
  adjustmentCount!: number;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  latestAdjustmentAt!: Date;
}

export class InventorySummaryResponseDto {
  @ApiProperty({ example: '2026-05-22T00:00:00.000Z', type: String })
  recentWindowFrom!: Date;

  @ApiProperty({ example: 2 })
  lowStockCount!: number;

  @ApiProperty({ example: 1 })
  outOfStockCount!: number;

  @ApiProperty({ example: 0 })
  negativeStockCount!: number;

  @ApiProperty({ isArray: true, type: InventorySummaryProductDto })
  lowStockProducts!: InventorySummaryProductDto[];

  @ApiProperty({ isArray: true, type: InventorySummaryProductDto })
  outOfStockProducts!: InventorySummaryProductDto[];

  @ApiProperty({ isArray: true, type: InventorySummaryProductDto })
  negativeStockProducts!: InventorySummaryProductDto[];

  @ApiProperty({ isArray: true, type: InventorySummaryMovementDto })
  recentMovements!: InventorySummaryMovementDto[];

  @ApiProperty({ isArray: true, type: InventoryAdjustmentHotspotDto })
  mostAdjustedProducts!: InventoryAdjustmentHotspotDto[];
}
