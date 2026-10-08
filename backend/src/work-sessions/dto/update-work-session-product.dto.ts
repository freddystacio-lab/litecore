import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber, IsPositive, Max } from 'class-validator';
import { positiveDecimalValue } from './work-session-field.transforms';

export class UpdateWorkSessionProductDto {
  @ApiProperty({
    description:
      'Nueva cantidad positiva. Si el producto controla stock, el backend crea un movimiento por la diferencia.',
    example: 2.25,
    maximum: 999999999.999,
    minimum: 0.001,
    type: Number,
  })
  @Transform(({ value }) => positiveDecimalValue(value))
  @IsNumber({
    allowInfinity: false,
    allowNaN: false,
    maxDecimalPlaces: 3,
  })
  @IsPositive()
  @Max(999999999.999)
  quantity!: number;
}
