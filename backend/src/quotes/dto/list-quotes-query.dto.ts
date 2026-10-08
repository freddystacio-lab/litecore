import { ApiPropertyOptional } from '@nestjs/swagger';
import { QuoteStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  optionalEnumString,
  optionalIdString,
  optionalTrimmedString,
} from './quote-field.transforms';

export class ListQuotesQueryDto {
  @ApiPropertyOptional({
    enum: QuoteStatus,
    enumName: 'QuoteStatus',
    example: QuoteStatus.DRAFT,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(QuoteStatus)
  status?: QuoteStatus;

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

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  workSessionId?: string;

  @ApiPropertyOptional({
    description: 'Busca por numero o snapshots de cliente/sujeto.',
    example: 'Luna',
    maxLength: 120,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string | null;
}
