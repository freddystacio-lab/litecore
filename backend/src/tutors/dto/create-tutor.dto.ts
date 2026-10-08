import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  optionalEmailString,
  optionalTrimmedString,
  trimRequiredString,
} from './tutor-field.transforms';

export class CreateTutorDto {
  @ApiProperty({
    example: 'Freddy',
    maxLength: 80,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  firstName!: string;

  @ApiProperty({
    example: 'Rukai',
    maxLength: 80,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  lastName!: string;

  @ApiProperty({
    example: '+56912345678',
    maxLength: 40,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  phone!: string;

  @ApiPropertyOptional({
    example: 'freddy@example.com',
    maxLength: 254,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalEmailString(value))
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string | null;

  @ApiPropertyOptional({
    example: 'Av. Providencia 1234, Santiago',
    maxLength: 200,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string | null;

  @ApiPropertyOptional({
    example: 'Prefiere contacto por WhatsApp.',
    maxLength: 1000,
    nullable: true,
    type: String,
  })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
