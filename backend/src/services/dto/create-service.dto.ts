import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  integerValue,
  optionalBooleanValue,
  optionalIntegerValue,
  optionalTrimmedString,
  trimRequiredString,
} from './service-field.transforms';

export class CreateServiceDto {
  @ApiProperty({
    example: 'Consulta general',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    example: 'Revision general para paciente ambulatorio.',
    maxLength: 500,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiProperty({
    example: 30,
    minimum: 1,
    maximum: 1440,
  })
  @Transform(({ value }) => integerValue(value))
  @IsInt()
  @Min(1)
  @Max(1440)
  durationMinutes!: number;

  @ApiPropertyOptional({
    description: 'Precio en centavos de la moneda configurada para el negocio.',
    example: 1800000,
    minimum: 0,
    maximum: 999999999,
    nullable: true,
    type: Number,
  })
  @Transform(({ value }) => optionalIntegerValue(value))
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(999999999)
  priceCents?: number | null;

  @ApiPropertyOptional({
    example: true,
    default: true,
  })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
