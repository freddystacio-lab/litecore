import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class UserResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    example: 'Dra. Camila Rojas',
  })
  name!: string;

  @ApiProperty({
    example: 'camila@vetlite.local',
  })
  email!: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.STAFF,
  })
  role!: UserRole;

  @ApiProperty({
    example: true,
  })
  active!: boolean;

  @ApiPropertyOptional({
    example: '2026-05-29T21:27:08.055Z',
    format: 'date-time',
    nullable: true,
    type: String,
  })
  lastLoginAt!: Date | null;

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
