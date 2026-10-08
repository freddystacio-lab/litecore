import { Body, Controller, HttpCode, HttpStatus, Param, Post, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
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
import { VoidPaymentDto } from './dto/create-payment.dto';
import { PaymentIdParamDto } from './dto/payment-id-param.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';
import { PaymentOperationContext, PaymentsService } from './payments.service';

@ApiTags('payments')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({
  description: 'Payment voiding is ADMIN-only.',
})
@Roles(UserRole.ADMIN, UserRole.STAFF)
@RequiresBusinessModule('sales')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Void a payment',
    description:
      'ADMIN-only. Marks a payment as voided with a required reason; it is never deleted and sale balance is derived from active payments.',
  })
  @ApiParam({ name: 'id', description: 'Payment id.' })
  @ApiOkResponse({ type: PaymentResponseDto })
  @ApiNotFoundResponse({ description: 'PAYMENT_NOT_FOUND.' })
  @ApiConflictResponse({ description: 'PAYMENT_ALREADY_VOIDED.' })
  void(
    @Param() params: PaymentIdParamDto,
    @Body() input: VoidPaymentDto,
    @Req() request: RequestWithContext,
  ) {
    return this.paymentsService.voidPayment(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): PaymentOperationContext {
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
