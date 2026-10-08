import { ApiPropertyOptional } from '@nestjs/swagger';
import { ReminderStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  dateValue,
  optionalEnumString,
  optionalIdString,
  optionalTrimmedString,
  trimRequiredString,
} from './reminder-field.transforms';

export class UpdateReminderDto {
  @ApiPropertyOptional({
    example: 'Recordar vacuna anual',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({
    example: 'Avisar a la tutora una semana antes.',
    maxLength: 1000,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @ApiPropertyOptional({
    example: '2026-06-20T13:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsDate()
  dueAt?: Date;

  @ApiPropertyOptional({
    enum: ReminderStatus,
    enumName: 'ReminderStatus',
    example: ReminderStatus.DONE,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(ReminderStatus)
  status?: ReminderStatus;

  @ApiPropertyOptional({
    description: 'Mascota asociada al recordatorio.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  petId?: string;

  @ApiPropertyOptional({
    description: 'Cita relacionada, si aplica.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  appointmentId?: string | null;
}
