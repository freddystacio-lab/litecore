import { OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { UpdateAppointmentDto } from '../../appointments/dto/update-appointment.dto';
import { optionalIdString } from '../../appointments/dto/appointment-field.transforms';

export class UpdateBookingDto extends OmitType(UpdateAppointmentDto, [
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
