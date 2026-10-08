import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { optionalIdString } from './work-session-field.transforms';

export class StartFromAppointmentDto {
  @ApiPropertyOptional({
    description:
      'Profesional activo asignado. Solo ADMIN puede asignar otro usuario.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  professionalId?: string;
}
