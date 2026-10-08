import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class PaymentIdParamDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @IsString()
  @MaxLength(64)
  id!: string;
}
