import { ApiProperty } from '@nestjs/swagger';
import { AttachmentCategory, AttachmentEntityType } from '@prisma/client';

export class AttachmentResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    enum: AttachmentEntityType,
    enumName: 'AttachmentEntityType',
    example: AttachmentEntityType.SUBJECT,
  })
  entityType!: AttachmentEntityType;

  @ApiProperty({
    example: 'demo-pet-luna',
  })
  entityId!: string;

  @ApiProperty({
    enum: AttachmentCategory,
    enumName: 'AttachmentCategory',
    example: AttachmentCategory.PHOTO,
  })
  category!: AttachmentCategory;

  @ApiProperty({
    example: 'luna.webp',
  })
  fileName!: string;

  @ApiProperty({
    example: 'image/webp',
  })
  mimeType!: string;

  @ApiProperty({
    example: 245760,
  })
  sizeBytes!: number;

  @ApiProperty({
    example: true,
  })
  isPrimary!: boolean;

  @ApiProperty({
    example: '/attachments/cmabc12340000xyz9876abcd/file',
  })
  fileUrl!: string;

  @ApiProperty({
    example: '2026-06-05T12:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;
}

