import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  NotificationCategory,
  NotificationSeverity,
  NotificationStatus,
} from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

function optionalPositiveInteger(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : Number.NaN;
}

export class ListNotificationsQueryDto {
  @ApiPropertyOptional({
    enum: NotificationStatus,
    enumName: 'NotificationStatus',
  })
  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus;

  @ApiPropertyOptional({
    enum: NotificationCategory,
    enumName: 'NotificationCategory',
  })
  @IsOptional()
  @IsEnum(NotificationCategory)
  category?: NotificationCategory;

  @ApiPropertyOptional({
    enum: NotificationSeverity,
    enumName: 'NotificationSeverity',
  })
  @IsOptional()
  @IsEnum(NotificationSeverity)
  severity?: NotificationSeverity;

  @ApiPropertyOptional({
    description: 'Maximum number of notifications to return.',
    default: 50,
    minimum: 1,
    maximum: 100,
  })
  @Transform(({ value }) => optionalPositiveInteger(value))
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
