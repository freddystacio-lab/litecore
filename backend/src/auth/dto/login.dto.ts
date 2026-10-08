import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { normalizedEmailString } from './auth-field.transforms';

export class LoginDto {
  @ApiProperty({
    example: 'admin@vetlite.local',
    maxLength: 254,
  })
  @Transform(({ value }) => normalizedEmailString(value))
  @IsString()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({
    example: 'local-demo-password',
    format: 'password',
    maxLength: 200,
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(200)
  password!: string;
}
