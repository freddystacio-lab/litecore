import { OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { CreateClinicalRecordDto } from '../../clinical-records/dto/create-clinical-record.dto';
import { optionalIdString } from '../../clinical-records/dto/clinical-record-field.transforms';

export class CreateSubjectRecordDto extends OmitType(CreateClinicalRecordDto, [
  'petId',
] as const) {
  @Transform(({ value }) => optionalIdString(value))
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  subjectId?: string | null;

  @Transform(({ value }) => optionalIdString(value))
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  petId?: string | null;
}
