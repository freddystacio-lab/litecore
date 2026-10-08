import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { optionalTrimmedString } from './tutor-field.transforms';

export class ListTutorsQueryDto {
  @ApiPropertyOptional({
    description: 'Busca tutores por nombre o apellido.',
    example: 'camila',
    maxLength: 100,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string | null;
}
