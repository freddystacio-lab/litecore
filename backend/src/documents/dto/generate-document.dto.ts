import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentEntityType } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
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

export class PrescriptionItemDto {
  @ApiProperty({
    example: 'Medicamento o indicacion',
    maxLength: 160,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  name!: string;

  @ApiPropertyOptional({ example: '10 mg', maxLength: 160, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(160)
  dosage?: string | null;

  @ApiPropertyOptional({
    example: 'Cada 12 horas',
    maxLength: 160,
    nullable: true,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(160)
  frequency?: string | null;

  @ApiPropertyOptional({ example: '7 dias', maxLength: 160, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(160)
  duration?: string | null;

  @ApiPropertyOptional({
    example: 'Administrar con alimento.',
    maxLength: 500,
    nullable: true,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(500)
  instructions?: string | null;
}

export class PrescriptionContentDto {
  @ApiProperty({
    isArray: true,
    maxItems: 30,
    minItems: 1,
    type: () => PrescriptionItemDto,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => PrescriptionItemDto)
  items!: PrescriptionItemDto[];

  @ApiPropertyOptional({
    example: 'Control si aparecen sintomas nuevos.',
    maxLength: 2000,
    nullable: true,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observations?: string | null;
}

export class GenerateDocumentDto {
  @ApiProperty({
    example: 'demo-veterinary-prescription-template',
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  templateId!: string;

  @ApiProperty({
    enum: DocumentEntityType,
    enumName: 'DocumentEntityType',
    description:
      'Use SUBJECT for new prescription documents. PET remains accepted for legacy clients.',
    example: DocumentEntityType.SUBJECT,
  })
  @Transform(({ value }) => enumString(value))
  @IsEnum(DocumentEntityType)
  entityType!: DocumentEntityType;

  @ApiProperty({
    example: 'demo-pet-luna',
    maxLength: 64,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  entityId!: string;

  @ApiPropertyOptional({
    enum: DocumentEntityType,
    enumName: 'DocumentRelatedEntityType',
    description:
      'Use SUBJECT_RECORD for new prescription relations. CLINICAL_RECORD remains accepted for legacy clients.',
    example: DocumentEntityType.SUBJECT_RECORD,
  })
  @Transform(({ value }) => enumString(value))
  @IsOptional()
  @IsEnum(DocumentEntityType)
  relatedEntityType?: DocumentEntityType;

  @ApiPropertyOptional({
    example: 'demo-clinical-record-luna',
    maxLength: 64,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(64)
  relatedEntityId?: string | null;

  @ApiPropertyOptional({
    example: '2026-06-12T12:00:00.000Z',
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString()
  issuedAt?: string;

  @ApiProperty({
    type: () => PrescriptionContentDto,
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => PrescriptionContentDto)
  prescription!: PrescriptionContentDto;
}
