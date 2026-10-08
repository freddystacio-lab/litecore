import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReminderStatus } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  dateValue,
  optionalEnumString,
  optionalIdString,
  optionalTrimmedString,
  trimRequiredString,
} from './reminder-field.transforms';

export class CreateReminderDto {
  @ApiProperty({
    example: 'Recordar vacuna anual',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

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

  @ApiProperty({
    example: '2026-06-20T13:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @IsDate()
  dueAt!: Date;

  @ApiPropertyOptional({
    enum: ReminderStatus,
    enumName: 'ReminderStatus',
    example: ReminderStatus.PENDING,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(ReminderStatus)
  status?: ReminderStatus;

  @ApiProperty({
    description: 'Mascota asociada al recordatorio.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  petId!: string;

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
