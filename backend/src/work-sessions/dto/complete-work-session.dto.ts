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
} from './work-session-field.transforms';

export class CompleteWorkSessionDto {
  @ApiPropertyOptional({
    description:
      'Ficha clinica independiente existente para asociar como registro principal antes del cierre.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  clinicalRecordId?: string | null;

  @ApiPropertyOptional({
    description:
      'Contenido clinico sensible. Es obligatorio si la atencion no tiene una ficha previa ni se asocia una existente.',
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
}
