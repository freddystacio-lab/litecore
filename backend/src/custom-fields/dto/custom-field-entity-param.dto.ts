import { ApiProperty } from '@nestjs/swagger';
import { CustomFieldEntityType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { enumString } from './custom-field.transforms';

export class CustomFieldEntityParamDto {
  @ApiProperty({
    enum: CustomFieldEntityType,
    enumName: 'CustomFieldEntityType',
    example: CustomFieldEntityType.SUBJECT,
  })
  @Transform(({ value }) => enumString(value))
  @IsEnum(CustomFieldEntityType)
  entityType!: CustomFieldEntityType;

  @ApiProperty({
    description: 'Business entity id that owns the custom values.',
    example: 'demo-pet-luna',
    maxLength: 64,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  entityId!: string;
}
