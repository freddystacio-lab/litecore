import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  optionalBooleanValue,
  optionalTrimmedString,
} from './product-field.transforms';

export class ListCatalogQueryDto {
  @ApiPropertyOptional({ example: 'medic', maxLength: 120 })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string | null;

  @ApiPropertyOptional({ example: true })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
