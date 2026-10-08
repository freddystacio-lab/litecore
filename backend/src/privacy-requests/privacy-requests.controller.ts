import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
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
import type { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { CreatePrivacyRequestDto } from './dto/create-privacy-request.dto';
import { ListPrivacyRequestsQueryDto } from './dto/list-privacy-requests-query.dto';
import { PrivacyRequestExportResponseDto } from './dto/privacy-request-export-response.dto';
import { PrivacyRequestIdParamDto } from './dto/privacy-request-id-param.dto';
import { PrivacyRequestResponseDto } from './dto/privacy-request-response.dto';
import { UpdatePrivacyRequestDto } from './dto/update-privacy-request.dto';
import {
  PrivacyRequestOperationContext,
  PrivacyRequestsService,
} from './privacy-requests.service';

@ApiTags('privacy-requests')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({
  description: 'Only ADMIN can manage privacy requests in the MVP.',
})
@Roles(UserRole.ADMIN)
@Controller('privacy-requests')
export class PrivacyRequestsController {
  constructor(
    private readonly privacyRequestsService: PrivacyRequestsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List internal privacy requests',
    description:
      'ADMIN-only MVP listing with status, type, customerId and search filters.',
  })
  @ApiOkResponse({ isArray: true, type: PrivacyRequestResponseDto })
  findAll(@Query() query: ListPrivacyRequestsQueryDto) {
    return this.privacyRequestsService.findAll(query);
  }

  @Get(':id/export')
  @ApiOperation({
    summary: 'Export personal data for a privacy request',
    description:
      'ADMIN-only JSON export linked to a customer. It is an operational export prepared technically and requires legal validation before formal delivery.',
  })
  @ApiParam({ name: 'id', description: 'Privacy request id.' })
  @ApiOkResponse({ type: PrivacyRequestExportResponseDto })
  @ApiBadRequestResponse({
    description: 'PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED.',
  })
  @ApiNotFoundResponse({ description: 'PRIVACY_REQUEST_NOT_FOUND.' })
  exportPersonalData(
    @Param() params: PrivacyRequestIdParamDto,
    @Req() request: RequestWithContext,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="privacy-request-${params.id}-export.json"`,
    );

    return this.privacyRequestsService.exportPersonalData(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get internal privacy request detail' })
  @ApiParam({ name: 'id', description: 'Privacy request id.' })
  @ApiOkResponse({ type: PrivacyRequestResponseDto })
  @ApiNotFoundResponse({ description: 'PRIVACY_REQUEST_NOT_FOUND.' })
  findOne(@Param() params: PrivacyRequestIdParamDto) {
    return this.privacyRequestsService.findOne(params.id);
  }

  @Post(':id/block-customer')
  @ApiOperation({
    summary: 'Block the linked customer for a privacy request',
    description:
      'ADMIN-only bloqueo operativo del cliente. It updates only the current customer master record and preserves historical records and snapshots.',
  })
  @ApiParam({ name: 'id', description: 'Privacy request id.' })
  @ApiOkResponse({ type: PrivacyRequestResponseDto })
  @ApiBadRequestResponse({
    description:
      'PRIVACY_REQUEST_CUSTOMER_REQUIRED, PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED or PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED.',
  })
  @ApiNotFoundResponse({
    description: 'PRIVACY_REQUEST_NOT_FOUND or related customer not found.',
  })
  @HttpCode(200)
  blockCustomer(
    @Param() params: PrivacyRequestIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.privacyRequestsService.blockCustomer(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post(':id/anonymize-customer')
  @ApiOperation({
    summary: 'Anonymize the linked customer master record',
    description:
      'ADMIN-only anonimizacion MVP del registro maestro. It minimizes the current customer fields and preserves IDs, relationships, historical records and snapshots.',
  })
  @ApiParam({ name: 'id', description: 'Privacy request id.' })
  @ApiOkResponse({ type: PrivacyRequestResponseDto })
  @ApiBadRequestResponse({
    description:
      'PRIVACY_REQUEST_CUSTOMER_REQUIRED or PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED.',
  })
  @ApiNotFoundResponse({
    description: 'PRIVACY_REQUEST_NOT_FOUND or related customer not found.',
  })
  @HttpCode(200)
  anonymizeCustomer(
    @Param() params: PrivacyRequestIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.privacyRequestsService.anonymizeCustomer(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post()
  @ApiOperation({
    summary: 'Create internal privacy request',
    description:
      'Creates a received privacy request record. It does not upload identity documents, export data, block data, anonymize data or send emails.',
  })
  @ApiCreatedResponse({ type: PrivacyRequestResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid or unexpected payload.' })
  @ApiNotFoundResponse({ description: 'Related customer not found.' })
  create(
    @Body() input: CreatePrivacyRequestDto,
    @Req() request: RequestWithContext,
  ) {
    return this.privacyRequestsService.create(
      input,
      this.toOperationContext(request),
    );
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update internal privacy request',
    description:
      'Updates status, operational due date, internal notes or internal resolution. COMPLETED and REJECTED require resolutionSummary.',
  })
  @ApiParam({ name: 'id', description: 'Privacy request id.' })
  @ApiOkResponse({ type: PrivacyRequestResponseDto })
  @ApiBadRequestResponse({
    description: 'Invalid transition, missing resolution or invalid payload.',
  })
  @ApiNotFoundResponse({ description: 'PRIVACY_REQUEST_NOT_FOUND.' })
  update(
    @Param() params: PrivacyRequestIdParamDto,
    @Body() input: UpdatePrivacyRequestDto,
    @Req() request: RequestWithContext,
  ) {
    return this.privacyRequestsService.update(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): PrivacyRequestOperationContext {
    return {
      requestId: getRequestId(request),
      ipAddress: request.ip,
      userAgent: this.getHeader(request, 'user-agent'),
      actorUserId: request.user?.id,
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
