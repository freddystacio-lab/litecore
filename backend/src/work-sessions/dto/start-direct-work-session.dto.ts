import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  optionalIdString,
  trimRequiredString,
} from './work-session-field.transforms';

export class StartDirectWorkSessionDto {
  @ApiProperty({
    description:
      'Mascota atendida. El tutor y sus snapshots se derivan en backend.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  petId!: string;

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
