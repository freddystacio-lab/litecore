import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class WorkSessionAppointmentIdParamDto {
  @ApiProperty({
    description: 'Identificador de la cita que origina la atencion.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  appointmentId!: string;
}
