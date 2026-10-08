import { ApiProperty } from '@nestjs/swagger';
import { AttachmentCategory } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum } from 'class-validator';
import { requiredEnumString } from './attachment-field.transforms';

export class UploadAttachmentDto {
  @ApiProperty({
    enum: AttachmentCategory,
    enumName: 'AttachmentCategory',
    example: AttachmentCategory.PHOTO,
  })
  @Transform(({ value }) => requiredEnumString(value))
  @IsEnum(AttachmentCategory)
  category!: AttachmentCategory;
}

