import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class UserIdParamDto {
  @ApiProperty({
    example: 'cmabc12340000xyz9876abcd',
  })
  @IsString()
  @IsNotEmpty()
  id!: string;
}
