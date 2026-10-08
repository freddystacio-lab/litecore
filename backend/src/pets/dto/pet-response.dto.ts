import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PetSex } from '@prisma/client';
import { AttachmentResponseDto } from '../../attachments/dto/attachment-response.dto';

export class PetResponseDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  id!: string;

  @ApiProperty({
    example: 'Luna',
  })
  name!: string;

  @ApiProperty({
    example: 'Dog',
  })
  species!: string;

  @ApiPropertyOptional({
    example: 'Mestiza',
    nullable: true,
    type: String,
  })
  breed!: string | null;

  @ApiProperty({
    enum: PetSex,
    enumName: 'PetSex',
    example: PetSex.FEMALE,
  })
  sex!: PetSex;

  @ApiPropertyOptional({
    example: '2021-04-10T00:00:00.000Z',
    format: 'date-time',
    nullable: true,
    type: String,
  })
  birthDate!: Date | null;

  @ApiPropertyOptional({
    example: 12.4,
    nullable: true,
    type: Number,
  })
  weightKg!: number | null;

  @ApiPropertyOptional({
    example: 'Alergia leve informada por tutor.',
    nullable: true,
    type: String,
  })
  notes!: string | null;

  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  tutorId!: string;

  @ApiPropertyOptional({
    nullable: true,
    type: AttachmentResponseDto,
  })
  primaryPhoto!: AttachmentResponseDto | null;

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
