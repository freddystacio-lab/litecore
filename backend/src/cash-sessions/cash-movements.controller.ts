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
import { CashSessionsService } from './cash-sessions.service';
import { CashMovementIdParamDto } from './dto/cash-session-id-param.dto';
import { VoidCashMovementDto } from './dto/cash-session-request.dto';
import { CashMovementResponseDto } from './dto/cash-session-response.dto';

@ApiTags('cash-movements')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({ description: 'Cash movement voiding is ADMIN-only.' })
@Roles(UserRole.ADMIN, UserRole.STAFF)
@RequiresBusinessModule('sales')
@Controller('cash-movements')
export class CashMovementsController {
  constructor(private readonly cashSessionsService: CashSessionsService) {}

  @Post(':id/void')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Void administrative cash movement',
    description:
      'ADMIN-only. Marks an active movement as voided while the cash session is still OPEN.',
  })
  @ApiParam({ name: 'id', description: 'Cash movement id.' })
  @ApiOkResponse({ type: CashMovementResponseDto })
  @ApiNotFoundResponse({ description: 'CASH_MOVEMENT_NOT_FOUND.' })
  @ApiConflictResponse({
    description: 'CASH_MOVEMENT_ALREADY_VOIDED or CASH_SESSION_CLOSED.',
  })
  void(
    @Param() params: CashMovementIdParamDto,
    @Body() input: VoidCashMovementDto,
    @Req() request: RequestWithContext,
  ) {
    return this.cashSessionsService.voidMovement(params.id, input, {
      requestId: getRequestId(request),
      ipAddress: request.ip,
      userAgent: this.getHeader(request, 'user-agent'),
      actorUserId: request.user?.id,
      actorRole: request.user?.role,
    });
  }

  private getHeader(
    request: RequestWithContext,
    name: string,
  ): string | undefined {
    const value = request.headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  }
}
