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
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { SystemEventContext } from '../system-events/system-events.types';
import { AttachmentsService, MAX_ATTACHMENT_FILE_SIZE_BYTES } from './attachments.service';
import { UploadedAttachmentFile } from './attachments.types';
import { AttachmentEntityParamDto } from './dto/attachment-entity-param.dto';
import { AttachmentIdParamDto } from './dto/attachment-id-param.dto';
import { AttachmentResponseDto } from './dto/attachment-response.dto';
import { ListAttachmentsQueryDto } from './dto/list-attachments-query.dto';
import { PetPhotoParamDto } from './dto/pet-photo-param.dto';
import { UploadAttachmentDto } from './dto/upload-attachment.dto';

type AttachmentOperationContext = SystemEventContext & {
  actorUserId?: string;
};

const uploadInterceptor = FileInterceptor('file', {
  limits: {
    fileSize: MAX_ATTACHMENT_FILE_SIZE_BYTES,
  },
});

@ApiTags('attachments')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('attachments')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Get('entity/:entityType/:entityId')
  @ApiOperation({
    summary: 'List attachments for an entity',
  })
  @ApiParam({
    name: 'entityType',
    description: 'Entity type that owns the attachments.',
  })
  @ApiParam({
    name: 'entityId',
    description: 'Concrete business entity id.',
  })
  @ApiQuery({
    name: 'category',
    required: false,
    description: 'Optional attachment category filter.',
  })
  @ApiOkResponse({
    description: 'Returns attachments for the entity.',
    isArray: true,
    type: AttachmentResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Business entity not found.',
  })
  findByEntity(
    @Param() params: AttachmentEntityParamDto,
    @Query() query: ListAttachmentsQueryDto,
  ) {
    return this.attachmentsService.findByEntity(
      params.entityType,
      params.entityId,
      query.category,
    );
  }

  @Post('entity/:entityType/:entityId')
  @UseInterceptors(uploadInterceptor)
  @ApiOperation({
    summary: 'Upload an attachment for an entity',
    description:
      'MVP upload accepts validated JPEG, PNG, WebP, and PDF files up to 5 MB. PHOTO requires an image and the storage path is generated server-side.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'category'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        category: {
          type: 'string',
          example: 'PHOTO',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Stores metadata and returns the attachment.',
    type: AttachmentResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid file signature, mismatched content type, category, or unsupported future entity type.',
  })
  @ApiNotFoundResponse({
    description: 'Business entity not found.',
  })
  uploadForEntity(
    @Param() params: AttachmentEntityParamDto,
    @Body() body: UploadAttachmentDto,
    @UploadedFile() file: UploadedAttachmentFile | undefined,
    @Req() request: RequestWithContext,
  ) {
    return this.attachmentsService.uploadAttachment(
      {
        entityType: params.entityType,
        entityId: params.entityId,
        category: body.category,
        file,
      },
      this.toOperationContext(request),
    );
  }

  @Post('pets/:id/main-photo')
  @UseInterceptors(uploadInterceptor)
  @ApiOperation({
    summary: 'Upload pet primary photo',
    description:
      'Stores a JPEG, PNG, or WebP image as the primary photo for a pet.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Stores and marks the uploaded image as primary.',
    type: AttachmentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Missing, too large, or unsupported image file.',
  })
  @ApiNotFoundResponse({
    description: 'Pet not found.',
  })
  uploadPetPrimaryPhoto(
    @Param() params: PetPhotoParamDto,
    @UploadedFile() file: UploadedAttachmentFile | undefined,
    @Req() request: RequestWithContext,
  ) {
    return this.attachmentsService.uploadPetPrimaryPhoto(
      params.id,
      file,
      this.toOperationContext(request),
    );
  }

  @Patch(':id/primary')
  @ApiOperation({
    summary: 'Mark attachment as primary',
    description:
      'Marks a visual PHOTO attachment as primary for its entity, unmarking other primary photos in the same group.',
  })
  @ApiOkResponse({
    description: 'Returns the attachment marked as primary.',
    type: AttachmentResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Attachment not found.',
  })
  markPrimary(
    @Param() params: AttachmentIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.attachmentsService.markPrimary(
      params.id,
      this.toOperationContext(request),
    );
  }

  @Get(':id/file')
  @ApiOperation({
    summary: 'Get attachment file',
    description:
      'Streams the stored file after authentication without exposing the local storage path.',
  })
  @ApiOkResponse({
    description: 'Returns binary file content.',
  })
  @ApiNotFoundResponse({
    description: 'Attachment or local file not found.',
  })
  async getFile(
    @Param() params: AttachmentIdParamDto,
    @Res() response: Response,
  ): Promise<void> {
    const fileRead = await this.attachmentsService.getFileRead(params.id);

    response.setHeader('Content-Type', fileRead.attachment.mimeType);
    response.setHeader('Content-Length', String(fileRead.sizeBytes));
    response.setHeader(
      'Content-Disposition',
      this.buildInlineDisposition(fileRead.attachment.fileName),
    );
    response.setHeader('Cache-Control', 'private, max-age=300');

    fileRead.stream.pipe(response);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete attachment',
    description:
      'Deletes attachment metadata and removes the local file when it exists.',
  })
  @ApiOkResponse({
    description: 'Returns the deleted attachment metadata.',
    type: AttachmentResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Attachment not found.',
  })
  remove(
    @Param() params: AttachmentIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.attachmentsService.remove(
      params.id,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): AttachmentOperationContext {
    return {
      requestId: getRequestId(request),
      ipAddress: request.ip,
      userAgent: this.getHeader(request, 'user-agent'),
      actorUserId: request.user?.id,
    };
  }

  private buildInlineDisposition(fileName: string): string {
    const safeFileName = fileName.replace(/["\\\r\n]/g, '_');
    return `inline; filename="${safeFileName}"`;
  }

  private getHeader(
    request: RequestWithContext,
    name: string,
  ): string | undefined {
    const value = request.headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  }
}
