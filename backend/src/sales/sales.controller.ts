import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { RequiresBusinessModule } from '../business-settings/business-module.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { CreatePaymentDto } from '../payments/dto/create-payment.dto';
import { PaymentResponseDto } from '../payments/dto/payment-response.dto';
import { PaymentsService } from '../payments/payments.service';
import {
  CreateSaleDto,
  SaleReasonDto,
  UpdateSaleDiscountDto,
} from './dto/create-sale.dto';
import { ListSalesQueryDto } from './dto/list-sales-query.dto';
import {
  SaleIdParamDto,
  SaleQuoteIdParamDto,
  SaleWorkSessionIdParamDto,
} from './dto/sale-id-param.dto';
import {
  SaleDetailResponseDto,
  SaleSummaryResponseDto,
} from './dto/sale-response.dto';
import { SaleOperationContext, SalesService } from './sales.service';

@ApiTags('sales')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({
  description:
    'ADMIN can manage all sales. STAFF can manage operational own or assigned WorkSession sales; confirmed void is ADMIN-only.',
})
@Roles(UserRole.ADMIN, UserRole.STAFF)
@RequiresBusinessModule('sales')
@Controller('sales')
export class SalesController {
  constructor(
    private readonly salesService: SalesService,
    private readonly paymentsService: PaymentsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List sales',
    description:
      'Returns safe sale summaries. STAFF sees own sales and sales linked to assigned WorkSessions.',
  })
  @ApiOkResponse({
    description: 'Returns filtered sale summaries.',
    isArray: true,
    type: SaleSummaryResponseDto,
  })
  findAll(@Query() query: ListSalesQueryDto, @Req() request: RequestWithContext) {
    return this.salesService.findAll(query, this.toOperationContext(request));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one sale' })
  @ApiParam({ name: 'id', description: 'Sale id.' })
  @ApiOkResponse({
    description: 'Returns sale detail with item snapshots.',
    type: SaleDetailResponseDto,
  })
  @ApiNotFoundResponse({ description: 'SALE_NOT_FOUND.' })
  findOne(@Param() params: SaleIdParamDto, @Req() request: RequestWithContext) {
    return this.salesService.findOne(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post()
  @ApiOperation({
    summary: 'Create a direct sale',
    description:
      'Creates a DRAFT or PENDING direct sale. It copies catalog snapshots and does not move stock until confirm.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns the direct sale.',
    type: SaleDetailResponseDto,
  })
  @ApiBadRequestResponse({ description: 'VALIDATION_ERROR or SALE_REQUIRES_ITEMS.' })
  @ApiConflictResponse({
    description: 'Inactive catalog item, mismatched pet/tutor, or module disabled.',
  })
  create(@Body() input: CreateSaleDto, @Req() request: RequestWithContext) {
    return this.salesService.createDirect(
      input,
      this.toOperationContext(request),
    );
  }

  @Post('from-quote/:quoteId')
  @ApiOperation({
    summary: 'Create sale from accepted quote',
    description:
      'Copies QuoteItem snapshots to SaleItem. Products move stock only when the sale is confirmed.',
  })
  @ApiParam({ name: 'quoteId', description: 'Quote id.' })
  @ApiCreatedResponse({ type: SaleDetailResponseDto })
  @ApiNotFoundResponse({ description: 'QUOTE_NOT_FOUND.' })
  @ApiConflictResponse({
    description: 'QUOTE_NOT_ACCEPTED, SALE_SOURCE_ALREADY_USED or BUSINESS_MODULE_DISABLED.',
  })
  createFromQuote(
    @Param() params: SaleQuoteIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.salesService.createFromQuote(
      params.quoteId,
      this.toOperationContext(request),
    );
  }

  @Post('from-work-session/:workSessionId')
  @ApiOperation({
    summary: 'Create sale from completed WorkSession',
    description:
      'Copies performed services and used products. WorkSessionProduct lines keep ALREADY_MOVED and never create SALE_OUT.',
  })
  @ApiParam({ name: 'workSessionId', description: 'WorkSession id.' })
  @ApiCreatedResponse({ type: SaleDetailResponseDto })
  @ApiNotFoundResponse({ description: 'WORK_SESSION_NOT_FOUND.' })
  @ApiConflictResponse({
    description:
      'WORK_SESSION_NOT_COMPLETED, SALE_SOURCE_ALREADY_USED or BUSINESS_MODULE_DISABLED.',
  })
  createFromWorkSession(
    @Param() params: SaleWorkSessionIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.salesService.createFromWorkSession(
      params.workSessionId,
      this.toOperationContext(request),
    );
  }

  @Get(':id/payments')
  @ApiOperation({
    summary: 'List sale payments',
    description:
      'Returns received and voided payments for an accessible sale. Payments do not move stock.',
  })
  @ApiParam({ name: 'id', description: 'Sale id.' })
  @ApiOkResponse({
    description: 'Returns safe payment records for the sale.',
    isArray: true,
    type: PaymentResponseDto,
  })
  @ApiNotFoundResponse({ description: 'SALE_NOT_FOUND.' })
  listPayments(
    @Param() params: SaleIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.paymentsService.listForSale(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post(':id/payments')
  @ApiOperation({
    summary: 'Create sale payment',
    description:
      'Registers a payment or partial payment for PENDING or CONFIRMED sales. Overpayment is blocked and inventory is untouched.',
  })
  @ApiParam({ name: 'id', description: 'Sale id.' })
  @ApiCreatedResponse({
    description: 'Creates and returns the payment.',
    type: PaymentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'VALIDATION_ERROR or PAYMENT_CARD_DATA_FORBIDDEN.',
  })
  @ApiConflictResponse({
    description:
      'PAYMENT_OVERPAYMENT or PAYMENT_SALE_STATUS_NOT_ALLOWED.',
  })
  createPayment(
    @Param() params: SaleIdParamDto,
    @Body() input: CreatePaymentDto,
    @Req() request: RequestWithContext,
  ) {
    return this.paymentsService.createForSale(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Patch(':id/discount')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Change the discount of a sale',
    description:
      'ADMIN-only. Fixed discount for DRAFT or PENDING sales; recalculates totalCents = subtotalCents - discountCents.',
  })
  @ApiParam({ name: 'id', description: 'Sale id.' })
  @ApiOkResponse({ type: SaleDetailResponseDto })
  @ApiBadRequestResponse({
    description: 'VALIDATION_ERROR or SALE_DISCOUNT_EXCEEDS_SUBTOTAL.',
  })
  @ApiForbiddenResponse({ description: 'AUTH_ROLE_DENIED for STAFF.' })
  @ApiConflictResponse({
    description: 'SALE_NOT_EDITABLE or SALE_DISCOUNT_BELOW_PAID.',
  })
  updateDiscount(
    @Param() params: SaleIdParamDto,
    @Body() input: UpdateSaleDiscountDto,
    @Req() request: RequestWithContext,
  ) {
    return this.salesService.updateDiscount(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirm a sale',
    description:
      'Moves stock for PRODUCT items with SALE_MOVES_STOCK, controlsStock=true and enough stock. Pending sales do not reserve stock before this call.',
  })
  @ApiParam({ name: 'id', description: 'Sale id.' })
  @ApiOkResponse({ type: SaleDetailResponseDto })
  @ApiConflictResponse({
    description:
      'STOCK_NOT_ENOUGH, SALE_NOT_EDITABLE, SALE_ALREADY_CONFIRMED or BUSINESS_MODULE_DISABLED.',
  })
  confirm(@Param() params: SaleIdParamDto, @Req() request: RequestWithContext) {
    return this.salesService.confirm(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel a draft or pending sale',
    description: 'Cancels only DRAFT or PENDING sales and does not move stock.',
  })
  @ApiParam({ name: 'id', description: 'Sale id.' })
  @ApiOkResponse({ type: SaleDetailResponseDto })
  @ApiConflictResponse({ description: 'SALE_NOT_EDITABLE.' })
  cancel(
    @Param() params: SaleIdParamDto,
    @Body() input: SaleReasonDto,
    @Req() request: RequestWithContext,
  ) {
    return this.salesService.cancel(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Void a confirmed sale',
    description:
      'ADMIN-only. Voids a CONFIRMED sale and creates SALE_VOID movements only for items that created SALE_OUT.',
  })
  @ApiParam({ name: 'id', description: 'Sale id.' })
  @ApiOkResponse({ type: SaleDetailResponseDto })
  @ApiForbiddenResponse({ description: 'AUTH_ROLE_DENIED for STAFF.' })
  @ApiConflictResponse({ description: 'SALE_NOT_EDITABLE.' })
  void(
    @Param() params: SaleIdParamDto,
    @Body() input: SaleReasonDto,
    @Req() request: RequestWithContext,
  ) {
    return this.salesService.void(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): SaleOperationContext {
    return {
      requestId: getRequestId(request),
      ipAddress: request.ip,
      userAgent: this.getHeader(request, 'user-agent'),
      actorUserId: request.user?.id,
      actorRole: request.user?.role,
    };
  }

  private getHeader(
    request: RequestWithContext,
    name: string,
  ): string | undefined {
    const value = request.headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  }
}
