import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrivacyRequestStatus, PrivacyRequestType } from '@prisma/client';

export class PrivacyRequestResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ enum: PrivacyRequestType, enumName: 'PrivacyRequestType' })
  type!: PrivacyRequestType;

  @ApiProperty({ enum: PrivacyRequestStatus, enumName: 'PrivacyRequestStatus' })
  status!: PrivacyRequestStatus;

  @ApiProperty({ example: 'Camila Rojas' })
  requesterName!: string;

  @ApiProperty({ example: 'camila@example.com' })
  requesterEmail!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  requesterPhone!: string | null;

  @ApiProperty({ example: 'Camila Rojas' })
  subjectName!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  subjectEmail!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  subjectPhone!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  customerId!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  description!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  internalNotes!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  resolutionSummary!: string | null;

  @ApiProperty({ format: 'date-time', type: String })
  receivedAt!: Date;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  dueAt!: Date | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  resolvedAt!: Date | null;

  @ApiProperty({ example: 'cmadmin12340000xyz9876abcd' })
  createdById!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  resolvedById!: string | null;

  @ApiProperty({ format: 'date-time', type: String })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time', type: String })
  updatedAt!: Date;
}
