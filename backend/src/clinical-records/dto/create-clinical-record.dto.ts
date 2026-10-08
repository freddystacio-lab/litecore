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
  optionalTrimmedString,
  trimRequiredString,
} from './clinical-record-field.transforms';

export class CreateClinicalRecordDto {
  @ApiProperty({
    example: 'Control dental',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @ApiProperty({
    description: 'Contenido clinico sensible.',
    example: 'Paciente estable durante la atencion.',
    maxLength: 5000,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  notes!: string;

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

  @ApiProperty({
    description: 'Mascota asociada a la ficha clinica.',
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
      'Usuario interno creador. Si se omite con Auth activa, se usa el usuario autenticado.',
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
      'Atencion en curso asociada a esta ficha clinica principal. Debe pertenecer a la misma mascota.',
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
