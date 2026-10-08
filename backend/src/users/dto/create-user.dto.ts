import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  normalizeRequiredEmail,
  optionalBooleanValue,
  trimRequiredString,
} from './user-field.transforms';

export class CreateUserDto {
  @ApiProperty({
    example: 'Dra. Camila Rojas',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    example: 'camila@vetlite.local',
    maxLength: 190,
  })
  @Transform(({ value }) => normalizeRequiredEmail(value))
  @IsEmail()
  @MaxLength(190)
  email!: string;

  @ApiProperty({
    enum: UserRole,
    example: UserRole.STAFF,
  })
  @IsEnum(UserRole)
  role!: UserRole;

  @ApiProperty({
    description:
      'Temporary password for MVP account creation. It is hashed with Argon2id and never returned or audited.',
    example: 'Temporal-123456!',
    minLength: 12,
    maxLength: 128,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  temporaryPassword!: string;

  @ApiPropertyOptional({
    default: true,
    example: true,
  })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
