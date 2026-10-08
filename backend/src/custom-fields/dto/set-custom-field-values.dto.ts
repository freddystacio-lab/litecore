import { ApiProperty } from '@nestjs/swagger';
import { IsObject } from 'class-validator';

export class SetCustomFieldValuesDto {
  @ApiProperty({
    additionalProperties: {
      oneOf: [
        { type: 'string' },
        { type: 'number' },
        { type: 'boolean' },
        { nullable: true },
      ],
    },
    description:
      'Map of custom field key to value. Omitted optional active fields are cleared because PUT replaces the active value set.',
    example: {
      microchip_number: 'CHIP-123',
      sterilized: true,
    },
    type: 'object',
  })
  @IsObject()
  values!: Record<string, unknown>;
}
