import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TutorPrivacyStatus } from '@prisma/client';

export class TutorResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    example: 'Freddy',
  })
  firstName!: string;

  @ApiProperty({
    example: 'Rukai',
  })
  lastName!: string;

  @ApiProperty({
    example: '+56912345678',
  })
  phone!: string;

  @ApiPropertyOptional({
    example: 'freddy@example.com',
    nullable: true,
    type: String,
  })
  email!: string | null;

  @ApiPropertyOptional({
    example: 'Av. Providencia 1234, Santiago',
    nullable: true,
    type: String,
  })
  address!: string | null;

  @ApiPropertyOptional({
    example: 'Prefiere contacto por WhatsApp.',
    nullable: true,
    type: String,
  })
  notes!: string | null;

  @ApiProperty({
    enum: TutorPrivacyStatus,
    enumName: 'TutorPrivacyStatus',
  })
  privacyStatus!: TutorPrivacyStatus;

  @ApiPropertyOptional({
    format: 'date-time',
    nullable: true,
    type: String,
  })
  privacyBlockedAt!: Date | null;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
  })
  privacyBlockedById!: string | null;

  @ApiPropertyOptional({
    format: 'date-time',
    nullable: true,
    type: String,
  })
  privacyAnonymizedAt!: Date | null;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
  })
  privacyAnonymizedById!: string | null;

  @ApiPropertyOptional({
    nullable: true,
    type: String,
  })
  privacyActionSourceRequestId!: string | null;

  @ApiProperty({
    example: '2026-05-29T21:27:08.055Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-05-29T21:27:08.055Z',
    format: 'date-time',
    type: String,
  })
  updatedAt!: Date;
}
