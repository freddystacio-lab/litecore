import { ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentTemplateType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import {
  enumString,
  optionalBooleanValue,
} from './document-field.transforms';

export class ListDocumentTemplatesQueryDto {
  @ApiPropertyOptional({
    enum: DocumentTemplateType,
    enumName: 'DocumentTemplateType',
  })
  @Transform(({ value }) => enumString(value))
  @IsOptional()
  @IsEnum(DocumentTemplateType)
  type?: DocumentTemplateType;

  @ApiPropertyOptional({ example: true })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
