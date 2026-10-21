import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CustomFieldEntityType, CustomFieldType } from '@prisma/client';

export class CustomFieldDefinitionResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    enum: CustomFieldEntityType,
    enumName: 'CustomFieldEntityType',
    example: CustomFieldEntityType.SUBJECT,
  })
  entityType!: CustomFieldEntityType;

  @ApiProperty({
    example: 'microchip_number',
  })
  key!: string;

  @ApiProperty({
    example: 'Numero de chip',
  })
  label!: string;

  @ApiProperty({
    enum: CustomFieldType,
    enumName: 'CustomFieldType',
    example: CustomFieldType.TEXT,
  })
  fieldType!: CustomFieldType;

  @ApiProperty({
    example: false,
  })
  required!: boolean;

  @ApiProperty({
    example: true,
  })
  active!: boolean;

  @ApiPropertyOptional({
    example: ['Alta', 'Media', 'Baja'],
    isArray: true,
    nullable: true,
    type: String,
  })
  options!: string[] | null;

  @ApiProperty({
    example: 10,
  })
  sortOrder!: number;

  @ApiProperty({
    example: '2026-06-03T18:30:00.000Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-06-03T18:30:00.000Z',
    format: 'date-time',
    type: String,
  })
  updatedAt!: Date;
}

export class CustomFieldValueItemResponseDto {
  @ApiProperty({
    type: () => CustomFieldDefinitionResponseDto,
  })
  definition!: CustomFieldDefinitionResponseDto;

  @ApiPropertyOptional({
    example: 'cmvalue12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  valueId!: string | null;

  @ApiProperty({
    description: 'Stored value. Null means this entity has no value saved.',
    oneOf: [
      { type: 'string' },
      { type: 'number' },
      { type: 'boolean' },
      { nullable: true },
    ],
  })
  value!: string | number | boolean | null;

  @ApiPropertyOptional({
    example: '2026-06-03T18:30:00.000Z',
    format: 'date-time',
    nullable: true,
    type: String,
  })
  createdAt!: Date | null;

  @ApiPropertyOptional({
    example: '2026-06-03T18:30:00.000Z',
    format: 'date-time',
    nullable: true,
    type: String,
  })
  updatedAt!: Date | null;
}

export class CustomFieldValuesResponseDto {
  @ApiProperty({
    enum: CustomFieldEntityType,
    enumName: 'CustomFieldEntityType',
    example: CustomFieldEntityType.SUBJECT,
  })
  entityType!: CustomFieldEntityType;

  @ApiProperty({
    example: 'demo-pet-luna',
  })
  entityId!: string;

  @ApiProperty({
    isArray: true,
    type: () => CustomFieldValueItemResponseDto,
  })
  values!: CustomFieldValueItemResponseDto[];
}
