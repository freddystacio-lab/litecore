import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ProductUnitOfMeasure,
  SaleItemSourceType,
  SaleItemStockHandling,
  SaleItemType,
  SaleSourceType,
  SaleStatus,
} from '@prisma/client';

export class SaleItemResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ enum: SaleItemType, enumName: 'SaleItemType' })
  itemType!: SaleItemType;

  @ApiProperty({ enum: SaleItemSourceType, enumName: 'SaleItemSourceType' })
  sourceType!: SaleItemSourceType;

  @ApiPropertyOptional({ nullable: true, type: String })
  sourceId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  serviceId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  productId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  quoteItemId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  inventoryMovementId!: string | null;

  @ApiProperty({
    enum: SaleItemStockHandling,
    enumName: 'SaleItemStockHandling',
  })
  stockHandling!: SaleItemStockHandling;

  @ApiProperty({ example: 'Antiparasitario 10 kg' })
  description!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  productNameSnapshot!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  productInternalCodeSnapshot!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  productBarcodeSnapshot!: string | null;

  @ApiPropertyOptional({
    enum: ProductUnitOfMeasure,
    enumName: 'ProductUnitOfMeasure',
    nullable: true,
  })
  productUnitOfMeasureSnapshot!: ProductUnitOfMeasure | null;

  @ApiProperty({
    description: 'Decimal quantity serialized as string.',
    example: '1.000',
  })
  quantity!: string;

  @ApiProperty({ example: 1200000 })
  unitPriceCents!: number;

  @ApiProperty({ example: 1200000 })
  lineTotalCents!: number;

  @ApiProperty({ example: 0 })
  sortOrder!: number;

  @ApiProperty({ format: 'date-time', type: String })
  createdAt!: Date;
}

export class SaleSummaryResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'S-20260622-A1B2C3' })
  number!: string;

  @ApiProperty({ enum: SaleStatus, enumName: 'SaleStatus' })
  status!: SaleStatus;

  @ApiProperty({ enum: SaleSourceType, enumName: 'SaleSourceType' })
  sourceType!: SaleSourceType;

  @ApiPropertyOptional({ nullable: true, type: String })
  sourceId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  quoteId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  workSessionId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  tutorId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  petId!: string | null;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  createdById!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  confirmedById!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  cancelledById!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  voidedById!: string | null;

  @ApiProperty({ format: 'date-time', type: String })
  issuedAt!: Date;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  confirmedAt!: Date | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  cancelledAt!: Date | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  voidedAt!: Date | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  customerNameSnapshot!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  customerPhoneSnapshot!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  customerEmailSnapshot!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  subjectNameSnapshot!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  professionalNameSnapshot!: string | null;

  @ApiProperty({ example: 'CLP' })
  currencyCode!: string;

  @ApiProperty({ example: 1200000 })
  subtotalCents!: number;

  @ApiProperty({ example: 0 })
  discountCents!: number;

  @ApiProperty({ example: 1200000 })
  totalCents!: number;

  @ApiProperty({ example: 3 })
  itemCount!: number;

  @ApiProperty({ example: 500000 })
  paidCents!: number;

  @ApiProperty({ example: 700000 })
  balanceCents!: number;

  @ApiProperty({ example: 1 })
  paymentCount!: number;

  @ApiProperty({ example: false })
  hasVoidedPayments!: boolean;

  @ApiProperty({ example: false })
  hasCancellationReason!: boolean;

  @ApiProperty({ example: false })
  hasVoidReason!: boolean;

  @ApiProperty({ format: 'date-time', type: String })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time', type: String })
  updatedAt!: Date;
}

export class SaleDetailResponseDto extends SaleSummaryResponseDto {
  @ApiPropertyOptional({ nullable: true, type: String })
  notes!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  cancellationReason!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  voidReason!: string | null;

  @ApiProperty({ isArray: true, type: SaleItemResponseDto })
  items!: SaleItemResponseDto[];
}
