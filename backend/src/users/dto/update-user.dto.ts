import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  optionalBooleanValue,
  trimRequiredString,
} from './user-field.transforms';

export class UpdateUserDto {
  @ApiPropertyOptional({
    example: 'Dra. Camila Rojas',
    maxLength: 120,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({
    enum: UserRole,
    example: UserRole.STAFF,
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(UserRole)
  role?: UserRole;

  @ApiPropertyOptional({
    example: true,
  })
  @Transform(({ value }) => optionalBooleanValue(value))
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  active?: boolean;
}
