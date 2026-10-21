import { ApiPropertyOptional } from '@nestjs/swagger';
import { CustomFieldEntityType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import {
  optionalBooleanValue,
  optionalEnumString,
} from './custom-field.transforms';

export class ListCustomFieldDefinitionsQueryDto {
  @ApiPropertyOptional({
    enum: CustomFieldEntityType,
    enumName: 'CustomFieldEntityType',
    example: CustomFieldEntityType.SUBJECT,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(CustomFieldEntityType)
  entityType?: CustomFieldEntityType;

  @ApiPropertyOptional({
    description: 'Filter by active/inactive definitions.',
    example: true,
  })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
