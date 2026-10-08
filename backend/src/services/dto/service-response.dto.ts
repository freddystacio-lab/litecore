import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ServiceResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    example: 'Consulta general',
  })
  name!: string;

  @ApiPropertyOptional({
    example: 'Revision general para paciente ambulatorio.',
    nullable: true,
    type: String,
  })
  description!: string | null;

  @ApiProperty({
    example: 30,
    minimum: 1,
  })
  durationMinutes!: number;

  @ApiPropertyOptional({
    description: 'Precio en centavos de la moneda configurada para el negocio.',
    example: 1800000,
    minimum: 0,
    nullable: true,
    type: Number,
  })
  priceCents!: number | null;

  @ApiProperty({
    example: true,
  })
  active!: boolean;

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
