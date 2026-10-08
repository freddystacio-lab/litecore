import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AppointmentStatus } from '@prisma/client';

export class AppointmentResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    example: '2026-06-01T14:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  startAt!: Date;

  @ApiProperty({
    example: '2026-06-01T14:30:00.000Z',
    format: 'date-time',
    type: String,
  })
  endAt!: Date;

  @ApiPropertyOptional({
    example: 'Control general y vacunas.',
    nullable: true,
    type: String,
  })
  reason!: string | null;

  @ApiProperty({
    enum: AppointmentStatus,
    enumName: 'AppointmentStatus',
    example: AppointmentStatus.SCHEDULED,
  })
  status!: AppointmentStatus;

  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  petId!: string;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  serviceId!: string | null;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  createdById!: string | null;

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
