import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class PaymentResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  saleId!: string;

  @ApiPropertyOptional({ example: 'cmabc12340000xyz9876abcd', nullable: true })
  cashSessionId!: string | null;

  @ApiProperty({ example: 500000 })
  amountCents!: number;

  @ApiProperty({ enum: PaymentMethod, enumName: 'PaymentMethod' })
  method!: PaymentMethod;

  @ApiPropertyOptional({ nullable: true, type: String })
  reference!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  notes!: string | null;

  @ApiProperty({ format: 'date-time', type: String })
  receivedAt!: Date;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  receivedById!: string;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  voidedAt!: Date | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  voidedById!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  voidReason!: string | null;

  @ApiProperty({ example: false })
  isVoided!: boolean;

  @ApiProperty({ format: 'date-time', type: String })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time', type: String })
  updatedAt!: Date;
}
