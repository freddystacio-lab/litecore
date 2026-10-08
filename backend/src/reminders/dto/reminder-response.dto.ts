import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReminderStatus } from '@prisma/client';

export class ReminderResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    example: 'Recordar vacuna anual',
  })
  title!: string;

  @ApiPropertyOptional({
    example: 'Avisar a la tutora una semana antes.',
    nullable: true,
    type: String,
  })
  notes!: string | null;

  @ApiProperty({
    example: '2026-06-20T13:00:00.000Z',
    format: 'date-time',
    type: String,
  })
  dueAt!: Date;

  @ApiProperty({
    enum: ReminderStatus,
    enumName: 'ReminderStatus',
    example: ReminderStatus.PENDING,
  })
  status!: ReminderStatus;

  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  petId!: string;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  appointmentId!: string | null;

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
