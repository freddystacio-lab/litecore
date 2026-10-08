import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  optionalIdString,
  optionalTrimmedString,
  trimRequiredString,
} from './clinical-record-field.transforms';

export class UpdateClinicalRecordDto {
  @ApiPropertyOptional({
    example: 'Control dental',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title?: string;

  @ApiPropertyOptional({
    description: 'Contenido clinico sensible.',
    example: 'Paciente estable durante la atencion.',
    maxLength: 5000,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  notes?: string;

  @ApiPropertyOptional({
    description: 'Contenido clinico sensible.',
    example: 'Gingivitis leve.',
    maxLength: 3000,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  diagnosis?: string | null;

  @ApiPropertyOptional({
    description: 'Contenido clinico sensible.',
    example: 'Limpieza dental y control en 6 meses.',
    maxLength: 3000,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  treatment?: string | null;

  @ApiPropertyOptional({
    description: 'Mascota asociada a la ficha clinica.',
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
    description: 'Usuario interno creador, si aplica.',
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

  @ApiPropertyOptional({
    description:
      'Atencion en curso asociada a esta ficha clinica principal. Usar null para desvincular solo mientras la atencion sigue en curso.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  workSessionId?: string | null;
}
