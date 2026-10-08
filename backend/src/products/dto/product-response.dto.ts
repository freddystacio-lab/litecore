import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductUnitOfMeasure } from '@prisma/client';

export class ProductCategoryResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Medicamentos' })
  name!: string;

  @ApiProperty({ example: true })
  active!: boolean;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  updatedAt!: Date;
}

export class SupplierResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Proveedor Vet' })
  name!: string;

  @ApiPropertyOptional({ example: 'Ana Perez', nullable: true })
  contactName!: string | null;

  @ApiPropertyOptional({ example: '+56911111111', nullable: true })
  phone!: string | null;

  @ApiPropertyOptional({ example: 'compras@example.com', nullable: true })
  email!: string | null;

  @ApiPropertyOptional({ example: 'Entrega los martes.', nullable: true })
  notes!: string | null;

  @ApiProperty({ example: true })
  active!: boolean;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  updatedAt!: Date;
}

export class ProductResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiPropertyOptional({ example: 'SKU-001', nullable: true })
  internalCode!: string | null;

  @ApiPropertyOptional({ example: '7801234567890', nullable: true })
  barcode!: string | null;

  @ApiProperty({ example: 'Antiparasitario 10 kg' })
  name!: string;

  @ApiPropertyOptional({ example: 'VetBrand', nullable: true })
  brand!: string | null;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  categoryId!: string | null;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  supplierId!: string | null;

  @ApiPropertyOptional({ example: 'Descripcion corta.', nullable: true })
  description!: string | null;

  @ApiProperty({ example: 1299000 })
  salePriceCents!: number;

  @ApiPropertyOptional({ example: 800000, nullable: true })
  unitCostCents!: number | null;

  @ApiProperty({ example: true })
  controlsStock!: boolean;

  @ApiProperty({
    description: 'Stock decimal serializado como string. No se edita desde PATCH /products.',
    example: '12.000',
  })
  currentStock!: string;

  @ApiProperty({ description: 'Stock minimo decimal serializado como string.', example: '2.000' })
  minimumStock!: string;

  @ApiProperty({
    enum: ProductUnitOfMeasure,
    enumName: 'ProductUnitOfMeasure',
    example: ProductUnitOfMeasure.UNIT,
  })
  unitOfMeasure!: ProductUnitOfMeasure;

  @ApiProperty({ example: true })
  active!: boolean;

  @ApiPropertyOptional({ type: ProductCategoryResponseDto, nullable: true })
  category!: ProductCategoryResponseDto | null;

  @ApiPropertyOptional({ type: SupplierResponseDto, nullable: true })
  supplier!: SupplierResponseDto | null;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-20T12:00:00.000Z', type: String })
  updatedAt!: Date;
}
