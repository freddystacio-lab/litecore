import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AppointmentStatus } from '@prisma/client';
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
} from './appointment-field.transforms';

export class CreateAppointmentDto {
  @ApiProperty({
    example: '2026-06-01T14:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @IsDate()
  startAt!: Date;

  @ApiProperty({
    example: '2026-06-01T14:30:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @IsDate()
  endAt!: Date;

  @ApiPropertyOptional({
    example: 'Control general y vacunas.',
    maxLength: 500,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string | null;

  @ApiPropertyOptional({
    enum: AppointmentStatus,
    enumName: 'AppointmentStatus',
    example: AppointmentStatus.SCHEDULED,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @ApiProperty({
    description: 'Mascota asociada a la cita.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  petId!: string;

  @ApiPropertyOptional({
    description: 'Servicio agendado, si aplica.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  serviceId?: string | null;

  @ApiPropertyOptional({
    description: 'Usuario interno que creo la cita, cuando exista login.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  createdById?: string | null;
}
