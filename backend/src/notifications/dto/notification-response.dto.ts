import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  NotificationCategory,
  NotificationSeverity,
  NotificationStatus,
  UserRole,
} from '@prisma/client';

export class NotificationResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({
    enum: NotificationCategory,
    enumName: 'NotificationCategory',
  })
  category!: NotificationCategory;

  @ApiProperty({
    enum: NotificationSeverity,
    enumName: 'NotificationSeverity',
  })
  severity!: NotificationSeverity;

  @ApiProperty({ example: 'Stock bajo' })
  title!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  summary!: string | null;

  @ApiProperty({ enum: NotificationStatus, enumName: 'NotificationStatus' })
  status!: NotificationStatus;

  @ApiPropertyOptional({ nullable: true, type: String })
  recipientUserId!: string | null;

  @ApiPropertyOptional({ enum: UserRole, enumName: 'UserRole', nullable: true })
  recipientRole!: UserRole | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  relatedEntityType!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  relatedEntityId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  sourceAction!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  dedupeKey!: string | null;

  @ApiPropertyOptional({
    nullable: true,
    type: Object,
    description: 'Safe bounded metadata. Never contains secrets or full snapshots.',
  })
  metadata!: Record<string, unknown> | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  readAt!: Date | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  dismissedAt!: Date | null;

  @ApiProperty({ format: 'date-time', type: String })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time', type: String })
  updatedAt!: Date;
}
