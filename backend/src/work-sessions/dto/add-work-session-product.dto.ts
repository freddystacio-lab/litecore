import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Max,
  MaxLength,
} from 'class-validator';
import {
  positiveDecimalValue,
  trimRequiredString,
} from './work-session-field.transforms';

export class AddWorkSessionProductDto {
  @ApiProperty({
    description:
      'Producto activo del catalogo. Los snapshots historicos se copian en backend.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  productId!: string;

  @ApiProperty({
    description: 'Cantidad positiva usada o consumida, con hasta tres decimales.',
    example: 1.5,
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
