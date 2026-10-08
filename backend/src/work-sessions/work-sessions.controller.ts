import {
  Body,
  Controller,
  Delete,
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
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { WorkSessionAppointmentIdParamDto } from './dto/appointment-id-param.dto';
import { AddWorkSessionServiceDto } from './dto/add-work-session-service.dto';
import { AddWorkSessionProductDto } from './dto/add-work-session-product.dto';
import { CancelWorkSessionDto } from './dto/cancel-work-session.dto';
import { CompleteWorkSessionDto } from './dto/complete-work-session.dto';
import { ListWorkSessionsQueryDto } from './dto/list-work-sessions-query.dto';
import { StartDirectWorkSessionDto } from './dto/start-direct-work-session.dto';
import { StartFromAppointmentDto } from './dto/start-from-appointment.dto';
import { WorkSessionIdParamDto } from './dto/work-session-id-param.dto';
import { WorkSessionProductParamDto } from './dto/work-session-product-param.dto';
import { WorkSessionServiceParamDto } from './dto/work-session-service-param.dto';
import { UpdateWorkSessionProductDto } from './dto/update-work-session-product.dto';
import { UpdateWorkSessionServiceDto } from './dto/update-work-session-service.dto';
import {
  WorkSessionDetailResponseDto,
  WorkSessionProductResponseDto,
  WorkSessionServiceResponseDto,
  WorkSessionSummaryResponseDto,
} from './dto/work-session-response.dto';
import {
  WorkSessionOperationContext,
  WorkSessionsService,
} from './work-sessions.service';

@ApiTags('work-sessions')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({
  description:
    'Only ADMIN and STAFF may use this module. STAFF cannot assign another professional or manage services for an unassigned attention.',
})
@Roles(UserRole.ADMIN, UserRole.STAFF)
@Controller('work-sessions')
export class WorkSessionsController {
  constructor(private readonly workSessionsService: WorkSessionsService) {}

  @Post('direct')
  @ApiOperation({
    summary: 'Start a direct attention',
    description:
      'Derives tutor and public snapshots from the selected pet and professional. Client-provided snapshots are rejected.',
  })
  @ApiCreatedResponse({
    description: 'Starts and returns the direct attention.',
    type: WorkSessionDetailResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid or unexpected payload.' })
  @ApiNotFoundResponse({ description: 'Pet or professional not found.' })
  @ApiConflictResponse({ description: 'Selected professional is inactive.' })
  startDirect(
    @Body() input: StartDirectWorkSessionDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.startDirect(
      input,
      this.toOperationContext(request),
    );
  }

  @Post('from-appointment/:appointmentId')
  @ApiOperation({
    summary: 'Start an attention from an appointment',
    description:
      'Accepts only SCHEDULED or CONFIRMED appointments and does not change the appointment status.',
  })
  @ApiParam({
    name: 'appointmentId',
    description: 'Appointment used as the attention source.',
  })
  @ApiCreatedResponse({
    description: 'Starts and returns the attention linked to the appointment.',
    type: WorkSessionDetailResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid or unexpected payload.' })
  @ApiNotFoundResponse({ description: 'Appointment or professional not found.' })
  @ApiConflictResponse({
    description:
      'Appointment status is invalid, appointment was already used, or professional is inactive.',
  })
  startFromAppointment(
    @Param() params: WorkSessionAppointmentIdParamDto,
    @Body() input: StartFromAppointmentDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.startFromAppointment(
      params.appointmentId,
      input,
      this.toOperationContext(request),
    );
  }

  @Get()
  @ApiOperation({
    summary: 'List attentions',
    description:
      'Returns safe operational summaries, ordered with in-progress attentions first.',
  })
  @ApiOkResponse({
    description: 'Returns filtered attention summaries without clinical content.',
    isArray: true,
    type: WorkSessionSummaryResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid date range or filter.' })
  findAll(@Query() query: ListWorkSessionsQueryDto) {
    return this.workSessionsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one attention',
    description:
      'Returns public relations, snapshots, safe service snapshots and counts. It excludes clinical notes, diagnosis and treatment.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested attention detail.',
    type: WorkSessionDetailResponseDto,
  })
  @ApiNotFoundResponse({ description: 'WorkSession not found.' })
  findOne(@Param() params: WorkSessionIdParamDto) {
    return this.workSessionsService.findOne(params.id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel an in-progress attention',
    description:
      'Derives the authenticated actor, historical actor name and close time in backend. It does not change the related appointment.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiOkResponse({
    description: 'Cancels and returns the authorized attention detail.',
    type: WorkSessionDetailResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Cancellation reason is invalid or payload has extra fields.',
  })
  @ApiConflictResponse({
    description: 'Only an IN_PROGRESS WorkSession can be cancelled.',
  })
  @ApiNotFoundResponse({ description: 'WorkSession not found.' })
  cancel(
    @Param() params: WorkSessionIdParamDto,
    @Body() input: CancelWorkSessionDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.cancel(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Complete an in-progress attention',
    description:
      'Creates or associates the principal ClinicalRecord in the same transaction, derives the authenticated actor and close time in backend, and marks a linked scheduled/confirmed appointment as COMPLETED when applicable.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiOkResponse({
    description:
      'Completes and returns the authorized attention detail without clinical content.',
    type: WorkSessionDetailResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Clinical payload is invalid, missing required notes for a new record, or belongs to another pet.',
  })
  @ApiConflictResponse({
    description:
      'Only an IN_PROGRESS WorkSession can be completed, and a WorkSession can have only one principal ClinicalRecord.',
  })
  @ApiNotFoundResponse({
    description: 'WorkSession or ClinicalRecord not found.',
  })
  complete(
    @Param() params: WorkSessionIdParamDto,
    @Body() input: CompleteWorkSessionDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.complete(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Get(':id/products')
  @ApiOperation({
    summary: 'List products used in an attention',
    description:
      'Returns historical product-use lines with safe snapshots and movement references.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiOkResponse({
    description: 'Returns products used by this attention.',
    isArray: true,
    type: WorkSessionProductResponseDto,
  })
  @ApiNotFoundResponse({ description: 'WorkSession not found.' })
  listProducts(@Param() params: WorkSessionIdParamDto) {
    return this.workSessionsService.listProducts(params.id);
  }

  @Post(':id/services')
  @ApiOperation({
    summary: 'Add a performed service to an in-progress attention',
    description:
      'Copies historical snapshots exclusively from an active catalog Service.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiCreatedResponse({
    description: 'Adds and returns the performed service.',
    type: WorkSessionServiceResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid quantity or unexpected snapshot field.',
  })
  @ApiConflictResponse({
    description:
      'WorkSession is not in progress, Service is inactive, or Service is already attached.',
  })
  @ApiNotFoundResponse({
    description: 'WorkSession or Service not found.',
  })
  addService(
    @Param() params: WorkSessionIdParamDto,
    @Body() input: AddWorkSessionServiceDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.addService(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Post(':id/products')
  @ApiOperation({
    summary: 'Add a product used in an in-progress attention',
    description:
      'Copies product snapshots. If the product controls stock, it creates a WORK_SESSION_USE inventory movement and updates stock in the same transaction.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiCreatedResponse({
    description: 'Adds and returns the product-use line.',
    type: WorkSessionProductResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid quantity or unexpected snapshot field.',
  })
  @ApiConflictResponse({
    description:
      'WorkSession is not in progress, Product is inactive or stock is insufficient.',
  })
  @ApiNotFoundResponse({
    description: 'WorkSession or Product not found.',
  })
  addProduct(
    @Param() params: WorkSessionIdParamDto,
    @Body() input: AddWorkSessionProductDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.addProduct(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Patch(':id/products/:workSessionProductId')
  @ApiOperation({
    summary: 'Correct used-product quantity',
    description:
      'Preserves history. If the product controls stock, it creates a movement for the quantity difference.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiParam({
    name: 'workSessionProductId',
    description: 'WorkSessionProduct id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns the product-use line.',
    type: WorkSessionProductResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid quantity or payload.' })
  @ApiConflictResponse({
    description: 'WorkSession is not in progress or line is already voided.',
  })
  @ApiNotFoundResponse({
    description: 'WorkSession or product-use line not found.',
  })
  updateProductQuantity(
    @Param() params: WorkSessionProductParamDto,
    @Body() input: UpdateWorkSessionProductDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.updateProductQuantity(
      params.id,
      params.workSessionProductId,
      input,
      this.toOperationContext(request),
    );
  }

  @Delete(':id/products/:workSessionProductId')
  @ApiOperation({
    summary: 'Void a product used in an attention',
    description:
      'Uses semantic deletion. It marks the line as voided and creates a stock reversal when the line moved inventory.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiParam({
    name: 'workSessionProductId',
    description: 'WorkSessionProduct id.',
  })
  @ApiOkResponse({
    description: 'Voids and returns the product-use line.',
    type: WorkSessionProductResponseDto,
  })
  @ApiConflictResponse({
    description: 'WorkSession is not in progress or line is already voided.',
  })
  @ApiNotFoundResponse({
    description: 'WorkSession or product-use line not found.',
  })
  voidProduct(
    @Param() params: WorkSessionProductParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.voidProduct(
      params.id,
      params.workSessionProductId,
      this.toOperationContext(request),
    );
  }

  @Patch(':id/services/:serviceId')
  @ApiOperation({
    summary: 'Update performed-service quantity',
    description:
      'Updates only quantity while preserving the historical snapshots.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiParam({
    name: 'serviceId',
    description: 'Catalog Service id attached to the WorkSession.',
  })
  @ApiOkResponse({
    description: 'Updates and returns the performed service.',
    type: WorkSessionServiceResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid quantity or payload.' })
  @ApiConflictResponse({
    description: 'WorkSession is not in progress.',
  })
  @ApiNotFoundResponse({
    description: 'WorkSession or attached Service not found.',
  })
  updateServiceQuantity(
    @Param() params: WorkSessionServiceParamDto,
    @Body() input: UpdateWorkSessionServiceDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.updateServiceQuantity(
      params.id,
      params.serviceId,
      input,
      this.toOperationContext(request),
    );
  }

  @Delete(':id/services/:serviceId')
  @ApiOperation({
    summary: 'Remove a performed service from an in-progress attention',
    description: 'Does not delete or modify the catalog Service.',
  })
  @ApiParam({
    name: 'id',
    description: 'WorkSession id.',
  })
  @ApiParam({
    name: 'serviceId',
    description: 'Catalog Service id attached to the WorkSession.',
  })
  @ApiOkResponse({
    description: 'Removes and returns the performed service.',
    type: WorkSessionServiceResponseDto,
  })
  @ApiConflictResponse({
    description: 'WorkSession is not in progress.',
  })
  @ApiNotFoundResponse({
    description: 'WorkSession or attached Service not found.',
  })
  removeService(
    @Param() params: WorkSessionServiceParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.workSessionsService.removeService(
      params.id,
      params.serviceId,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): WorkSessionOperationContext {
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
