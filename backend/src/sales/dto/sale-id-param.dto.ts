import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class SaleIdParamDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @IsString()
  @MaxLength(64)
  id!: string;
}

export class SaleQuoteIdParamDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @IsString()
  @MaxLength(64)
  quoteId!: string;
}

export class SaleWorkSessionIdParamDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd', maxLength: 64 })
  @IsString()
  @MaxLength(64)
  workSessionId!: string;
}
