import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class TutorIdParamDto {
  @ApiProperty({
    description: 'Identificador interno del tutor.',
    example: 'cmabc12340000xyz9876abcd',
    maxLength: 64,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  id!: string;
}
