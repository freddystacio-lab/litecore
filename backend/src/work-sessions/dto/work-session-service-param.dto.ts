import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class WorkSessionServiceParamDto {
  @ApiProperty({
    description: 'Identificador interno de la atencion.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;

  @ApiProperty({
    description: 'Identificador del servicio de catalogo realizado.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  serviceId!: string;
}
