import { ApiPropertyOptional } from '@nestjs/swagger';
import { PrivacyRequestStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { trimOptionalString } from './privacy-request-field.transforms';

export class UpdatePrivacyRequestDto {
  @ApiPropertyOptional({
    enum: PrivacyRequestStatus,
    enumName: 'PrivacyRequestStatus',
    example: PrivacyRequestStatus.IN_REVIEW,
  })
  @IsOptional()
  @IsEnum(PrivacyRequestStatus)
  status?: PrivacyRequestStatus;

  @ApiPropertyOptional({
    description: 'Internal notes for administrative handling.',
    maxLength: 1000,
  })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  internalNotes?: string;

  @ApiPropertyOptional({
    description:
      'Internal response/resolution summary. Required when moving to COMPLETED or REJECTED.',
    maxLength: 1000,
  })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolutionSummary?: string;

  @ApiPropertyOptional({
    description:
      'Operational due date. Requires legal validation before treating it as a definitive legal deadline.',
    format: 'date-time',
    type: String,
  })
  @IsOptional()
  @IsDateString()
  dueAt?: string;
}
