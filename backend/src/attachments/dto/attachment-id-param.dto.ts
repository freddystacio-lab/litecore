import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimRequiredString } from './attachment-field.transforms';

export class AttachmentIdParamDto {
  @ApiProperty({
    description: 'Identificador interno del adjunto.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;
}

