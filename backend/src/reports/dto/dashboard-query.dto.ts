import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, Matches } from 'class-validator';

function optionalTrimmedDate(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  return String(value).trim();
}

export class DashboardQueryDto {
  @ApiPropertyOptional({
    description:
      'Business date in YYYY-MM-DD. MVP uses the server UTC day: start inclusive, end exclusive.',
    example: '2026-07-03',
  })
  @Transform(({ value }) => optionalTrimmedDate(value))
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;
}
