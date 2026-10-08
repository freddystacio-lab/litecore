import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  QuoteCreationMode,
  QuoteItemType,
  QuoteStatus,
  UserRole,
  ProductUnitOfMeasure,
} from '@prisma/client';

export class QuoteItemResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ enum: QuoteItemType, enumName: 'QuoteItemType', example: QuoteItemType.SERVICE })
  itemType!: QuoteItemType;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  serviceId!: string | null;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  productId!: string | null;

  @ApiProperty({ example: 'Consulta general' })
  description!: string;

  @ApiPropertyOptional({ example: 'Antiparasitario 10 kg', nullable: true })
  productNameSnapshot!: string | null;

  @ApiPropertyOptional({ example: 'SKU-ANT-10', nullable: true })
  productInternalCodeSnapshot!: string | null;

  @ApiPropertyOptional({ example: '7800000000000', nullable: true })
  productBarcodeSnapshot!: string | null;

  @ApiPropertyOptional({
    enum: ProductUnitOfMeasure,
    enumName: 'ProductUnitOfMeasure',
    example: ProductUnitOfMeasure.UNIT,
    nullable: true,
  })
  productUnitOfMeasureSnapshot!: ProductUnitOfMeasure | null;

  @ApiProperty({ description: 'Cantidad decimal serializada como string.', example: '1.000' })
  quantity!: string;

  @ApiProperty({ example: 2500000 })
  unitPriceCents!: number;

  @ApiProperty({ example: 2500000 })
  lineTotalCents!: number;

  @ApiProperty({ example: 0 })
  sortOrder!: number;

  @ApiProperty({ example: '2026-06-19T12:00:00.000Z', format: 'date-time', type: String })
  createdAt!: Date;
}

export class QuoteCreatedByResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Dra. VetLite' })
  name!: string;

  @ApiProperty({ enum: UserRole, enumName: 'UserRole', example: UserRole.STAFF })
  role!: UserRole;

  @ApiProperty({ example: true })
  active!: boolean;
}

export class QuoteSummaryResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Q-20260619-A1B2C3' })
  number!: string;

  @ApiProperty({ enum: QuoteStatus, enumName: 'QuoteStatus', example: QuoteStatus.DRAFT })
  status!: QuoteStatus;

  @ApiProperty({
    enum: QuoteCreationMode,
    enumName: 'QuoteCreationMode',
    example: QuoteCreationMode.QUICK,
  })
  creationMode!: QuoteCreationMode;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  tutorId!: string | null;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  petId!: string | null;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  workSessionId!: string | null;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  createdById!: string;

  @ApiProperty({ example: '2026-06-19T12:00:00.000Z', format: 'date-time', type: String })
  issuedAt!: Date;

  @ApiPropertyOptional({ example: null, format: 'date-time', nullable: true, type: String })
  validUntil!: Date | null;

  @ApiPropertyOptional({ example: null, format: 'date-time', nullable: true, type: String })
  sentAt!: Date | null;

  @ApiPropertyOptional({ example: null, format: 'date-time', nullable: true, type: String })
  acceptedAt!: Date | null;

  @ApiPropertyOptional({ example: null, format: 'date-time', nullable: true, type: String })
  rejectedAt!: Date | null;

  @ApiPropertyOptional({ example: null, format: 'date-time', nullable: true, type: String })
  cancelledAt!: Date | null;

  @ApiPropertyOptional({ example: 'Ana Perez', nullable: true })
  customerNameSnapshot!: string | null;

  @ApiPropertyOptional({ example: '+56911111111', nullable: true })
  customerPhoneSnapshot!: string | null;

  @ApiPropertyOptional({ example: 'ana@example.com', nullable: true })
  customerEmailSnapshot!: string | null;

  @ApiPropertyOptional({ example: 'Luna', nullable: true })
  subjectNameSnapshot!: string | null;

  @ApiProperty({ example: 'Dra. VetLite' })
  professionalNameSnapshot!: string;

  @ApiProperty({ example: 'CLP' })
  currencyCode!: string;

  @ApiProperty({ example: 2500000 })
  subtotalCents!: number;

  @ApiProperty({ example: 0 })
  discountCents!: number;

  @ApiProperty({ example: 2500000 })
  totalCents!: number;

  @ApiProperty({ example: 1 })
  itemCount!: number;

  @ApiProperty({ example: '2026-06-19T12:00:00.000Z', format: 'date-time', type: String })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-19T12:00:00.000Z', format: 'date-time', type: String })
  updatedAt!: Date;
}

export class QuoteDetailResponseDto extends QuoteSummaryResponseDto {
  @ApiPropertyOptional({ example: 'Observacion comercial.', nullable: true })
  notes!: string | null;

  @ApiPropertyOptional({ example: 'Valida por 15 dias.', nullable: true })
  terms!: string | null;

  @ApiProperty({ type: QuoteCreatedByResponseDto })
  createdBy!: QuoteCreatedByResponseDto;

  @ApiProperty({ isArray: true, type: QuoteItemResponseDto })
  items!: QuoteItemResponseDto[];
}
