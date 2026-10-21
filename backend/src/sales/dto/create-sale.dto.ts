import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  optionalIdString,
  optionalTrimmedString,
  positiveDecimalValue,
  trimRequiredString,
} from './sales-field.transforms';

export const acceptedSaleItemTypes = ['SERVICE', 'PRODUCT', 'MANUAL'] as const;
export type AcceptedSaleItemType = (typeof acceptedSaleItemTypes)[number];

export const acceptedInitialSaleStatuses = ['DRAFT', 'PENDING'] as const;
export type AcceptedInitialSaleStatus =
  (typeof acceptedInitialSaleStatuses)[number];

export class CreateSaleItemDto {
  @ApiProperty({
    enum: acceptedSaleItemTypes,
    example: 'PRODUCT',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(acceptedSaleItemTypes)
  itemType!: AcceptedSaleItemType;

  @ApiPropertyOptional({
    description: 'Required only for SERVICE items.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  serviceId?: string;

  @ApiPropertyOptional({
    description: 'Required only for PRODUCT items.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  productId?: string;

  @ApiPropertyOptional({
    description: 'Required for MANUAL items. Ignored for catalog items.',
    example: 'Recargo manual autorizado',
    maxLength: 500,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiProperty({
    description: 'Positive quantity with up to three decimals.',
    example: 1,
    maximum: 999999999.999,
    minimum: 0.001,
    type: Number,
  })
  @Transform(({ value }) => positiveDecimalValue(value))
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 3 })
  @IsPositive()
  @Max(999999999.999)
  quantity!: number;

  @ApiPropertyOptional({
    description:
      'Unit price in cents. Required for MANUAL. SERVICE and PRODUCT copy catalog price.',
    example: 1200000,
    minimum: 0,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(999999999)
  unitPriceCents?: number;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(9999)
  sortOrder?: number;
}

export class CreateSaleDto {
  @ApiPropertyOptional({
    enum: acceptedInitialSaleStatuses,
    example: 'DRAFT',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsIn(acceptedInitialSaleStatuses)
  status?: AcceptedInitialSaleStatus;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  tutorId?: string;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  petId?: string;

  @ApiPropertyOptional({ example: 'Cliente meson', maxLength: 180 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(180)
  customerName?: string | null;

  @ApiPropertyOptional({ example: '+56911111111', maxLength: 40 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  customerPhone?: string | null;

  @ApiPropertyOptional({ example: 'Luna', maxLength: 120 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  subjectName?: string | null;

  @ApiPropertyOptional({ example: 'Venta directa mostrador.', maxLength: 2000 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ApiPropertyOptional({
    description:
      'Fixed discount in cents. ADMIN-only; cannot exceed the subtotal (SALE_DISCOUNT_EXCEEDS_SUBTOTAL).',
    example: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  discountCents?: number;

  @ApiProperty({ isArray: true, type: CreateSaleItemDto })
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CreateSaleItemDto)
  items!: CreateSaleItemDto[];
}

export class UpdateSaleDiscountDto {
  @ApiProperty({
    description:
      'Fixed discount in cents for a DRAFT or PENDING sale. Cannot exceed the subtotal nor leave the total below active payments.',
    example: 1000,
    minimum: 0,
  })
  @IsInt()
  @Min(0)
  @Max(2147483647)
  discountCents!: number;
}

export class SaleReasonDto {
  @ApiProperty({ example: 'Operacion registrada por error.', maxLength: 500 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}
