import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  AttachmentCategory,
  AttachmentEntityType,
  Prisma,
} from '@prisma/client';
import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { mkdir, readFile, stat, unlink, writeFile } from 'fs/promises';
import * as path from 'path';
import type sharpFactory from 'sharp';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { UploadedAttachmentFile } from './attachments.types';

const sharp: typeof sharpFactory = require('sharp') as typeof sharpFactory;

export const MAX_ATTACHMENT_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_ATTACHMENT_IMAGE_PIXELS = 40_000_000;

const attachmentSelect = {
  id: true,
  entityType: true,
  entityId: true,
  category: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  storageKey: true,
  isPrimary: true,
  createdAt: true,
} satisfies Prisma.AttachmentSelect;

type AllowedFileType = {
  extension: string;
  isVisual: boolean;
  matches: (buffer: Buffer) => boolean;
  mimeType: string;
};

const allowedFileTypes: AllowedFileType[] = [
  {
    extension: '.jpg',
    isVisual: true,
    matches: (buffer) =>
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
    mimeType: 'image/jpeg',
  },
  {
    extension: '.png',
    isVisual: true,
    matches: (buffer) =>
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    mimeType: 'image/png',
  },
  {
    extension: '.webp',
    isVisual: true,
    matches: (buffer) =>
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP',
    mimeType: 'image/webp',
  },
  {
    extension: '.pdf',
    isVisual: false,
    matches: (buffer) =>
      buffer.length >= 5 &&
      buffer.subarray(0, 5).toString('ascii') === '%PDF-',
    mimeType: 'application/pdf',
  },
];

const entityTypeToSystemEventEntityType: Record<AttachmentEntityType, string> =
  {
    [AttachmentEntityType.TUTOR]: 'Tutor',
    [AttachmentEntityType.CUSTOMER]: 'Tutor',
    [AttachmentEntityType.PET]: 'Pet',
    [AttachmentEntityType.SUBJECT]: 'Pet',
    [AttachmentEntityType.APPOINTMENT]: 'Appointment',
    [AttachmentEntityType.BOOKING]: 'Appointment',
    [AttachmentEntityType.SERVICE]: 'Service',
    [AttachmentEntityType.CLINICAL_RECORD]: 'ClinicalRecord',
    [AttachmentEntityType.SUBJECT_RECORD]: 'ClinicalRecord',
    [AttachmentEntityType.REMINDER]: 'Reminder',
    [AttachmentEntityType.DOCUMENT_TEMPLATE]: 'DocumentTemplate',
    [AttachmentEntityType.PRESCRIPTION]: 'Prescription',
    [AttachmentEntityType.CONSENT]: 'Consent',
    [AttachmentEntityType.EXAM]: 'Exam',
    [AttachmentEntityType.DOCUMENT]: 'Document',
    [AttachmentEntityType.WORK_SESSION]: 'WorkSession',
  };

const entityTypeToActivityLogEntityType: Record<
  AttachmentEntityType,
  ActivityLogEntityType
> = {
  [AttachmentEntityType.TUTOR]: ActivityLogEntityType.TUTOR,
  [AttachmentEntityType.CUSTOMER]: ActivityLogEntityType.CUSTOMER,
  [AttachmentEntityType.PET]: ActivityLogEntityType.PET,
  [AttachmentEntityType.SUBJECT]: ActivityLogEntityType.SUBJECT,
  [AttachmentEntityType.APPOINTMENT]: ActivityLogEntityType.APPOINTMENT,
  [AttachmentEntityType.BOOKING]: ActivityLogEntityType.BOOKING,
  [AttachmentEntityType.SERVICE]: ActivityLogEntityType.SERVICE,
  [AttachmentEntityType.CLINICAL_RECORD]: ActivityLogEntityType.CLINICAL_RECORD,
  [AttachmentEntityType.SUBJECT_RECORD]: ActivityLogEntityType.SUBJECT_RECORD,
  [AttachmentEntityType.REMINDER]: ActivityLogEntityType.REMINDER,
  [AttachmentEntityType.DOCUMENT_TEMPLATE]: ActivityLogEntityType.DOCUMENT,
  [AttachmentEntityType.PRESCRIPTION]: ActivityLogEntityType.PRESCRIPTION,
  [AttachmentEntityType.CONSENT]: ActivityLogEntityType.CONSENT,
  [AttachmentEntityType.EXAM]: ActivityLogEntityType.EXAM,
  [AttachmentEntityType.DOCUMENT]: ActivityLogEntityType.DOCUMENT,
  [AttachmentEntityType.WORK_SESSION]: ActivityLogEntityType.WORK_SESSION,
};

type AttachmentEntity = Prisma.AttachmentGetPayload<{
  select: typeof attachmentSelect;
}>;

export type AttachmentResponse = Omit<AttachmentEntity, 'storageKey'> & {
  fileUrl: string;
};

type AttachmentOperationContext = SystemEventContext & {
  actorUserId?: string;
};

type UploadAttachmentInput = {
  entityType: AttachmentEntityType;
  entityId: string;
  category: AttachmentCategory;
  file: UploadedAttachmentFile | undefined;
  isPrimary?: boolean;
};

export type AttachmentFileRead = {
  attachment: AttachmentEntity;
  absolutePath: string;
  sizeBytes: number;
  stream: ReturnType<typeof createReadStream>;
};

@Injectable()
export class AttachmentsService {
  private readonly logger = new Logger(AttachmentsService.name);
  private readonly uploadsRoot = path.resolve(__dirname, '..', '..', 'uploads');

  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async findByEntity(
    entityType: AttachmentEntityType,
    entityId: string,
    category?: AttachmentCategory,
  ): Promise<AttachmentResponse[]> {
    await this.ensureBusinessEntityExists(entityType, entityId);

    const attachments = await this.prisma.attachment.findMany({
      where: {
        entityType: {
          in: this.compatibleEntityTypes(entityType),
        },
        entityId,
        category,
      },
      select: attachmentSelect,
      orderBy: [
        {
          isPrimary: 'desc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });

    return attachments.map((attachment) => this.toResponse(attachment));
  }

  async uploadAttachment(
    input: UploadAttachmentInput,
    context?: AttachmentOperationContext,
  ): Promise<AttachmentResponse> {
    return this.uploadAttachmentInternal(input, context);
  }

  async uploadTemplateBackground(
    templateId: string,
    file: UploadedAttachmentFile | undefined,
    context?: AttachmentOperationContext,
  ): Promise<AttachmentResponse> {
    await this.ensureDocumentTemplateExists(templateId);

    if (file && !['image/jpeg', 'image/png'].includes(file.mimetype)) {
      throw new BadRequestException({
        code: 'DOCUMENT_TEMPLATE_BACKGROUND_TYPE_NOT_ALLOWED',
        message: 'Template background must be a valid JPEG or PNG image.',
      });
    }

    return this.uploadAttachmentInternal(
      {
        entityType: AttachmentEntityType.DOCUMENT_TEMPLATE,
        entityId: templateId,
        category: AttachmentCategory.PHOTO,
        file,
        isPrimary: true,
      },
      context,
      true,
    );
  }

  async storeGeneratedPdf(
    documentId: string,
    category: AttachmentCategory,
    fileName: string,
    buffer: Buffer,
    context?: AttachmentOperationContext,
  ): Promise<AttachmentResponse> {
    await this.ensureGeneratedDocumentExists(documentId);

    return this.uploadAttachmentInternal(
      {
        entityType: AttachmentEntityType.DOCUMENT,
        entityId: documentId,
        category,
        file: {
          originalname: fileName,
          mimetype: 'application/pdf',
          size: buffer.length,
          buffer,
        },
      },
      context,
      true,
    );
  }

  private async uploadAttachmentInternal(
    input: UploadAttachmentInput,
    context?: AttachmentOperationContext,
    allowManagedDocumentEntity = false,
  ): Promise<AttachmentResponse> {
    if (!allowManagedDocumentEntity) {
      await this.ensureBusinessEntityExists(input.entityType, input.entityId);
    }

    const preparedFile = await this.validateFile(input.file, input.category);
    const storageKey = await this.writeFile(input.file!, preparedFile.extension);

    try {
      const attachment = await this.prisma.$transaction(async (transaction) => {
        if (input.isPrimary) {
          await transaction.attachment.updateMany({
            where: {
              entityType: {
                in: this.compatibleEntityTypes(input.entityType),
              },
              entityId: input.entityId,
              category: input.category,
              isPrimary: true,
            },
            data: {
              isPrimary: false,
            },
          });
        }

        return transaction.attachment.create({
          data: {
            entityType: input.entityType,
            entityId: input.entityId,
            category: input.category,
            fileName: preparedFile.fileName,
            mimeType: preparedFile.mimeType,
            sizeBytes: input.file!.size,
            storageKey,
            isPrimary: input.isPrimary ?? false,
          },
          select: attachmentSelect,
        });
      });

      await this.recordAttachmentAudit('attachment.uploaded', attachment, context);
      await this.recordAttachmentActivity(
        this.getUploadActivityAction(attachment),
        attachment,
        context,
      );

      return this.toResponse(attachment);
    } catch (error) {
      await this.safeDeleteFile(storageKey);
      throw error;
    }
  }

  uploadPetPrimaryPhoto(
    petId: string,
    file: UploadedAttachmentFile | undefined,
    context?: AttachmentOperationContext,
  ): Promise<AttachmentResponse> {
    return this.uploadAttachment(
      {
        entityType: AttachmentEntityType.PET,
        entityId: petId,
        category: AttachmentCategory.PHOTO,
        file,
        isPrimary: true,
      },
      context,
    );
  }

  async markPrimary(
    id: string,
    context?: AttachmentOperationContext,
  ): Promise<AttachmentResponse> {
    const currentAttachment = await this.getExistingAttachment(id);

    if (
      currentAttachment.entityType === AttachmentEntityType.DOCUMENT_TEMPLATE ||
      currentAttachment.entityType === AttachmentEntityType.DOCUMENT
    ) {
      throw new BadRequestException({
        code: 'ATTACHMENT_MANAGED_BY_DOCUMENTS',
        message: 'This attachment must be managed through the documents API.',
      });
    }

    if (
      currentAttachment.category !== AttachmentCategory.PHOTO ||
      !currentAttachment.mimeType.startsWith('image/')
    ) {
      throw new BadRequestException({
        code: 'ATTACHMENT_PRIMARY_REQUIRES_PHOTO',
        message: 'Only visual PHOTO attachments can be marked as primary.',
      });
    }

    const attachment = await this.prisma.$transaction(async (transaction) => {
      await transaction.attachment.updateMany({
        where: {
          entityType: {
            in: this.compatibleEntityTypes(currentAttachment.entityType),
          },
          entityId: currentAttachment.entityId,
          category: currentAttachment.category,
          isPrimary: true,
          id: {
            not: currentAttachment.id,
          },
        },
        data: {
          isPrimary: false,
        },
      });

      return transaction.attachment.update({
        where: {
          id: currentAttachment.id,
        },
        data: {
          isPrimary: true,
        },
        select: attachmentSelect,
      });
    });

    await this.recordAttachmentAudit(
      'attachment.marked_primary',
      attachment,
      context,
    );
    await this.recordAttachmentActivity(
      'attachment.marked_primary',
      attachment,
      context,
    );

    return this.toResponse(attachment);
  }

  async remove(
    id: string,
    context?: AttachmentOperationContext,
  ): Promise<AttachmentResponse> {
    return this.removeAttachment(id, context);
  }

  async removeManagedDocumentAttachment(
    id: string,
    context?: AttachmentOperationContext,
  ): Promise<AttachmentResponse> {
    return this.removeAttachment(id, context, true);
  }

  private async removeAttachment(
    id: string,
    context?: AttachmentOperationContext,
    allowManagedDocumentEntity = false,
  ): Promise<AttachmentResponse> {
    const attachment = await this.getExistingAttachment(id);

    if (
      !allowManagedDocumentEntity &&
      (attachment.entityType === AttachmentEntityType.DOCUMENT_TEMPLATE ||
        attachment.entityType === AttachmentEntityType.DOCUMENT)
    ) {
      throw new BadRequestException({
        code: 'ATTACHMENT_MANAGED_BY_DOCUMENTS',
        message: 'This attachment must be managed through the documents API.',
      });
    }

    const deletedAttachment = await this.prisma.attachment.delete({
      where: {
        id,
      },
      select: attachmentSelect,
    });

    await this.safeDeleteFile(attachment.storageKey);

    await this.recordAttachmentAudit(
      'attachment.deleted',
      deletedAttachment,
      context,
    );
    await this.recordAttachmentActivity(
      this.getDeleteActivityAction(deletedAttachment),
      deletedAttachment,
      context,
    );

    return this.toResponse(deletedAttachment);
  }

  async getAttachmentResponse(id: string): Promise<AttachmentResponse> {
    return this.toResponse(await this.getExistingAttachment(id));
  }

  async getImageBuffer(id: string): Promise<{
    buffer: Buffer;
    mimeType: 'image/jpeg' | 'image/png';
  }> {
    const attachment = await this.getExistingAttachment(id);

    if (!['image/jpeg', 'image/png'].includes(attachment.mimeType)) {
      throw new BadRequestException({
        code: 'DOCUMENT_IMAGE_TYPE_NOT_ALLOWED',
        message: 'Document images must be valid JPEG or PNG files.',
      });
    }

    const absolutePath = this.resolveStoragePath(attachment.storageKey);

    try {
      return {
        buffer: await readFile(absolutePath),
        mimeType: attachment.mimeType as 'image/jpeg' | 'image/png',
      };
    } catch {
      throw new NotFoundException({
        code: 'ATTACHMENT_FILE_NOT_FOUND',
        message: 'Attachment file was not found in local storage.',
      });
    }
  }

  async getFileRead(id: string): Promise<AttachmentFileRead> {
    const attachment = await this.getExistingAttachment(id);
    const absolutePath = this.resolveStoragePath(attachment.storageKey);

    try {
      const fileStat = await stat(absolutePath);

      if (!fileStat.isFile()) {
        throw new Error('Stored attachment path is not a file.');
      }

      return {
        attachment,
        absolutePath,
        sizeBytes: fileStat.size,
        stream: createReadStream(absolutePath),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Attachment file not available for ${attachment.id}: ${message}`,
      );

      throw new NotFoundException({
        code: 'ATTACHMENT_FILE_NOT_FOUND',
        message: 'Attachment file was not found in local storage.',
      });
    }
  }

  async findPrimaryPhotosForPets(
    petIds: string[],
  ): Promise<Map<string, AttachmentResponse>> {
    if (petIds.length === 0) {
      return new Map();
    }

    const attachments = await this.prisma.attachment.findMany({
      where: {
        entityType: {
          in: this.compatibleEntityTypes(AttachmentEntityType.SUBJECT),
        },
        entityId: {
          in: petIds,
        },
        category: AttachmentCategory.PHOTO,
        isPrimary: true,
      },
      select: attachmentSelect,
      orderBy: {
        createdAt: 'desc',
      },
    });

    const primaryPhotoByPetId = new Map<string, AttachmentResponse>();

    for (const attachment of attachments) {
      if (!primaryPhotoByPetId.has(attachment.entityId)) {
        primaryPhotoByPetId.set(
          attachment.entityId,
          this.toResponse(attachment),
        );
      }
    }

    return primaryPhotoByPetId;
  }

  async findPrimaryPhotoForPet(
    petId: string,
  ): Promise<AttachmentResponse | null> {
    const attachment = await this.prisma.attachment.findFirst({
      where: {
        entityType: {
          in: this.compatibleEntityTypes(AttachmentEntityType.SUBJECT),
        },
        entityId: petId,
        category: AttachmentCategory.PHOTO,
        isPrimary: true,
      },
      select: attachmentSelect,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return attachment ? this.toResponse(attachment) : null;
  }

  private async validateFile(
    file: UploadedAttachmentFile | undefined,
    category: AttachmentCategory,
  ): Promise<{
    extension: string;
    fileName: string;
    mimeType: string;
  }> {
    if (!file?.buffer || file.size <= 0) {
      throw new BadRequestException({
        code: 'ATTACHMENT_FILE_REQUIRED',
        message: 'Upload a file using multipart field "file".',
      });
    }

    if (file.size > MAX_ATTACHMENT_FILE_SIZE_BYTES) {
      throw new BadRequestException({
        code: 'ATTACHMENT_FILE_TOO_LARGE',
        message: 'Attachment cannot exceed 5 MB.',
        details: {
          maxBytes: MAX_ATTACHMENT_FILE_SIZE_BYTES,
        },
      });
    }

    const detectedFileType = allowedFileTypes.find((fileType) =>
      fileType.matches(file.buffer!),
    );

    if (!detectedFileType || detectedFileType.mimeType !== file.mimetype) {
      throw new BadRequestException({
        code: 'ATTACHMENT_FILE_TYPE_NOT_ALLOWED',
        message:
          'Only valid JPEG, PNG, WebP, and PDF files with matching content types are supported.',
        details: {
          allowedMimeTypes: allowedFileTypes.map(
            (fileType) => fileType.mimeType,
          ),
        },
      });
    }

    if (category === AttachmentCategory.PHOTO && !detectedFileType.isVisual) {
      throw new BadRequestException({
        code: 'ATTACHMENT_PHOTO_REQUIRES_IMAGE',
        message: 'PHOTO attachments must be JPEG, PNG, or WebP images.',
      });
    }

    if (detectedFileType.isVisual) {
      await this.validateImageContent(file.buffer);
    }

    return {
      extension: detectedFileType.extension,
      fileName: this.sanitizeFileName(
        file.originalname,
        detectedFileType.extension,
      ),
      mimeType: detectedFileType.mimeType,
    };
  }

  private async validateImageContent(buffer: Buffer): Promise<void> {
    try {
      await sharp(buffer, {
        failOn: 'warning',
        limitInputPixels: MAX_ATTACHMENT_IMAGE_PIXELS,
      })
        .raw()
        .toBuffer();
    } catch {
      throw new BadRequestException({
        code: 'ATTACHMENT_IMAGE_INVALID',
        message: 'Image content is invalid, corrupt, or exceeds safe limits.',
        details: {
          maxPixels: MAX_ATTACHMENT_IMAGE_PIXELS,
        },
      });
    }
  }

  private async writeFile(
    file: UploadedAttachmentFile,
    extension: string,
  ): Promise<string> {
    const now = new Date();
    const dateFolder = [
      now.getUTCFullYear(),
      String(now.getUTCMonth() + 1).padStart(2, '0'),
    ].join('-');
    const storageKey = path.posix.join(
      'attachments',
      dateFolder,
      `${randomUUID()}${extension}`,
    );
    const absolutePath = this.resolveStoragePath(storageKey);

    try {
      await mkdir(path.dirname(absolutePath), {
        recursive: true,
      });
      await writeFile(absolutePath, file.buffer!);
      return storageKey;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Could not write attachment file: ${message}`);

      throw new InternalServerErrorException({
        code: 'ATTACHMENT_STORAGE_WRITE_FAILED',
        message: 'Attachment could not be stored.',
      });
    }
  }

  private async getExistingAttachment(id: string): Promise<AttachmentEntity> {
    const attachment = await this.prisma.attachment.findUnique({
      where: {
        id,
      },
      select: attachmentSelect,
    });

    if (!attachment) {
      throw new NotFoundException({
        code: 'ATTACHMENT_NOT_FOUND',
        message: 'Attachment not found.',
      });
    }

    return attachment;
  }

  private async ensureBusinessEntityExists(
    entityType: AttachmentEntityType,
    entityId: string,
  ): Promise<void> {
    const exists = await this.businessEntityExists(entityType, entityId);

    if (!exists) {
      throw new NotFoundException({
        code: 'ATTACHMENT_ENTITY_NOT_FOUND',
        message: 'Entity not found for attachment.',
        details: {
          entityType,
        },
      });
    }
  }

  private async businessEntityExists(
    entityType: AttachmentEntityType,
    entityId: string,
  ): Promise<boolean> {
    switch (entityType) {
      case AttachmentEntityType.CUSTOMER:
      case AttachmentEntityType.TUTOR:
        return this.existsById(this.prisma.tutor, entityId);
      case AttachmentEntityType.SUBJECT:
      case AttachmentEntityType.PET:
        return this.existsById(this.prisma.pet, entityId);
      case AttachmentEntityType.BOOKING:
      case AttachmentEntityType.APPOINTMENT:
        return this.existsById(this.prisma.appointment, entityId);
      case AttachmentEntityType.SERVICE:
        return this.existsById(this.prisma.service, entityId);
      case AttachmentEntityType.SUBJECT_RECORD:
      case AttachmentEntityType.CLINICAL_RECORD:
        return this.existsById(this.prisma.clinicalRecord, entityId);
      case AttachmentEntityType.REMINDER:
        return this.existsById(this.prisma.reminder, entityId);
      case AttachmentEntityType.WORK_SESSION:
        return this.existsById(this.prisma.workSession, entityId);
      case AttachmentEntityType.DOCUMENT_TEMPLATE:
      case AttachmentEntityType.PRESCRIPTION:
      case AttachmentEntityType.CONSENT:
      case AttachmentEntityType.EXAM:
      case AttachmentEntityType.DOCUMENT:
        throw new BadRequestException({
          code: 'ATTACHMENT_ENTITY_TYPE_NOT_AVAILABLE',
          message:
            'This attachment entity type is reserved for a future module.',
          details: {
            entityType,
          },
        });
    }
  }

  private compatibleEntityTypes(
    entityType: AttachmentEntityType,
  ): AttachmentEntityType[] {
    switch (entityType) {
      case AttachmentEntityType.CUSTOMER:
      case AttachmentEntityType.TUTOR:
        return [AttachmentEntityType.TUTOR, AttachmentEntityType.CUSTOMER];
      case AttachmentEntityType.SUBJECT:
      case AttachmentEntityType.PET:
        return [AttachmentEntityType.PET, AttachmentEntityType.SUBJECT];
      case AttachmentEntityType.BOOKING:
      case AttachmentEntityType.APPOINTMENT:
        return [
          AttachmentEntityType.APPOINTMENT,
          AttachmentEntityType.BOOKING,
        ];
      case AttachmentEntityType.SUBJECT_RECORD:
      case AttachmentEntityType.CLINICAL_RECORD:
        return [
          AttachmentEntityType.CLINICAL_RECORD,
          AttachmentEntityType.SUBJECT_RECORD,
        ];
      default:
        return [entityType];
    }
  }

  private async ensureDocumentTemplateExists(id: string): Promise<void> {
    const exists = await this.existsById(this.prisma.documentTemplate, id);

    if (!exists) {
      throw new NotFoundException({
        code: 'DOCUMENT_TEMPLATE_NOT_FOUND',
        message: 'Document template not found.',
      });
    }
  }

  private async ensureGeneratedDocumentExists(id: string): Promise<void> {
    const exists = await this.existsById(this.prisma.generatedDocument, id);

    if (!exists) {
      throw new NotFoundException({
        code: 'GENERATED_DOCUMENT_NOT_FOUND',
        message: 'Generated document not found.',
      });
    }
  }

  private async existsById(
    delegate: {
      findUnique: (args: {
        where: { id: string };
        select: { id: true };
      }) => Promise<{ id: string } | null>;
    },
    id: string,
  ): Promise<boolean> {
    const entity = await delegate.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    return Boolean(entity);
  }

  private resolveStoragePath(storageKey: string): string {
    const absolutePath = path.resolve(
      this.uploadsRoot,
      ...storageKey.split('/'),
    );
    const rootWithSeparator = `${this.uploadsRoot}${path.sep}`;

    if (
      absolutePath !== this.uploadsRoot &&
      !absolutePath.startsWith(rootWithSeparator)
    ) {
      throw new BadRequestException({
        code: 'ATTACHMENT_STORAGE_KEY_INVALID',
        message: 'Attachment storage key is invalid.',
      });
    }

    return absolutePath;
  }

  private sanitizeFileName(originalName: string, extension: string): string {
    const safeName = path
      .basename(originalName || `attachment${extension}`)
      .replace(/[^a-zA-Z0-9._ -]/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
    const safeBaseName = safeName.replace(/\.[^.]+$/, '').trim();

    if (!safeBaseName) {
      return `attachment${extension}`;
    }

    return `${safeBaseName}${extension}`;
  }

  private toResponse(attachment: AttachmentEntity): AttachmentResponse {
    return {
      id: attachment.id,
      entityType: attachment.entityType,
      entityId: attachment.entityId,
      category: attachment.category,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      isPrimary: attachment.isPrimary,
      fileUrl: `/attachments/${attachment.id}/file`,
      createdAt: attachment.createdAt,
    };
  }

  private async recordAttachmentAudit(
    action: string,
    attachment: AttachmentEntity,
    context?: AttachmentOperationContext,
  ): Promise<void> {
    await this.systemEvents.recordAudit({
      action,
      message: 'Attachment metadata changed.',
      actorUserId: context?.actorUserId,
      entityType: 'Attachment',
      entityId: attachment.id,
      layer: 'service',
      module: 'attachments',
      context,
      metadata: {
        attachmentEntityType: attachment.entityType,
        attachmentEntityId: attachment.entityId,
        businessEntityType:
          entityTypeToSystemEventEntityType[attachment.entityType],
        category: attachment.category,
        isPrimary: attachment.isPrimary,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
      },
    });
  }

  private async recordAttachmentActivity(
    action: string,
    attachment: AttachmentEntity,
    context?: AttachmentOperationContext,
  ): Promise<void> {
    if (attachment.entityType === AttachmentEntityType.DOCUMENT_TEMPLATE) {
      return;
    }

    await this.activityLogs.record({
      entityType: entityTypeToActivityLogEntityType[attachment.entityType],
      entityId: attachment.entityId,
      actorUserId: context?.actorUserId,
      action,
      title: this.getActivityTitle(action),
      metadata: {
        attachmentId: attachment.id,
        category: attachment.category,
        isPrimary: attachment.isPrimary,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
      },
    });
  }

  private getUploadActivityAction(attachment: AttachmentEntity): string {
    if (
      attachment.entityType === AttachmentEntityType.PET &&
      attachment.category === AttachmentCategory.PHOTO &&
      attachment.isPrimary
    ) {
      return 'pet.primary_photo.updated';
    }

    return 'attachment.uploaded';
  }

  private getDeleteActivityAction(attachment: AttachmentEntity): string {
    if (
      attachment.entityType === AttachmentEntityType.PET &&
      attachment.category === AttachmentCategory.PHOTO &&
      attachment.isPrimary
    ) {
      return 'pet.primary_photo.deleted';
    }

    return 'attachment.deleted';
  }

  private getActivityTitle(action: string): string {
    if (action === 'pet.primary_photo.updated') {
      return 'Se actualizo la foto principal.';
    }

    if (action === 'pet.primary_photo.deleted') {
      return 'Se elimino la foto principal.';
    }

    if (action === 'attachment.marked_primary') {
      return 'Se marco un adjunto como principal.';
    }

    if (action === 'attachment.deleted') {
      return 'Se elimino un archivo adjunto.';
    }

    return 'Se subio un archivo adjunto.';
  }

  private async safeDeleteFile(storageKey: string): Promise<void> {
    try {
      await unlink(this.resolveStoragePath(storageKey));
    } catch (error) {
      if (this.isMissingFileError(error)) {
        return;
      }

      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Could not delete attachment file: ${message}`);
    }
  }

  private isMissingFileError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ENOENT'
    );
  }
}
