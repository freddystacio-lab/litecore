import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  optionalBooleanValue,
  trimRequiredString,
} from './product-field.transforms';

export class CreateProductCategoryDto {
  @ApiProperty({ example: 'Medicamentos', maxLength: 120 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: true, default: true })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

