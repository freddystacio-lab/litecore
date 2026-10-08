import { ApiPropertyOptional } from '@nestjs/swagger';
import { SaleSourceType, SaleStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  optionalEnumString,
  optionalIdString,
  optionalTrimmedString,
} from './sales-field.transforms';

export class ListSalesQueryDto {
  @ApiPropertyOptional({
    enum: SaleStatus,
    enumName: 'SaleStatus',
    example: SaleStatus.CONFIRMED,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @ApiPropertyOptional({
    enum: SaleSourceType,
    enumName: 'SaleSourceType',
    example: SaleSourceType.DIRECT,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(SaleSourceType)
  sourceType?: SaleSourceType;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  tutorId?: string;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  petId?: string;

  @ApiPropertyOptional({
    description: 'Searches by number or customer/subject snapshots.',
    example: 'S-20260622',
    maxLength: 120,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string | null;
}
