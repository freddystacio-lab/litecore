import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class AuthUserResponseDto {
  @ApiProperty({
    example: 'clx123user',
  })
  id!: string;

  @ApiProperty({
    example: 'Admin VetLite',
  })
  name!: string;

  @ApiProperty({
    example: 'admin@vetlite.local',
  })
  email!: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.ADMIN,
  })
  role!: UserRole;

  @ApiPropertyOptional({
    example: '2026-06-01T22:10:00.000Z',
    nullable: true,
    type: String,
    format: 'date-time',
  })
  lastLoginAt!: Date | null;
}

export class LoginResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken!: string;

  @ApiProperty({
    example: 'Bearer',
  })
  tokenType!: 'Bearer';

  @ApiProperty({
    example: '1h',
  })
  expiresIn!: string;

  @ApiProperty({
    type: AuthUserResponseDto,
  })
  user!: AuthUserResponseDto;
}
