import { ApiProperty } from '@nestjs/swagger';
import { AttachmentEntityType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import {
  requiredEnumString,
  trimRequiredString,
} from './attachment-field.transforms';

export class AttachmentEntityParamDto {
  @ApiProperty({
    enum: AttachmentEntityType,
    enumName: 'AttachmentEntityType',
    example: AttachmentEntityType.SUBJECT,
  })
  @Transform(({ value }) => requiredEnumString(value))
  @IsEnum(AttachmentEntityType)
  entityType!: AttachmentEntityType;

  @ApiProperty({
    description: 'Identificador interno del registro propietario.',
    example: 'demo-pet-luna',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  entityId!: string;
}

