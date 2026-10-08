import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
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
import {
  CloseCashSessionDto,
  CreateCashMovementDto,
  OpenCashSessionDto,
} from './dto/cash-session-request.dto';
import {
  CashMovementResponseDto,
  CashSessionDetailResponseDto,
  CashSessionReportResponseDto,
  CashSessionSummaryResponseDto,
} from './dto/cash-session-response.dto';
import { CashSessionIdParamDto } from './dto/cash-session-id-param.dto';
import {
  CashSessionOperationContext,
  CashSessionsService,
} from './cash-sessions.service';

@ApiTags('cash-sessions')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({
  description:
    'ADMIN can mutate cash sessions. STAFF can read current/list/detail/report.',
})
@Roles(UserRole.ADMIN, UserRole.STAFF)
@RequiresBusinessModule('sales')
@Controller('cash-sessions')
export class CashSessionsController {
  constructor(private readonly cashSessionsService: CashSessionsService) {}

  @Get('current')
  @ApiOperation({
    summary: 'Get current open cash session',
    description: 'Returns the current OPEN cash session or null.',
  })
  @ApiOkResponse({ type: CashSessionSummaryResponseDto })
  current(@Req() request: RequestWithContext) {
    return this.cashSessionsService.current(this.toOperationContext(request));
  }

  @Get()
  @ApiOperation({ summary: 'List cash sessions' })
  @ApiOkResponse({
    isArray: true,
    type: CashSessionSummaryResponseDto,
  })
  findAll(@Req() request: RequestWithContext) {
    return this.cashSessionsService.findAll(this.toOperationContext(request));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get cash session detail' })
  @ApiParam({ name: 'id', description: 'Cash session id.' })
  @ApiOkResponse({ type: CashSessionDetailResponseDto })
  @ApiNotFoundResponse({ description: 'CASH_SESSION_NOT_FOUND.' })
  findOne(
    @Param() params: CashSessionIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.cashSessionsService.findOne(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Get(':id/report')
  @ApiOperation({
    summary: 'Get cash session report',
    description:
      'Returns payment totals by method, active/voided movements and expected cash.',
  })
  @ApiParam({ name: 'id', description: 'Cash session id.' })
  @ApiOkResponse({ type: CashSessionReportResponseDto })
  @ApiNotFoundResponse({ description: 'CASH_SESSION_NOT_FOUND.' })
  report(
    @Param() params: CashSessionIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.cashSessionsService.report(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post('open')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Open cash session',
    description:
      'ADMIN-only. Opens the single cash session for the business with an opening float.',
  })
  @ApiCreatedResponse({ type: CashSessionSummaryResponseDto })
  @ApiBadRequestResponse({ description: 'VALIDATION_ERROR.' })
  @ApiConflictResponse({ description: 'CASH_SESSION_ALREADY_OPEN.' })
  open(@Body() input: OpenCashSessionDto, @Req() request: RequestWithContext) {
    return this.cashSessionsService.open(
      input,
      this.toOperationContext(request),
    );
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Close cash session',
    description:
      'ADMIN-only. Calculates expected cash and terminally closes the cash session.',
  })
  @ApiParam({ name: 'id', description: 'Cash session id.' })
  @ApiOkResponse({ type: CashSessionReportResponseDto })
  @ApiBadRequestResponse({
    description: 'CASH_SESSION_CLOSING_NOTE_REQUIRED or VALIDATION_ERROR.',
  })
  @ApiConflictResponse({ description: 'CASH_SESSION_CLOSED.' })
  close(
    @Param() params: CashSessionIdParamDto,
    @Body() input: CloseCashSessionDto,
    @Req() request: RequestWithContext,
  ) {
    return this.cashSessionsService.close(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Post(':id/movements')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Create administrative cash movement',
    description:
      'ADMIN-only. Adds an administrative in/out movement to an OPEN cash session.',
  })
  @ApiParam({ name: 'id', description: 'Cash session id.' })
  @ApiCreatedResponse({ type: CashMovementResponseDto })
  @ApiConflictResponse({ description: 'CASH_SESSION_CLOSED.' })
  createMovement(
    @Param() params: CashSessionIdParamDto,
    @Body() input: CreateCashMovementDto,
    @Req() request: RequestWithContext,
  ) {
    return this.cashSessionsService.createMovement(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): CashSessionOperationContext {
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
