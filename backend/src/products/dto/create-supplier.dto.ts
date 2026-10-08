import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  optionalBooleanValue,
  optionalTrimmedString,
  trimRequiredString,
} from './product-field.transforms';

export class CreateSupplierDto {
  @ApiProperty({ example: 'Proveedor Vet', maxLength: 180 })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  name!: string;

  @ApiPropertyOptional({ example: 'Ana Perez', maxLength: 120, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(120)
  contactName?: string | null;

  @ApiPropertyOptional({ example: '+56911111111', maxLength: 40, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string | null;

  @ApiPropertyOptional({ example: 'compras@example.com', maxLength: 254, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string | null;

  @ApiPropertyOptional({ example: 'Entrega los martes.', maxLength: 1000, nullable: true })
  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;

  @ApiPropertyOptional({ example: true, default: true })
  @Transform(({ value }) => optionalBooleanValue(value))
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

