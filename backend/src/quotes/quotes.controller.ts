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
import { GeneratedDocumentResponseDto } from '../documents/dto/document-response.dto';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { ListQuotesQueryDto } from './dto/list-quotes-query.dto';
import { QuoteIdParamDto } from './dto/quote-id-param.dto';
import {
  QuoteDetailResponseDto,
  QuoteSummaryResponseDto,
} from './dto/quote-response.dto';
import { UpdateQuoteDto } from './dto/update-quote.dto';
import { QuoteOperationContext, QuotesService } from './quotes.service';

@ApiTags('quotes')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token and authenticated actor are required.',
})
@ApiForbiddenResponse({
  description:
    'Only ADMIN and STAFF may use quotes. STAFF is limited to own or assigned WorkSession quotes.',
})
@Roles(UserRole.ADMIN, UserRole.STAFF)
@RequiresBusinessModule('quotes')
@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Get()
  @ApiOperation({
    summary: 'List quotes',
    description:
      'Returns safe quote summaries. STAFF only sees own quotes or quotes linked to assigned WorkSessions.',
  })
  @ApiOkResponse({
    description: 'Returns filtered quote summaries.',
    isArray: true,
    type: QuoteSummaryResponseDto,
  })
  findAll(@Query() query: ListQuotesQueryDto, @Req() request: RequestWithContext) {
    return this.quotesService.findAll(query, this.toOperationContext(request));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one quote' })
  @ApiParam({ name: 'id', description: 'Quote id.' })
  @ApiOkResponse({
    description: 'Returns the requested quote detail with item snapshots.',
    type: QuoteDetailResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Quote not found.' })
  findOne(@Param() params: QuoteIdParamDto, @Req() request: RequestWithContext) {
    return this.quotesService.findOne(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post(':id/documents')
  @ApiOperation({
    summary: 'Generate non-tax quote PDF',
    description:
      'Creates an immutable PDF snapshot for the quote. It is not a receipt, invoice, payment proof or tax document.',
  })
  @ApiParam({ name: 'id', description: 'Quote id.' })
  @ApiCreatedResponse({
    description: 'Generates and returns the quote PDF metadata.',
    type: GeneratedDocumentResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Quote not found.' })
  generateDocument(
    @Param() params: QuoteIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.quotesService.generateDocument(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Get(':id/documents')
  @ApiOperation({ summary: 'List non-tax quote PDFs' })
  @ApiParam({ name: 'id', description: 'Quote id.' })
  @ApiOkResponse({
    description: 'Returns generated PDF documents for this quote.',
    isArray: true,
    type: GeneratedDocumentResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Quote not found.' })
  listDocuments(
    @Param() params: QuoteIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.quotesService.listDocuments(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post()
  @ApiOperation({
    summary: 'Create standard quote',
    description:
      'Creates a DRAFT quote with creationMode STANDARD. Totals are calculated by the backend.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns the standard quote.',
    type: QuoteDetailResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid quote payload.' })
  @ApiConflictResponse({ description: 'Inactive service or numbering conflict.' })
  create(@Body() input: CreateQuoteDto, @Req() request: RequestWithContext) {
    return this.quotesService.createStandard(
      input,
      this.toOperationContext(request),
    );
  }

  @Post('quick')
  @ApiOperation({
    summary: 'Create quick quote',
    description:
      'Creates the same Quote entity as the standard flow, with creationMode QUICK.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns the quick quote.',
    type: QuoteDetailResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid quick quote payload.' })
  createQuick(
    @Body() input: CreateQuoteDto,
    @Req() request: RequestWithContext,
  ) {
    return this.quotesService.createQuick(
      input,
      this.toOperationContext(request),
    );
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a draft quote',
    description:
      'Only DRAFT quotes are editable. Status must be changed through explicit transition endpoints.',
  })
  @ApiParam({ name: 'id', description: 'Quote id.' })
  @ApiOkResponse({
    description: 'Updates and returns the DRAFT quote.',
    type: QuoteDetailResponseDto,
  })
  @ApiConflictResponse({ description: 'Quote is not editable.' })
  update(
    @Param() params: QuoteIdParamDto,
    @Body() input: UpdateQuoteDto,
    @Req() request: RequestWithContext,
  ) {
    return this.quotesService.update(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Post(':id/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a draft quote' })
  @ApiParam({ name: 'id', description: 'Quote id.' })
  @ApiOkResponse({ type: QuoteDetailResponseDto })
  @ApiConflictResponse({
    description: 'Only DRAFT quotes with at least one item can be sent.',
  })
  send(@Param() params: QuoteIdParamDto, @Req() request: RequestWithContext) {
    return this.quotesService.send(params.id, this.toOperationContext(request));
  }

  @Post(':id/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept a sent quote' })
  @ApiParam({ name: 'id', description: 'Quote id.' })
  @ApiOkResponse({ type: QuoteDetailResponseDto })
  @ApiConflictResponse({ description: 'Only SENT quotes can be accepted.' })
  accept(@Param() params: QuoteIdParamDto, @Req() request: RequestWithContext) {
    return this.quotesService.accept(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a sent quote' })
  @ApiParam({ name: 'id', description: 'Quote id.' })
  @ApiOkResponse({ type: QuoteDetailResponseDto })
  @ApiConflictResponse({ description: 'Only SENT quotes can be rejected.' })
  reject(@Param() params: QuoteIdParamDto, @Req() request: RequestWithContext) {
    return this.quotesService.reject(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a draft or sent quote' })
  @ApiParam({ name: 'id', description: 'Quote id.' })
  @ApiOkResponse({ type: QuoteDetailResponseDto })
  @ApiConflictResponse({ description: 'Only DRAFT or SENT quotes can be cancelled.' })
  cancel(@Param() params: QuoteIdParamDto, @Req() request: RequestWithContext) {
    return this.quotesService.cancel(
      params.id,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): QuoteOperationContext {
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
