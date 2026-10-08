import { ApiPropertyOptional } from '@nestjs/swagger';
import { AttachmentCategory } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional } from 'class-validator';
import { optionalEnumString } from './attachment-field.transforms';

export class ListAttachmentsQueryDto {
  @ApiPropertyOptional({
    enum: AttachmentCategory,
    enumName: 'AttachmentCategory',
    example: AttachmentCategory.PHOTO,
  })
  @Transform(({ value }) => optionalEnumString(value))
  @IsOptional()
  @IsEnum(AttachmentCategory)
  category?: AttachmentCategory;
}

