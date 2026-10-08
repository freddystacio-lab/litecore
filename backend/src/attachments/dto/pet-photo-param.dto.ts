import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimRequiredString } from './attachment-field.transforms';

export class PetPhotoParamDto {
  @ApiProperty({
    description: 'Identificador interno de la mascota.',
    example: 'demo-pet-luna',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;
}

