import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductUnitOfMeasure } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import {
  optionalBooleanValue,
  optionalDecimalValue,
  optionalEnumString,
  optionalIdString,
  optionalIntegerValue,
  optionalTrimmedString,
  trimRequiredString,
} from './product-field.transforms';

export class CreateProductDto {
  @ApiPropertyOptional({ example: 'SKU-001', maxLength: 80, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(80)
  internalCode?: string | null;

  @ApiPropertyOptional({ example: '7801234567890', maxLength: 80, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(80)
  barcode?: string | null;

  @ApiProperty({ example: 'Antiparasitario 10 kg', maxLength: 180 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  name!: string;

  @ApiPropertyOptional({ example: 'VetBrand', maxLength: 120, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  brand?: string | null;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  categoryId?: string;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  supplierId?: string;

  @ApiPropertyOptional({ example: 'Descripcion corta.', maxLength: 500, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiProperty({ example: 1299000, minimum: 0, maximum: 999999999 })
  @IsInt()
  @Min(0)
  @Max(999999999)
  salePriceCents!: number;

  @ApiPropertyOptional({ example: 800000, minimum: 0, maximum: 999999999, nullable: true })
  @Transform(({ value }) => optionalIntegerValue(value))
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999999999)
  unitCostCents?: number | null;

  @ApiPropertyOptional({ default: true, example: true })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  controlsStock?: boolean;

  @ApiPropertyOptional({ example: 0, minimum: 0, maximum: 999999999.999, nullable: true })
  @Transform(({ value }) => optionalDecimalValue(value))
  @IsOptional()
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999.999)
  minimumStock?: number | null;

  @ApiPropertyOptional({
    enum: ProductUnitOfMeasure,
    enumName: 'ProductUnitOfMeasure',
    example: ProductUnitOfMeasure.UNIT,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(ProductUnitOfMeasure)
  unitOfMeasure?: ProductUnitOfMeasure;

  @ApiPropertyOptional({ default: true, example: true })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
