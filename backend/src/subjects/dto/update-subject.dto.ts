import { OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { UpdatePetDto } from '../../pets/dto/update-pet.dto';
import { optionalTrimmedString } from '../../pets/dto/pet-field.transforms';

export class UpdateSubjectDto extends OmitType(UpdatePetDto, [
  'tutorId',
] as const) {
  @Transform(({ value }) => optionalTrimmedString(value))
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  customerId?: string | null;

  @Transform(({ value }) => optionalTrimmedString(value))
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  tutorId?: string | null;
}
