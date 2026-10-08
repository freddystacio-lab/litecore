import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimRequiredString } from './privacy-request-field.transforms';

export class PrivacyRequestIdParamDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;
}
