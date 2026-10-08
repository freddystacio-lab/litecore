import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class PasswordResetConfirmDto {
  @ApiProperty({
    example: 'mW7mwmr2E2wS4TiqQxkqWc9AI1GxTWejmuvQX_HmvWY',
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(200)
  token!: string;

  @ApiProperty({
    example: 'new-local-demo-password',
    format: 'password',
    minLength: 12,
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MinLength(12)
  @MaxLength(200)
  newPassword!: string;
}
