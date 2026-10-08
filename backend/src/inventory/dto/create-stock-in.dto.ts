import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  InventoryMovementReason,
  InventoryMovementSourceType,
} from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsEnum,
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
} from 'class-validator';
import {
  optionalEnumString,
  optionalIdString,
  optionalIntegerValue,
  optionalTrimmedString,
} from '../../products/dto/product-field.transforms';

function dateValue(value: unknown): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? new Date(trimmed) : undefined;
  }

  if (value instanceof Date || typeof value === 'number') {
    return new Date(value);
  }

  return value;
}

function positiveDecimalValue(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return /^\d+(?:\.\d{1,3})?$/.test(trimmed) ? Number(trimmed) : value;
}

export class CreateStockInDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  productId!: string;

  @ApiProperty({ example: 5, minimum: 0.001, maximum: 999999999.999 })
  @Transform(({ value }) => positiveDecimalValue(value))
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 3 })
  @IsPositive()
  @Max(999999999.999)
  quantity!: number;

  @ApiProperty({
    enum: InventoryMovementReason,
    enumName: 'InventoryMovementReason',
    example: InventoryMovementReason.PURCHASE,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsEnum(InventoryMovementReason)
  reason!: InventoryMovementReason;

  @ApiPropertyOptional({ example: 700000, minimum: 0, maximum: 999999999, nullable: true })
  @Transform(({ value }) => optionalIntegerValue(value))
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999999999)
  unitCostCents?: number | null;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  supplierId?: string;

  @ApiPropertyOptional({ example: 'FACT-123', maxLength: 80, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(80)
  documentNumber?: string | null;

  @ApiPropertyOptional({
    enum: InventoryMovementSourceType,
    enumName: 'InventoryMovementSourceType',
    example: InventoryMovementSourceType.MANUAL,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(InventoryMovementSourceType)
  sourceType?: InventoryMovementSourceType;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  sourceId?: string;

  @ApiPropertyOptional({ example: 'Compra inicial.', maxLength: 500, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;

  @ApiPropertyOptional({ example: '2026-06-20T12:00:00.000Z', type: String })
  @Transform(({ value }) => dateValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsDate()
  occurredAt?: Date;
}

