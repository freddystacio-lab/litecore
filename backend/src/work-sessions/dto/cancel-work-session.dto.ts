import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimRequiredString } from './work-session-field.transforms';

export class CancelWorkSessionDto {
  @ApiProperty({
    description:
      'Motivo historico obligatorio de cancelacion. Se recorta y nunca se copia completo a auditoria.',
    example: 'El tutor solicito detener la atencion.',
    maxLength: 500,
  })
  @Transform(({ value }) => trimRequiredString(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  cancellationReason!: string;
}
