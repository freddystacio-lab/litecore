import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength } from 'class-validator';
import { normalizedEmailString } from './auth-field.transforms';

export class PasswordResetRequestDto {
  @ApiProperty({
    example: 'admin@vetlite.local',
    maxLength: 254,
  })
  @Transform(({ value }) => normalizedEmailString(value))
  @IsString()
  @IsEmail()
  @MaxLength(254)
  email!: string;
}
