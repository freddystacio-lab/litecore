import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDateString,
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
  optionalTrimmedString,
  trimRequiredString,
} from '../../sales/dto/sales-field.transforms';

export const acceptedPaymentMethods = [
  PaymentMethod.CASH,
  PaymentMethod.CARD,
  PaymentMethod.BANK_TRANSFER,
  PaymentMethod.OTHER,
] as const;

export class CreatePaymentDto {
  @ApiProperty({ example: 500000, minimum: 1 })
  @IsInt()
  @Min(1)
  @Max(999999999)
  amountCents!: number;

  @ApiProperty({
    enum: acceptedPaymentMethods,
    enumName: 'PaymentMethod',
    example: PaymentMethod.CASH,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsIn(acceptedPaymentMethods)
  method!: PaymentMethod;

  @ApiPropertyOptional({ format: 'date-time', type: String })
  @IsOptional()
  @IsDateString()
  receivedAt?: string;

  @ApiPropertyOptional({ example: 'OP-12345', maxLength: 120 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  reference?: string | null;

  @ApiPropertyOptional({ example: 'Abono inicial.', maxLength: 500 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}

export class VoidPaymentDto {
  @ApiProperty({ example: 'Pago registrado por error.', maxLength: 500 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason!: string;
}
