import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrivacyRequestType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  normalizeOptionalEmail,
  normalizeRequiredEmail,
  trimOptionalString,
  trimRequiredString,
} from './privacy-request-field.transforms';

export class CreatePrivacyRequestDto {
  @ApiProperty({
    enum: PrivacyRequestType,
    enumName: 'PrivacyRequestType',
    example: PrivacyRequestType.ACCESS,
  })
  @IsEnum(PrivacyRequestType)
  type!: PrivacyRequestType;

  @ApiProperty({ example: 'Camila Rojas', maxLength: 160 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  requesterName!: string;

  @ApiProperty({ example: 'camila@example.com', maxLength: 190 })
  @Transform(({ value }) => normalizeRequiredEmail(value))
  @IsEmail()
  @MaxLength(190)
  requesterEmail!: string;

  @ApiPropertyOptional({ example: '+56912345678', maxLength: 40 })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  requesterPhone?: string;

  @ApiProperty({ example: 'Camila Rojas', maxLength: 160 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  subjectName!: string;

  @ApiPropertyOptional({ example: 'camila@example.com', maxLength: 190 })
  @Transform(({ value }) => normalizeOptionalEmail(value))
  @IsOptional()
  @IsEmail()
  @MaxLength(190)
  subjectEmail?: string;

  @ApiPropertyOptional({ example: '+56912345678', maxLength: 40 })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  subjectPhone?: string;

  @ApiPropertyOptional({
    description: 'Optional existing customer/Tutor id related to the request.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  customerId?: string;

  @ApiPropertyOptional({
    description:
      'Short internal description. Do not store identity documents or attachments in this MVP.',
    maxLength: 1000,
  })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({
    description: 'Internal notes for administrative handling.',
    maxLength: 1000,
  })
  @Transform(({ value }) => trimOptionalString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  internalNotes?: string;

  @ApiPropertyOptional({ format: 'date-time', type: String })
  @IsOptional()
  @IsDateString()
  receivedAt?: string;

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
