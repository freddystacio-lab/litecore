import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Response } from 'express';
import { UploadedAttachmentFile } from '../attachments/attachments.types';
import { Roles } from '../auth/decorators/roles.decorator';
import { RequiresBusinessModule } from '../business-settings/business-module.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { SystemEventContext } from '../system-events/system-events.types';
import { DocumentsService } from './documents.service';
import { CreateDocumentTemplateDto } from './dto/create-document-template.dto';
import { DocumentEntityParamDto } from './dto/document-entity-param.dto';
import { DocumentIdParamDto } from './dto/document-id-param.dto';
import {
  DocumentTemplateResponseDto,
  GeneratedDocumentResponseDto,
} from './dto/document-response.dto';
import { GenerateDocumentDto } from './dto/generate-document.dto';
import { ListDocumentTemplatesQueryDto } from './dto/list-document-templates-query.dto';
import { UpdateDocumentTemplateDto } from './dto/update-document-template.dto';

type DocumentOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

const backgroundUploadInterceptor = FileInterceptor('file', {
  limits: { fileSize: 5 * 1024 * 1024 },
});

@ApiTags('documents')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@ApiConflictResponse({
  description: 'The documents business module is disabled.',
})
@Controller('documents')
@RequiresBusinessModule('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get('templates')
  @ApiOperation({ summary: 'List reusable document templates' })
  @ApiOkResponse({ isArray: true, type: DocumentTemplateResponseDto })
  findAllTemplates(@Query() query: ListDocumentTemplatesQueryDto) {
    return this.documentsService.findAllTemplates(query);
  }

  @Get('templates/:id')
  @ApiOperation({ summary: 'Get one document template' })
  @ApiOkResponse({ type: DocumentTemplateResponseDto })
  @ApiNotFoundResponse({ description: 'Document template not found.' })
  findOneTemplate(@Param() params: DocumentIdParamDto) {
    return this.documentsService.findOneTemplate(params.id);
  }

  @Post('templates')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Create document template',
    description:
      'ADMIN-only. Accepts a structured definition and rejects variables outside the explicit allowlist.',
  })
  @ApiCreatedResponse({ type: DocumentTemplateResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid definition or variable.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  createTemplate(
    @Body() input: CreateDocumentTemplateDto,
    @Req() request: RequestWithContext,
  ) {
    return this.documentsService.createTemplate(
      input,
      this.toOperationContext(request),
    );
  }

  @Patch('templates/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update document template' })
  @ApiOkResponse({ type: DocumentTemplateResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid update or variable.' })
  @ApiNotFoundResponse({ description: 'Document template not found.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  updateTemplate(
    @Param() params: DocumentIdParamDto,
    @Body() input: UpdateDocumentTemplateDto,
    @Req() request: RequestWithContext,
  ) {
    return this.documentsService.updateTemplate(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Delete('templates/:id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Deactivate document template',
    description: 'ADMIN-only logical delete. Existing generated documents remain immutable.',
  })
  @ApiOkResponse({ type: DocumentTemplateResponseDto })
  @ApiNotFoundResponse({ description: 'Document template not found.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  deactivateTemplate(
    @Param() params: DocumentIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.documentsService.deactivateTemplate(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post('templates/:id/background')
  @Roles(UserRole.ADMIN)
  @UseInterceptors(backgroundUploadInterceptor)
  @ApiOperation({
    summary: 'Upload safe template background',
    description: 'ADMIN-only. Accepts validated JPEG or PNG, never base64.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ type: DocumentTemplateResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid background file.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  uploadTemplateBackground(
    @Param() params: DocumentIdParamDto,
    @UploadedFile() file: UploadedAttachmentFile | undefined,
    @Req() request: RequestWithContext,
  ) {
    return this.documentsService.uploadTemplateBackground(
      params.id,
      file,
      this.toOperationContext(request),
    );
  }

  @Delete('templates/:id/background')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Remove template background' })
  @ApiOkResponse({ type: DocumentTemplateResponseDto })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  removeTemplateBackground(
    @Param() params: DocumentIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.documentsService.removeTemplateBackground(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Post('generate')
  @ApiOperation({
    summary: 'Generate immutable PDF document from a template',
    description:
      'The first supported structured case is a VET PRESCRIPTION associated with a SUBJECT/PET and optionally a SUBJECT_RECORD/CLINICAL_RECORD.',
  })
  @ApiCreatedResponse({ type: GeneratedDocumentResponseDto })
  @ApiBadRequestResponse({
    description: 'Inactive template, unsupported type, invalid relation, or invalid input.',
  })
  @ApiNotFoundResponse({ description: 'Template or related entity not found.' })
  generate(
    @Body() input: GenerateDocumentDto,
    @Req() request: RequestWithContext,
  ) {
    return this.documentsService.generate(input, this.toOperationContext(request));
  }

  @Get('entity/:entityType/:entityId')
  @ApiOperation({ summary: 'List generated documents by business entity' })
  @ApiOkResponse({ isArray: true, type: GeneratedDocumentResponseDto })
  @ApiNotFoundResponse({ description: 'Business entity not found.' })
  findByEntity(
    @Param() params: DocumentEntityParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.documentsService.findByEntity(
      params.entityType,
      params.entityId,
      this.toOperationContext(request),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get generated document metadata' })
  @ApiOkResponse({ type: GeneratedDocumentResponseDto })
  @ApiNotFoundResponse({ description: 'Generated document not found.' })
  findOneGenerated(
    @Param() params: DocumentIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.documentsService.findOneGenerated(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Get(':id/file')
  @ApiOperation({
    summary: 'Download generated PDF',
    description: 'Protected binary endpoint that does not expose storageKey or local paths.',
  })
  @ApiOkResponse({ description: 'Returns application/pdf content.' })
  @ApiNotFoundResponse({ description: 'Generated document or PDF not found.' })
  async getFile(
    @Param() params: DocumentIdParamDto,
    @Req() request: RequestWithContext,
    @Res() response: Response,
  ): Promise<void> {
    const fileRead = await this.documentsService.getFileRead(
      params.id,
      this.toOperationContext(request),
    );
    const safeFileName = fileRead.attachment.fileName.replace(/["\\\r\n]/g, '_');

    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader('Content-Length', String(fileRead.sizeBytes));
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeFileName}"`,
    );
    response.setHeader('Cache-Control', 'private, no-store');
    fileRead.stream.pipe(response);
  }

  private toOperationContext(request: RequestWithContext): DocumentOperationContext {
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
