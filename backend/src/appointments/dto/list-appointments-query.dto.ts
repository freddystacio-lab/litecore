import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsDate, ValidateIf } from 'class-validator';
import { dateValue } from './appointment-field.transforms';

export class ListAppointmentsQueryDto {
  @ApiPropertyOptional({
    description: 'Inicio del rango visible de agenda.',
    example: '2026-06-01T00:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    description: 'Termino del rango visible de agenda.',
    example: '2026-07-01T00:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  @Transform(({ value }) => dateValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsDate()
  to?: Date;
}
