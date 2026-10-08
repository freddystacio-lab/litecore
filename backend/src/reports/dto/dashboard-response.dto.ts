import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  AppointmentStatus,
  CashSessionStatus,
  NotificationCategory,
  NotificationSeverity,
  PaymentMethod,
  ProductUnitOfMeasure,
  WorkSessionStatus,
} from '@prisma/client';

export class DashboardRangeDto {
  @ApiProperty({ example: '2026-07-03T00:00:00.000Z', type: String })
  from!: Date;

  @ApiProperty({ example: '2026-07-04T00:00:00.000Z', type: String })
  to!: Date;

  @ApiProperty({ example: 'UTC' })
  timeZone!: string;

  @ApiProperty({ example: true })
  startInclusive!: boolean;

  @ApiProperty({ example: true })
  endExclusive!: boolean;
}

export class DashboardCashSessionDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ enum: CashSessionStatus, enumName: 'CashSessionStatus' })
  status!: CashSessionStatus;

  @ApiProperty({ format: 'date-time', type: String })
  openedAt!: Date;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  openedById!: string;

  @ApiPropertyOptional({ example: 125000, nullable: true })
  expectedCashCents!: number | null;
}

export class DashboardLastClosedCashSessionDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ enum: CashSessionStatus, enumName: 'CashSessionStatus' })
  status!: CashSessionStatus;

  @ApiProperty({ format: 'date-time', type: String })
  openedAt!: Date;

  @ApiPropertyOptional({ format: 'date-time', nullable: true, type: String })
  closedAt!: Date | null;

  @ApiPropertyOptional({ example: 0, nullable: true })
  differenceCents!: number | null;
}

export class DashboardCashDto {
  @ApiProperty({ enum: ['OPEN', 'CLOSED', 'NONE'] })
  status!: 'OPEN' | 'CLOSED' | 'NONE';

  @ApiPropertyOptional({ type: DashboardCashSessionDto, nullable: true })
  openSession!: DashboardCashSessionDto | null;

  @ApiPropertyOptional({ type: DashboardLastClosedCashSessionDto, nullable: true })
  lastClosedSession!: DashboardLastClosedCashSessionDto | null;
}

export class DashboardSalesDto {
  @ApiProperty({ example: 4 })
  confirmedCount!: number;

  @ApiProperty({ example: 480000 })
  confirmedTotalCents!: number;

  @ApiProperty({ example: 2 })
  pendingCount!: number;

  @ApiProperty({ example: 150000 })
  pendingBalanceCents!: number;
}

export class DashboardPaymentMethodTotalDto {
  @ApiProperty({ enum: PaymentMethod, enumName: 'PaymentMethod' })
  method!: PaymentMethod;

  @ApiProperty({ example: 3 })
  activeCount!: number;

  @ApiProperty({ example: 180000 })
  activeAmountCents!: number;
}

export class DashboardPaymentsDto {
  @ApiProperty({ example: 6 })
  activeCount!: number;

  @ApiProperty({ example: 620000 })
  activeTotalCents!: number;

  @ApiProperty({ isArray: true, type: DashboardPaymentMethodTotalDto })
  byMethod!: DashboardPaymentMethodTotalDto[];

  @ApiProperty({ example: 1 })
  voidedCount!: number;

  @ApiProperty({ example: 30000 })
  voidedTotalCents!: number;
}

export class DashboardInventoryProductDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'Antiparasitario 10 kg' })
  name!: string;

  @ApiPropertyOptional({ example: 'SKU-001', nullable: true })
  internalCode!: string | null;

  @ApiProperty({ example: '1.000' })
  currentStock!: string;

  @ApiProperty({ example: '2.000' })
  minimumStock!: string;

  @ApiProperty({ enum: ProductUnitOfMeasure, enumName: 'ProductUnitOfMeasure' })
  unitOfMeasure!: ProductUnitOfMeasure;
}

export class DashboardInventoryAdjustmentDto {
  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  id!: string;

  @ApiProperty({ example: 'cmabc12340000xyz9876abcd' })
  productId!: string;

  @ApiProperty({ example: 'Antiparasitario 10 kg' })
  productName!: string;

  @ApiProperty({ example: '2.000' })
  quantityDelta!: string;

  @ApiProperty({ format: 'date-time', type: String })
  occurredAt!: Date;
}

export class DashboardInventoryDto {
  @ApiProperty({ example: 3 })
  lowStockCount!: number;

  @ApiProperty({ example: 1 })
  outOfStockCount!: number;

  @ApiProperty({ example: 0 })
  negativeStockCount!: number;

  @ApiProperty({ isArray: true, type: DashboardInventoryProductDto })
  lowStockProducts!: DashboardInventoryProductDto[];

  @ApiProperty({ isArray: true, type: DashboardInventoryProductDto })
  outOfStockProducts!: DashboardInventoryProductDto[];

  @ApiProperty({ isArray: true, type: DashboardInventoryProductDto })
  negativeStockProducts!: DashboardInventoryProductDto[];

  @ApiProperty({ isArray: true, type: DashboardInventoryAdjustmentDto })
  recentAdjustments!: DashboardInventoryAdjustmentDto[];
}

export class DashboardAppointmentStatusCountDto {
  @ApiProperty({ enum: AppointmentStatus, enumName: 'AppointmentStatus' })
  status!: AppointmentStatus;

  @ApiProperty({ example: 5 })
  count!: number;
}

export class DashboardWorkSessionStatusCountDto {
  @ApiProperty({ enum: WorkSessionStatus, enumName: 'WorkSessionStatus' })
  status!: WorkSessionStatus;

  @ApiProperty({ example: 2 })
  count!: number;
}

export class DashboardOperationsDto {
  @ApiProperty({ isArray: true, type: DashboardAppointmentStatusCountDto })
  appointmentsByStatus!: DashboardAppointmentStatusCountDto[];

  @ApiProperty({ example: 2 })
  inProgressWorkSessions!: number;

  @ApiProperty({ isArray: true, type: DashboardWorkSessionStatusCountDto })
  closedWorkSessionsByStatus!: DashboardWorkSessionStatusCountDto[];
}

export class DashboardNotificationSeverityCountDto {
  @ApiProperty({ enum: NotificationSeverity, enumName: 'NotificationSeverity' })
  severity!: NotificationSeverity;

  @ApiProperty({ example: 3 })
  count!: number;
}

export class DashboardNotificationCategoryCountDto {
  @ApiProperty({ enum: NotificationCategory, enumName: 'NotificationCategory' })
  category!: NotificationCategory;

  @ApiProperty({ example: 2 })
  count!: number;
}

export class DashboardNotificationsDto {
  @ApiProperty({ example: 7 })
  unreadCount!: number;

  @ApiProperty({ isArray: true, type: DashboardNotificationSeverityCountDto })
  unreadActionableBySeverity!: DashboardNotificationSeverityCountDto[];

  @ApiProperty({ isArray: true, type: DashboardNotificationCategoryCountDto })
  unreadByCategory!: DashboardNotificationCategoryCountDto[];
}

export class DashboardResponseDto {
  @ApiProperty({ example: '2026-07-03' })
  businessDate!: string;

  @ApiProperty({ type: DashboardRangeDto })
  range!: DashboardRangeDto;

  @ApiProperty({ type: DashboardCashDto })
  cash!: DashboardCashDto;

  @ApiProperty({ type: DashboardSalesDto })
  sales!: DashboardSalesDto;

  @ApiProperty({ type: DashboardPaymentsDto })
  payments!: DashboardPaymentsDto;

  @ApiProperty({ type: DashboardInventoryDto })
  inventory!: DashboardInventoryDto;

  @ApiProperty({ type: DashboardOperationsDto })
  operations!: DashboardOperationsDto;

  @ApiProperty({ type: DashboardNotificationsDto })
  notifications!: DashboardNotificationsDto;

  @ApiProperty({ format: 'date-time', type: String })
  generatedAt!: Date;
}
