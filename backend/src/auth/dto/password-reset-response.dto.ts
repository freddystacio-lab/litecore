import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PasswordResetRequestResponseDto {
  @ApiProperty({
    example:
      'If the email exists and is active, password reset instructions will be available.',
  })
  message!: string;

  @ApiPropertyOptional({
    description:
      'Development/test only. Never returned when APP_ENV=production.',
    example: 'mW7mwmr2E2wS4TiqQxkqWc9AI1GxTWejmuvQX_HmvWY',
  })
  devResetToken?: string;
}

export class PasswordResetConfirmResponseDto {
  @ApiProperty({
    example: 'Password has been reset.',
  })
  message!: string;
}
