import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CustomFieldEntityType, CustomFieldType } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  enumString,
  optionalBooleanValue,
  optionalIntegerValue,
  optionalStringArray,
  trimRequiredString,
} from './custom-field.transforms';

export const CUSTOM_FIELD_KEY_PATTERN = /^[a-z][a-z0-9_]{1,63}$/;

export class CreateCustomFieldDefinitionDto {
  @ApiProperty({
    enum: CustomFieldEntityType,
    enumName: 'CustomFieldEntityType',
    example: CustomFieldEntityType.SUBJECT,
  })
  @Transform(({ value }) => enumString(value))
  @IsEnum(CustomFieldEntityType)
  entityType!: CustomFieldEntityType;

  @ApiProperty({
    description:
      'Stable technical key. Use lowercase letters, numbers and underscores.',
    example: 'microchip_number',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(CUSTOM_FIELD_KEY_PATTERN, {
    message:
      'key must start with a lowercase letter and contain only lowercase letters, numbers, or underscores.',
  })
  key!: string;

  @ApiProperty({
    description: 'Human-readable label shown by future UI forms.',
    example: 'Numero de chip',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  label!: string;

  @ApiProperty({
    enum: CustomFieldType,
    enumName: 'CustomFieldType',
    example: CustomFieldType.TEXT,
  })
  @Transform(({ value }) => enumString(value))
  @IsEnum(CustomFieldType)
  fieldType!: CustomFieldType;

  @ApiPropertyOptional({
    default: false,
    example: false,
  })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @ApiPropertyOptional({
    default: true,
    example: true,
  })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({
    description: 'Options allowed for SELECT fields.',
    example: ['Alta', 'Media', 'Baja'],
    isArray: true,
    maxItems: 50,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalStringArray(value))
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  options?: string[] | null;

  @ApiPropertyOptional({
    default: 0,
    example: 10,
    minimum: -9999,
    maximum: 9999,
  })
  @Transform(({ value }) => optionalIntegerValue(value))
  @IsOptional()
  @IsInt()
  @Min(-9999)
  @Max(9999)
  sortOrder?: number;
}
