import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimRequiredString } from './document-field.transforms';

export class DocumentIdParamDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;
}
