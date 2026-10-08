import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DocumentEntityType, DocumentTemplateType } from '@prisma/client';
import { AttachmentResponseDto } from '../../attachments/dto/attachment-response.dto';
import { DocumentTemplateDefinitionDto } from './document-template-definition.dto';

class DocumentCreatorDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Admin VetLite' })
  name!: string;
}

export class DocumentTemplateResponseDto {
  @ApiProperty({ example: 'demo-veterinary-prescription-template' })
  id!: string;

  @ApiProperty({ example: 'Receta veterinaria demo' })
  name!: string;

  @ApiProperty({
    enum: DocumentTemplateType,
    enumName: 'DocumentTemplateType',
  })
  type!: DocumentTemplateType;

  @ApiPropertyOptional({ nullable: true, type: String })
  description!: string | null;

  @ApiProperty({ example: true })
  active!: boolean;

  @ApiProperty({ type: () => DocumentTemplateDefinitionDto })
  definition!: DocumentTemplateDefinitionDto;

  @ApiPropertyOptional({
    nullable: true,
    type: () => AttachmentResponseDto,
  })
  background!: AttachmentResponseDto | null;

  @ApiPropertyOptional({ nullable: true, type: () => DocumentCreatorDto })
  createdBy!: DocumentCreatorDto | null;

  @ApiProperty({ format: 'date-time', type: String })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time', type: String })
  updatedAt!: Date;
}

export class GeneratedDocumentResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiPropertyOptional({
    example: 'demo-veterinary-prescription-template',
    nullable: true,
    type: String,
  })
  templateId!: string | null;

  @ApiPropertyOptional({
    example: 'Receta veterinaria demo',
    nullable: true,
    type: String,
  })
  templateName!: string | null;

  @ApiProperty({
    enum: DocumentTemplateType,
    enumName: 'DocumentTemplateType',
  })
  templateType!: DocumentTemplateType;

  @ApiProperty({
    enum: DocumentEntityType,
    enumName: 'DocumentEntityType',
  })
  entityType!: DocumentEntityType;

  @ApiProperty({ example: 'demo-pet-luna' })
  entityId!: string;

  @ApiPropertyOptional({
    enum: DocumentEntityType,
    enumName: 'DocumentRelatedEntityType',
    nullable: true,
  })
  relatedEntityType!: DocumentEntityType | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  relatedEntityId!: string | null;

  @ApiProperty({ type: () => AttachmentResponseDto })
  attachment!: AttachmentResponseDto;

  @ApiProperty({ example: '/documents/cmabc12340000xyz9876abcd/file' })
  downloadUrl!: string;

  @ApiProperty({ type: () => DocumentCreatorDto })
  createdBy!: DocumentCreatorDto;

  @ApiProperty({ format: 'date-time', type: String })
  createdAt!: Date;
}
