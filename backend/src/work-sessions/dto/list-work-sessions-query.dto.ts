import { ApiPropertyOptional } from '@nestjs/swagger';
import { WorkSessionStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  dateValue,
  optionalEnumString,
  optionalIdString,
} from './work-session-field.transforms';

export class ListWorkSessionsQueryDto {
  @ApiPropertyOptional({
    enum: WorkSessionStatus,
    enumName: 'WorkSessionStatus',
    example: WorkSessionStatus.IN_PROGRESS,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(WorkSessionStatus)
  status?: WorkSessionStatus;

  @ApiPropertyOptional({
    description: 'Filtra por mascota.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  petId?: string;

  @ApiPropertyOptional({
    description: 'Filtra por tutor responsable.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  tutorId?: string;

  @ApiPropertyOptional({
    description: 'Filtra por profesional asignado.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  professionalId?: string;

  @ApiPropertyOptional({
    description: 'Inicio inclusivo del rango de inicio real.',
    example: '2026-06-01T00:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    description: 'Termino exclusivo del rango de inicio real.',
    example: '2026-07-01T00:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsDate()
  to?: Date;
}
