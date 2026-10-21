import { ApiPropertyOptional } from '@nestjs/swagger';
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
  ValidateIf,
} from 'class-validator';
import {
  CUSTOM_FIELD_KEY_PATTERN,
} from './create-custom-field-definition.dto';
import {
  optionalBooleanValue,
  optionalEnumString,
  optionalIntegerValue,
  optionalStringArray,
  trimRequiredString,
} from './custom-field.transforms';

export class UpdateCustomFieldDefinitionDto {
  @ApiPropertyOptional({
    enum: CustomFieldEntityType,
    enumName: 'CustomFieldEntityType',
    example: CustomFieldEntityType.SUBJECT,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(CustomFieldEntityType)
  entityType?: CustomFieldEntityType;

  @ApiPropertyOptional({
    description:
      'Stable technical key. Cannot change once the definition has values.',
    example: 'microchip_number',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(CUSTOM_FIELD_KEY_PATTERN, {
    message:
      'key must start with a lowercase letter and contain only lowercase letters, numbers, or underscores.',
  })
  key?: string;

  @ApiPropertyOptional({
    example: 'Numero de chip',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  label?: string;

  @ApiPropertyOptional({
    enum: CustomFieldType,
    enumName: 'CustomFieldType',
    example: CustomFieldType.TEXT,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(CustomFieldType)
  fieldType?: CustomFieldType;

  @ApiPropertyOptional({
    example: false,
  })
  @Transform(({ value }) => optionalBooleanValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  required?: boolean;

  @ApiPropertyOptional({
    example: true,
  })
  @Transform(({ value }) => optionalBooleanValue(value))
  @ValidateIf((_, value) => value !== undefined)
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
    example: 10,
    minimum: -9999,
    maximum: 9999,
  })
  @Transform(({ value }) => optionalIntegerValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(-9999)
  @Max(9999)
  sortOrder?: number;
}
