import { ApiProperty } from '@nestjs/swagger';

class PrivacyRequestExportExcludedItemDto {
  @ApiProperty({ example: 'customFieldValues' })
  section!: string;

  @ApiProperty({
    example:
      'Valores personalizados quedan fuera hasta contar con clasificacion de sensibilidad por campo.',
  })
  reason!: string;
}

export class PrivacyRequestExportResponseDto {
  @ApiProperty({ example: '1.0' })
  version!: string;

  @ApiProperty({ format: 'date-time', type: String })
  generatedAt!: string;

  @ApiProperty({ type: Object })
  privacyRequest!: Record<string, unknown>;

  @ApiProperty({ type: Object })
  subject!: Record<string, unknown>;

  @ApiProperty({ type: Object })
  context!: Record<string, unknown>;

  @ApiProperty({ type: Object })
  sections!: Record<string, unknown>;

  @ApiProperty({ isArray: true, type: PrivacyRequestExportExcludedItemDto })
  excluded!: PrivacyRequestExportExcludedItemDto[];
}
