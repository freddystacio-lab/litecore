import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDate,
  IsEmail,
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
  dateValue,
  optionalIdString,
  optionalTrimmedString,
  positiveDecimalValue,
  trimRequiredString,
} from './quote-field.transforms';

export const acceptedQuoteItemTypes = ['SERVICE', 'PRODUCT', 'MANUAL'] as const;
export type AcceptedQuoteItemType = (typeof acceptedQuoteItemTypes)[number];

export class CreateQuoteItemDto {
  @ApiProperty({
    description:
      'SERVICE y PRODUCT copian snapshots desde catalogo; MANUAL usa texto/precio enviados.',
    enum: acceptedQuoteItemTypes,
    example: 'SERVICE',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(acceptedQuoteItemTypes)
  itemType!: AcceptedQuoteItemType;

  @ApiPropertyOptional({
    description: 'Requerido solo para itemType SERVICE.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  serviceId?: string;

  @ApiPropertyOptional({
    description: 'Requerido solo para itemType PRODUCT.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  productId?: string;

  @ApiPropertyOptional({
    description:
      'Requerido para itemType MANUAL. Ignorado para SERVICE y PRODUCT.',
    example: 'Control dental preventivo',
    maxLength: 500,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiProperty({
    description: 'Cantidad positiva con hasta tres decimales.',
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
      'Precio unitario en centavos. Requerido para MANUAL. SERVICE y PRODUCT copian precio desde backend.',
    example: 2500000,
    minimum: 0,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(999999999)
  unitPriceCents?: number;

  @ApiPropertyOptional({
    description: 'Orden estable de visualizacion. Si se omite, usa posicion del array.',
    example: 0,
    minimum: 0,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(9999)
  sortOrder?: number;
}

export class CreateQuoteDto {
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

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  workSessionId?: string;

  @ApiPropertyOptional({ example: 'Ana Perez', maxLength: 180 })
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

  @ApiPropertyOptional({ example: 'ana@example.com', maxLength: 254 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  customerEmail?: string | null;

  @ApiPropertyOptional({ example: 'Luna', maxLength: 120 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  subjectName?: string | null;

  @ApiPropertyOptional({
    example: '2026-07-19T00:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsDate()
  validUntil?: Date;

  @ApiPropertyOptional({ example: 'Valida por 15 dias.', maxLength: 2000 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ApiPropertyOptional({ example: 'No incluye medicamentos no descritos.', maxLength: 2000 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  terms?: string | null;

  @ApiPropertyOptional({
    description:
      'Fixed discount in cents. ADMIN-only; cannot exceed the subtotal (QUOTE_DISCOUNT_EXCEEDS_SUBTOTAL).',
    example: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2147483647)
  discountCents?: number;

  @ApiPropertyOptional({ isArray: true, type: CreateQuoteItemDto })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CreateQuoteItemDto)
  items?: CreateQuoteItemDto[];
}
