import { ApiPropertyOptional } from '@nestjs/swagger';
import { PetSex } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import {
  optionalDateValue,
  optionalEnumString,
  optionalNumberValue,
  optionalTrimmedString,
  trimRequiredString,
} from './pet-field.transforms';

export class UpdatePetDto {
  @ApiPropertyOptional({
    example: 'Luna',
    maxLength: 80,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({
    example: 'Dog',
    maxLength: 80,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  species?: string;

  @ApiPropertyOptional({
    example: 'Mestiza',
    maxLength: 80,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(80)
  breed?: string | null;

  @ApiPropertyOptional({
    enum: PetSex,
    enumName: 'PetSex',
    example: PetSex.FEMALE,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(PetSex)
  sex?: PetSex;

  @ApiPropertyOptional({
    example: '2021-04-10T00:00:00.000Z',
    format: 'date-time',
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalDateValue(value))
  @IsOptional()
  @IsDate()
  birthDate?: Date | null;

  @ApiPropertyOptional({
    example: 12.4,
    minimum: 0,
    maximum: 500,
    nullable: true,
    type: Number,
  })
  @Transform(({ value }) => optionalNumberValue(value))
  @IsOptional()
  @IsNumber({
    allowInfinity: false,
    allowNaN: false,
  })
  @Min(0)
  @Max(500)
  weightKg?: number | null;

  @ApiPropertyOptional({
    example: 'Alergia leve informada por tutor.',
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
    description: 'Tutor responsable de la mascota.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  tutorId?: string;
}
