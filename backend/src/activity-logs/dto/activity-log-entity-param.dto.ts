import { ApiProperty } from '@nestjs/swagger';
import { ActivityLogEntityType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { enumString } from './activity-log.transforms';

export class ActivityLogEntityParamDto {
  @ApiProperty({
    enum: ActivityLogEntityType,
    enumName: 'ActivityLogEntityType',
    example: ActivityLogEntityType.SUBJECT,
  })
  @Transform(({ value }) => enumString(value))
  @IsEnum(ActivityLogEntityType)
  entityType!: ActivityLogEntityType;

  @ApiProperty({
    description: 'Business entity id that owns the visible activity.',
    example: 'demo-pet-luna',
    maxLength: 64,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  entityId!: string;
}

