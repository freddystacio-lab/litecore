import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentTemplateType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDefined,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import {
  enumString,
  optionalTrimmedString,
  trimRequiredString,
} from './document-field.transforms';
import { DocumentTemplateDefinitionDto } from './document-template-definition.dto';

export class CreateDocumentTemplateDto {
  @ApiProperty({
    example: 'Receta veterinaria',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    enum: DocumentTemplateType,
    enumName: 'DocumentTemplateType',
    example: DocumentTemplateType.PRESCRIPTION,
  })
  @Transform(({ value }) => enumString(value))
  @IsEnum(DocumentTemplateType)
  type!: DocumentTemplateType;

  @ApiPropertyOptional({
    example: 'Formato base para recetas emitidas por el negocio.',
    maxLength: 500,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiPropertyOptional({
    default: true,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @ApiProperty({
    type: () => DocumentTemplateDefinitionDto,
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => DocumentTemplateDefinitionDto)
  definition!: DocumentTemplateDefinitionDto;
}
