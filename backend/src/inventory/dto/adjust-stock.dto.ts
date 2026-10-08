import { ApiProperty, OmitType } from '@nestjs/swagger';
import { InventoryMovementReason } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNumber, Max, Min } from 'class-validator';
import { CreateStockInDto } from './create-stock-in.dto';

function decimalValue(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return /^\d+(?:\.\d{1,3})?$/.test(trimmed) ? Number(trimmed) : value;
}

export class AdjustStockDto extends OmitType(CreateStockInDto, [
  'quantity',
] as const) {
  @ApiProperty({
    description: 'Stock fisico final contado. El backend calcula quantityDelta.',
    example: 12,
    minimum: 0,
    maximum: 999999999.999,
  })
  @Transform(({ value }) => decimalValue(value))
  @IsNumber({ allowInfinity: false, allowNaN: false, maxDecimalPlaces: 3 })
  @Min(0)
  @Max(999999999.999)
  physicalStock!: number;

  @ApiProperty({
    enum: InventoryMovementReason,
    enumName: 'InventoryMovementReason',
    example: InventoryMovementReason.PHYSICAL_COUNT,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsEnum(InventoryMovementReason)
  reason!: InventoryMovementReason;
}
