import { ApiProperty } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DocumentSectionKind } from '../documents.types';
import { enumString, trimRequiredString } from './document-field.transforms';

export class DocumentTemplateSectionDto {
  @ApiProperty({
    enum: DocumentSectionKind,
    enumName: 'DocumentSectionKind',
    example: DocumentSectionKind.FIELD,
  })
  @Transform(({ value }) => enumString(value))
  @IsEnum(DocumentSectionKind)
  kind!: DocumentSectionKind;

  @ApiProperty({
    example: 'Mascota',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  label!: string;

  @ApiProperty({
    description: 'Variable explicitly allowed for the selected template type.',
    example: 'pet.name',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  variable!: string;
}

export class DocumentTemplateDefinitionDto {
  @ApiProperty({
    example: 1,
    maximum: 1,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  @Max(1)
  version!: 1;

  @ApiProperty({
    example: 'Receta veterinaria',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title!: string;

  @ApiProperty({
    default: true,
    example: true,
  })
  @IsBoolean()
  showBusinessHeader!: boolean;

  @ApiProperty({
    isArray: true,
    maxItems: 24,
    minItems: 1,
    type: () => DocumentTemplateSectionDto,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(24)
  @ValidateNested({ each: true })
  @Type(() => DocumentTemplateSectionDto)
  sections!: DocumentTemplateSectionDto[];
}
