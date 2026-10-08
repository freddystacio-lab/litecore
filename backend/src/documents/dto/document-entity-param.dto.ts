import { ApiProperty } from '@nestjs/swagger';
import { DocumentEntityType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { enumString, trimRequiredString } from './document-field.transforms';

export class DocumentEntityParamDto {
  @ApiProperty({
    enum: DocumentEntityType,
    enumName: 'DocumentEntityType',
    description:
      'SUBJECT lists new prescription documents and compatible legacy PET documents.',
    example: DocumentEntityType.SUBJECT,
  })
  @Transform(({ value }) => enumString(value))
  @IsEnum(DocumentEntityType)
  entityType!: DocumentEntityType;

  @ApiProperty({ example: 'demo-pet-luna' })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  entityId!: string;
}
