import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CashMovementType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  enumString,
  optionalTrimmedString,
  trimRequiredString,
} from './cash-session-field.transforms';

export const acceptedCashMovementTypes = [
  CashMovementType.ADMIN_IN,
  CashMovementType.ADMIN_OUT,
  CashMovementType.PETTY_CASH_EXPENSE,
  CashMovementType.ADMIN_CORRECTION_IN,
  CashMovementType.ADMIN_CORRECTION_OUT,
] as const;

export class OpenCashSessionDto {
  @ApiProperty({ example: 50000, minimum: 0 })
  @IsInt()
  @Min(0)
  @Max(999999999)
  openingFloatCents!: number;

  @ApiPropertyOptional({ example: 'Fondo inicial contado.', maxLength: 500 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  openingNote?: string | null;
}

export class CloseCashSessionDto {
  @ApiProperty({ example: 250000, minimum: 0 })
  @IsInt()
  @Min(0)
  @Max(999999999)
  countedCashCents!: number;

  @ApiPropertyOptional({ example: 'Diferencia revisada por administracion.', maxLength: 500 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  closingNote?: string | null;
}

export class CreateCashMovementDto {
  @ApiProperty({
    enum: acceptedCashMovementTypes,
    enumName: 'CashMovementType',
    example: CashMovementType.ADMIN_IN,
  })
  @Transform(({ value }) => enumString(value))
  @IsIn(acceptedCashMovementTypes)
  type!: CashMovementType;

  @ApiProperty({ example: 20000, minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(999999999)
  amountCents!: number;

  @ApiProperty({ example: 'Reposicion de sencillo.', maxLength: 160 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  reason!: string;

  @ApiPropertyOptional({ example: 'Autorizado por administracion.', maxLength: 500 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class VoidCashMovementDto {
  @ApiProperty({ example: 'Movimiento duplicado.', maxLength: 500 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}
