import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { optionalTrimmedString } from './pet-field.transforms';

export class ListPetsQueryDto {
  @ApiPropertyOptional({
    description: 'Busca mascotas por nombre.',
    example: 'luna',
    maxLength: 100,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string | null;
}
