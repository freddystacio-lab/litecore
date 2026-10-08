import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CashMovementType, CashSessionStatus, PaymentMethod } from '@prisma/client';

export class CashSessionSummaryResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ enum: CashSessionStatus, enumName: 'CashSessionStatus' })
  status!: CashSessionStatus;

  @ApiProperty({ example: 50000 })
  openingFloatCents!: number;

  @ApiProperty({ format: 'date-time', type: String })
  openedAt!: Date;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  openedById!: string;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  closedAt!: Date | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  closedById!: string | null;

  @ApiPropertyOptional({ nullable: true, type: Number })
  expectedCashCents!: number | null;

  @ApiPropertyOptional({ nullable: true, type: Number })
  countedCashCents!: number | null;

  @ApiPropertyOptional({ nullable: true, type: Number })
  differenceCents!: number | null;

  @ApiProperty({ example: false })
  hasOpeningNote!: boolean;

  @ApiProperty({ example: false })
  hasClosingNote!: boolean;

  @ApiProperty({ format: 'date-time', type: String })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time', type: String })
  updatedAt!: Date;
}

export class CashMovementResponseDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  cashSessionId!: string;

  @ApiProperty({ enum: CashMovementType, enumName: 'CashMovementType' })
  type!: CashMovementType;

  @ApiProperty({ example: 20000 })
  amountCents!: number;

  @ApiProperty({ example: 'Reposicion de sencillo.' })
  reason!: string;

  @ApiPropertyOptional({ nullable: true, type: String })
  notes!: string | null;

  @ApiProperty({ format: 'date-time', type: String })
  occurredAt!: Date;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  createdById!: string;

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

export class CashSessionDetailResponseDto extends CashSessionSummaryResponseDto {
  @ApiPropertyOptional({ nullable: true, type: String })
  openingNote!: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  closingNote!: string | null;

  @ApiProperty({ isArray: true, type: CashMovementResponseDto })
  movements!: CashMovementResponseDto[];
}

export class CashSessionPaymentSummaryDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  saleId!: string;

  @ApiProperty({ example: 'S-20260701-ABC123' })
  saleNumber!: string;

  @ApiProperty({ enum: PaymentMethod, enumName: 'PaymentMethod' })
  method!: PaymentMethod;

  @ApiProperty({ example: 50000 })
  amountCents!: number;

  @ApiProperty({ format: 'date-time', type: String })
  receivedAt!: Date;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  receivedById!: string;

  @ApiProperty({ example: false })
  isVoided!: boolean;
}

export class CashSessionMethodTotalDto {
  @ApiProperty({ enum: PaymentMethod, enumName: 'PaymentMethod' })
  method!: PaymentMethod;

  @ApiProperty({ example: 150000 })
  activeAmountCents!: number;

  @ApiProperty({ example: 1 })
  activeCount!: number;

  @ApiProperty({ example: 50000 })
  voidedAmountCents!: number;

  @ApiProperty({ example: 1 })
  voidedCount!: number;
}

export class CashSessionMovementTotalsDto {
  @ApiProperty({ example: 30000 })
  activeInCents!: number;

  @ApiProperty({ example: 10000 })
  activeOutCents!: number;

  @ApiProperty({ example: 20000 })
  netActiveCents!: number;

  @ApiProperty({ example: 5000 })
  voidedInCents!: number;

  @ApiProperty({ example: 1000 })
  voidedOutCents!: number;
}

export class CashSessionReportResponseDto extends CashSessionDetailResponseDto {
  @ApiProperty({ example: 50000 })
  cashPaymentsCents!: number;

  @ApiProperty({ example: 30000 })
  movementInCents!: number;

  @ApiProperty({ example: 10000 })
  movementOutCents!: number;

  @ApiProperty({ example: 120000 })
  currentExpectedCashCents!: number;

  @ApiProperty({ isArray: true, type: CashSessionMethodTotalDto })
  paymentMethodTotals!: CashSessionMethodTotalDto[];

  @ApiProperty({ type: CashSessionMovementTotalsDto })
  movementTotals!: CashSessionMovementTotalsDto;

  @ApiProperty({ isArray: true, type: CashSessionPaymentSummaryDto })
  payments!: CashSessionPaymentSummaryDto[];
}
