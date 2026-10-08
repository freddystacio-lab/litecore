import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ClinicalRecordResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    example: 'Control dental',
  })
  title!: string;

  @ApiProperty({
    example: 'Paciente estable durante la atencion.',
  })
  notes!: string;

  @ApiPropertyOptional({
    example: 'Gingivitis leve.',
    nullable: true,
    type: String,
  })
  diagnosis!: string | null;

  @ApiPropertyOptional({
    example: 'Limpieza dental y control en 6 meses.',
    nullable: true,
    type: String,
  })
  treatment!: string | null;

  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  petId!: string;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  createdById!: string | null;

  @ApiPropertyOptional({
    example: 'cmabc12340000xyz9876abcd',
    nullable: true,
    type: String,
  })
  workSessionId!: string | null;

  @ApiProperty({
    example: '2026-05-29T21:27:08.055Z',
    format: 'date-time',
    type: String,
  })
  createdAt!: Date;

  @ApiProperty({
    example: '2026-05-29T21:27:08.055Z',
    format: 'date-time',
    type: String,
  })
  updatedAt!: Date;
}
