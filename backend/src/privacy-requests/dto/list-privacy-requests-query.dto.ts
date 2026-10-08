import { ApiPropertyOptional } from '@nestjs/swagger';
import { PrivacyRequestStatus, PrivacyRequestType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { trimOptionalString } from './privacy-request-field.transforms';

export class ListPrivacyRequestsQueryDto {
  @ApiPropertyOptional({
    enum: PrivacyRequestStatus,
    enumName: 'PrivacyRequestStatus',
  })
  @IsOptional()
  @IsEnum(PrivacyRequestStatus)
  status?: PrivacyRequestStatus;

  @ApiPropertyOptional({
    enum: PrivacyRequestType,
    enumName: 'PrivacyRequestType',
  })
  @IsOptional()
  @IsEnum(PrivacyRequestType)
  type?: PrivacyRequestType;

  @ApiPropertyOptional({
    description: 'Optional existing customer/Tutor id.',
    maxLength: 64,
  })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  customerId?: string;

  @ApiPropertyOptional({
    description: 'Searches requester/subject name and email fields.',
    example: 'camila',
    maxLength: 160,
  })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(160)
  search?: string;
}
