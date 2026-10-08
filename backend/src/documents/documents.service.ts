import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  AttachmentCategory,
  DocumentEntityType,
  DocumentTemplateType,
  Prisma,
  UserRole,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import {
  AttachmentFileRead,
  AttachmentResponse,
  AttachmentsService,
} from '../attachments/attachments.service';
import { UploadedAttachmentFile } from '../attachments/attachments.types';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { DocumentPdfService } from './document-pdf.service';
import { CreateDocumentTemplateDto } from './dto/create-document-template.dto';
import { GenerateDocumentDto } from './dto/generate-document.dto';
import { ListDocumentTemplatesQueryDto } from './dto/list-document-templates-query.dto';
import { UpdateDocumentTemplateDto } from './dto/update-document-template.dto';
import {
  DOCUMENT_VARIABLE_ALLOWLIST,
  DocumentSectionKind,
  DocumentTemplateDefinition,
  PrescriptionDocumentSnapshot,
  toJsonInput,
} from './documents.types';

const templateSelect = {
  id: true,
  name: true,
  type: true,
  description: true,
  active: true,
  definition: true,
  backgroundAttachmentId: true,
  createdById: true,
  createdBy: {
    select: {
      id: true,
      name: true,
    },
  },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.DocumentTemplateSelect;

const generatedDocumentSelect = {
  id: true,
  templateId: true,
  templateType: true,
  entityType: true,
  entityId: true,
  relatedEntityType: true,
  relatedEntityId: true,
  attachmentId: true,
  template: {
    select: {
      name: true,
    },
  },
  createdBy: {
    select: {
      id: true,
      name: true,
    },
  },
  createdAt: true,
} satisfies Prisma.GeneratedDocumentSelect;

type TemplateEntity = Prisma.DocumentTemplateGetPayload<{
  select: typeof templateSelect;
}>;

type GeneratedDocumentEntity = Prisma.GeneratedDocumentGetPayload<{
  select: typeof generatedDocumentSelect;
}>;

type DocumentOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

export type DocumentTemplateResponse = Omit<
  TemplateEntity,
  'backgroundAttachmentId' | 'createdById' | 'definition'
> & {
  definition: DocumentTemplateDefinition;
  background: AttachmentResponse | null;
};

export type GeneratedDocumentResponse = Omit<
  GeneratedDocumentEntity,
  'attachmentId' | 'template'
> & {
  templateName: string | null;
  attachment: AttachmentResponse;
  downloadUrl: string;
};

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachments: AttachmentsService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
    private readonly pdf: DocumentPdfService,
  ) {}

  async findAllTemplates(
    query: ListDocumentTemplatesQueryDto,
  ): Promise<DocumentTemplateResponse[]> {
    const templates = await this.prisma.documentTemplate.findMany({
      where: {
        active: query.active,
        type: query.type,
      },
      select: templateSelect,
      orderBy: [{ active: 'desc' }, { type: 'asc' }, { name: 'asc' }],
    });

    return Promise.all(templates.map((template) => this.toTemplateResponse(template)));
  }

  async findOneTemplate(id: string): Promise<DocumentTemplateResponse> {
    return this.toTemplateResponse(await this.getExistingTemplate(id));
  }

  async createTemplate(
    input: CreateDocumentTemplateDto,
    context?: DocumentOperationContext,
  ): Promise<DocumentTemplateResponse> {
    this.validateDefinition(input.type, input.definition);

    const template = await this.prisma.documentTemplate.create({
      data: {
        name: input.name,
        type: input.type,
        description: input.description ?? null,
        active: input.active ?? true,
        definition: toJsonInput(input.definition),
        createdById: context?.actorUserId,
      },
      select: templateSelect,
    });

    await this.recordTemplateEvent(
      'document_template.created',
      'Document template created.',
      template,
      context,
      { sectionCount: input.definition.sections.length },
    );

    return this.toTemplateResponse(template);
  }

  async updateTemplate(
    id: string,
    input: UpdateDocumentTemplateDto,
    context?: DocumentOperationContext,
  ): Promise<DocumentTemplateResponse> {
    const current = await this.getExistingTemplate(id);
    const changedFields = Object.keys(input);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'DOCUMENT_TEMPLATE_UPDATE_EMPTY',
        message: 'Provide at least one document template field to update.',
      });
    }

    const nextType = input.type ?? current.type;
    const nextDefinition =
      input.definition ?? this.asDefinition(current.definition);
    this.validateDefinition(nextType, nextDefinition);

    const template = await this.prisma.documentTemplate.update({
      where: { id },
      data: {
        name: input.name,
        type: input.type,
        description: input.description,
        active: input.active,
        definition: input.definition
          ? toJsonInput(input.definition)
          : undefined,
      },
      select: templateSelect,
    });

    await this.recordTemplateEvent(
      'document_template.updated',
      'Document template updated.',
      template,
      context,
      { changedFields },
    );

    return this.toTemplateResponse(template);
  }

  async deactivateTemplate(
    id: string,
    context?: DocumentOperationContext,
  ): Promise<DocumentTemplateResponse> {
    await this.getExistingTemplate(id);
    const template = await this.prisma.documentTemplate.update({
      where: { id },
      data: { active: false },
      select: templateSelect,
    });

    await this.recordTemplateEvent(
      'document_template.deactivated',
      'Document template deactivated.',
      template,
      context,
      { state: 'INACTIVE' },
    );

    return this.toTemplateResponse(template);
  }

  async uploadTemplateBackground(
    id: string,
    file: UploadedAttachmentFile | undefined,
    context?: DocumentOperationContext,
  ): Promise<DocumentTemplateResponse> {
    const current = await this.getExistingTemplate(id);
    const background = await this.attachments.uploadTemplateBackground(
      id,
      file,
      context,
    );

    let template: TemplateEntity;

    try {
      template = await this.prisma.documentTemplate.update({
        where: { id },
        data: { backgroundAttachmentId: background.id },
        select: templateSelect,
      });
    } catch (error) {
      await this.attachments.removeManagedDocumentAttachment(
        background.id,
        context,
      );
      throw error;
    }

    if (
      current.backgroundAttachmentId &&
      current.backgroundAttachmentId !== background.id
    ) {
      await this.attachments.removeManagedDocumentAttachment(
        current.backgroundAttachmentId,
        context,
      );
    }

    await this.recordTemplateEvent(
      'document_template.background_updated',
      'Document template background updated.',
      template,
      context,
      { hasBackground: true },
    );

    return this.toTemplateResponse(template);
  }

  async removeTemplateBackground(
    id: string,
    context?: DocumentOperationContext,
  ): Promise<DocumentTemplateResponse> {
    const current = await this.getExistingTemplate(id);

    if (!current.backgroundAttachmentId) {
      throw new BadRequestException({
        code: 'DOCUMENT_TEMPLATE_BACKGROUND_NOT_SET',
        message: 'Document template does not have a background image.',
      });
    }

    const template = await this.prisma.documentTemplate.update({
      where: { id },
      data: { backgroundAttachmentId: null },
      select: templateSelect,
    });
    await this.attachments.removeManagedDocumentAttachment(
      current.backgroundAttachmentId,
      context,
    );
    await this.recordTemplateEvent(
      'document_template.background_removed',
      'Document template background removed.',
      template,
      context,
      { hasBackground: false },
    );

    return this.toTemplateResponse(template);
  }

  async generate(
    input: GenerateDocumentDto,
    context?: DocumentOperationContext,
  ): Promise<GeneratedDocumentResponse> {
    const actorUserId = context?.actorUserId;

    if (!actorUserId) {
      throw new BadRequestException({
        code: 'DOCUMENT_CREATOR_REQUIRED',
        message: 'An authenticated user is required to generate documents.',
      });
    }

    const template = await this.getExistingTemplate(input.templateId);

    if (!template.active) {
      throw new BadRequestException({
        code: 'DOCUMENT_TEMPLATE_INACTIVE',
        message: 'Inactive document templates cannot generate documents.',
      });
    }

    if (template.type !== DocumentTemplateType.PRESCRIPTION) {
      throw new BadRequestException({
        code: 'DOCUMENT_TEMPLATE_TYPE_NOT_SUPPORTED',
        message: 'Only PRESCRIPTION generation is available in this milestone.',
      });
    }

    this.validatePrescriptionRelations(input);
    const snapshot = await this.buildPrescriptionSnapshot(
      template,
      input,
      actorUserId,
    );
    const document = await this.prisma.generatedDocument.create({
      data: {
        templateId: template.id,
        templateType: template.type,
        entityType: input.entityType,
        entityId: input.entityId,
        relatedEntityType: input.relatedEntityType ?? null,
        relatedEntityId: input.relatedEntityId ?? null,
        snapshot: toJsonInput(snapshot),
        createdById: actorUserId,
      },
      select: generatedDocumentSelect,
    });

    let attachment: AttachmentResponse | null = null;

    try {
      const pdf = await this.pdf.renderPrescription(snapshot);
      attachment = await this.attachments.storeGeneratedPdf(
        document.id,
        AttachmentCategory.PRESCRIPTION,
        `receta-${snapshot.pet.name}-${snapshot.issuedAt.slice(0, 10)}.pdf`,
        pdf,
        context,
      );
      const completed = await this.prisma.generatedDocument.update({
        where: { id: document.id },
        data: { attachmentId: attachment.id },
        select: generatedDocumentSelect,
      });

      await this.recordGenerationEvents(completed, snapshot, context);
      return this.toGeneratedResponse(completed, attachment);
    } catch (error) {
      if (attachment) {
        await this.attachments.removeManagedDocumentAttachment(
          attachment.id,
          context,
        );
      }
      await this.prisma.generatedDocument.delete({ where: { id: document.id } });
      throw error;
    }
  }

  async findByEntity(
    entityType: DocumentEntityType,
    entityId: string,
    context?: DocumentOperationContext,
  ): Promise<GeneratedDocumentResponse[]> {
    await this.ensureDocumentEntityExists(entityType, entityId);
    await this.ensureGeneratedDocumentReadable(entityType, entityId, context);
    const documents = await this.prisma.generatedDocument.findMany({
      where: {
        entityType: {
          in: this.compatibleEntityTypes(entityType),
        },
        entityId,
      },
      select: generatedDocumentSelect,
      orderBy: { createdAt: 'desc' },
    });

    return Promise.all(
      documents.map(async (document) => {
        if (!document.attachmentId) {
          throw new InternalServerErrorException({
            code: 'GENERATED_DOCUMENT_FILE_MISSING',
            message: 'Generated document does not have an attached PDF.',
          });
        }

        return this.toGeneratedResponse(
          document,
          await this.attachments.getAttachmentResponse(document.attachmentId),
        );
      }),
    );
  }

  async findOneGenerated(
    id: string,
    context?: DocumentOperationContext,
  ): Promise<GeneratedDocumentResponse> {
    const document = await this.prisma.generatedDocument.findUnique({
      where: { id },
      select: generatedDocumentSelect,
    });

    if (!document) {
      throw new NotFoundException({
        code: 'GENERATED_DOCUMENT_NOT_FOUND',
        message: 'Generated document not found.',
      });
    }

    if (!document.attachmentId) {
      throw new InternalServerErrorException({
        code: 'GENERATED_DOCUMENT_FILE_MISSING',
        message: 'Generated document does not have an attached PDF.',
      });
    }

    await this.ensureGeneratedDocumentReadable(
      document.entityType,
      document.entityId,
      context,
    );

    return this.toGeneratedResponse(
      document,
      await this.attachments.getAttachmentResponse(document.attachmentId),
    );
  }

  async getFileRead(
    id: string,
    context?: DocumentOperationContext,
  ): Promise<AttachmentFileRead> {
    const document = await this.prisma.generatedDocument.findUnique({
      where: { id },
      select: { attachmentId: true, entityId: true, entityType: true },
    });

    if (!document) {
      throw new NotFoundException({
        code: 'GENERATED_DOCUMENT_NOT_FOUND',
        message: 'Generated document not found.',
      });
    }

    if (!document.attachmentId) {
      throw new NotFoundException({
        code: 'GENERATED_DOCUMENT_FILE_NOT_FOUND',
        message: 'Generated document PDF was not found.',
      });
    }

    await this.ensureGeneratedDocumentReadable(
      document.entityType,
      document.entityId,
      context,
    );

    return this.attachments.getFileRead(document.attachmentId);
  }

  private async buildPrescriptionSnapshot(
    template: TemplateEntity,
    input: GenerateDocumentDto,
    actorUserId: string,
  ): Promise<PrescriptionDocumentSnapshot> {
    const [pet, professional, settings, clinicalRecord] = await Promise.all([
      this.prisma.pet.findUnique({
        where: { id: input.entityId },
        select: {
          id: true,
          name: true,
          species: true,
          breed: true,
          tutor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.user.findUnique({
        where: { id: actorUserId },
        select: { id: true, name: true },
      }),
      this.prisma.businessSettings.findUnique({
        where: { id: 'default' },
        select: {
          businessName: true,
          contactEmail: true,
          contactPhone: true,
          contactAddress: true,
          timeZone: true,
          logoUrl: true,
          primaryColor: true,
          secondaryColor: true,
        },
      }),
      input.relatedEntityId
        ? this.prisma.clinicalRecord.findUnique({
            where: { id: input.relatedEntityId },
            select: { id: true, title: true, petId: true },
          })
        : Promise.resolve(null),
    ]);

    if (!pet) {
      throw new NotFoundException({
        code: 'PET_NOT_FOUND',
        message: 'Pet not found for prescription.',
      });
    }

    if (!professional) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Authenticated user not found for prescription.',
      });
    }

    if (input.relatedEntityId && !clinicalRecord) {
      throw new NotFoundException({
        code: 'CLINICAL_RECORD_NOT_FOUND',
        message: 'Clinical record not found for prescription.',
      });
    }

    if (clinicalRecord && clinicalRecord.petId !== pet.id) {
      throw new BadRequestException({
        code: 'DOCUMENT_RELATED_ENTITY_MISMATCH',
        message: 'Clinical record must belong to the prescription pet.',
      });
    }

    const contact =
      [settings?.contactEmail, settings?.contactPhone, settings?.contactAddress]
        .filter(Boolean)
        .join(' | ') || null;

    return {
      schemaVersion: 1,
      template: {
        id: template.id,
        name: template.name,
        type: DocumentTemplateType.PRESCRIPTION,
        definition: this.asDefinition(template.definition),
        backgroundAttachmentId: template.backgroundAttachmentId,
      },
      subject: {
        entityType: input.entityType,
        entityId: pet.id,
        relatedEntityType: clinicalRecord ? input.relatedEntityType! : null,
        relatedEntityId: clinicalRecord?.id ?? null,
      },
      business: {
        name: settings?.businessName ?? 'VetLite',
        contact,
        timeZone: settings?.timeZone ?? 'America/Santiago',
        primaryColor: settings?.primaryColor ?? null,
        secondaryColor: settings?.secondaryColor ?? null,
        logoUrl: settings?.logoUrl ?? null,
      },
      professional,
      issuedAt: input.issuedAt ?? new Date().toISOString(),
      pet: {
        id: pet.id,
        name: pet.name,
        species: pet.species,
        breed: pet.breed,
      },
      tutor: {
        id: pet.tutor.id,
        fullName: `${pet.tutor.firstName} ${pet.tutor.lastName}`.trim(),
        phone: pet.tutor.phone,
        email: pet.tutor.email,
      },
      prescription: {
        items: input.prescription.items.map((item) => ({
          name: item.name,
          dosage: item.dosage ?? null,
          frequency: item.frequency ?? null,
          duration: item.duration ?? null,
          instructions: item.instructions ?? null,
        })),
        observations: input.prescription.observations ?? null,
      },
      clinicalRecord: clinicalRecord
        ? { id: clinicalRecord.id, title: clinicalRecord.title }
        : null,
    };
  }

  private validateDefinition(
    type: DocumentTemplateType,
    definition: DocumentTemplateDefinition,
  ): void {
    const allowedVariables = new Set(DOCUMENT_VARIABLE_ALLOWLIST[type]);

    for (const section of definition.sections) {
      if (!allowedVariables.has(section.variable)) {
        throw new BadRequestException({
          code: 'DOCUMENT_TEMPLATE_VARIABLE_NOT_ALLOWED',
          message: 'Document template contains a variable outside its allowlist.',
          details: {
            type,
            variable: section.variable,
            allowedVariables: [...allowedVariables],
          },
        });
      }

      if (
        section.kind === DocumentSectionKind.LIST &&
        section.variable !== 'prescription.items'
      ) {
        throw new BadRequestException({
          code: 'DOCUMENT_TEMPLATE_LIST_VARIABLE_INVALID',
          message: 'LIST sections require a supported list variable.',
        });
      }

      if (
        section.kind !== DocumentSectionKind.LIST &&
        section.variable === 'prescription.items'
      ) {
        throw new BadRequestException({
          code: 'DOCUMENT_TEMPLATE_LIST_KIND_REQUIRED',
          message: 'prescription.items must use a LIST section.',
        });
      }
    }
  }

  private validatePrescriptionRelations(input: GenerateDocumentDto): void {
    if (
      input.entityType !== DocumentEntityType.PET &&
      input.entityType !== DocumentEntityType.SUBJECT
    ) {
      throw new BadRequestException({
        code: 'DOCUMENT_PRESCRIPTION_REQUIRES_PET',
        message: 'PRESCRIPTION documents must be associated with a PET or SUBJECT.',
      });
    }

    const hasRelatedType = Boolean(input.relatedEntityType);
    const hasRelatedId = Boolean(input.relatedEntityId);

    if (hasRelatedType !== hasRelatedId) {
      throw new BadRequestException({
        code: 'DOCUMENT_RELATED_ENTITY_INCOMPLETE',
        message: 'relatedEntityType and relatedEntityId must be provided together.',
      });
    }

    if (
      input.relatedEntityType &&
      input.relatedEntityType !== DocumentEntityType.CLINICAL_RECORD &&
      input.relatedEntityType !== DocumentEntityType.SUBJECT_RECORD
    ) {
      throw new BadRequestException({
        code: 'DOCUMENT_PRESCRIPTION_RELATED_ENTITY_INVALID',
        message:
          'PRESCRIPTION can only relate to a CLINICAL_RECORD or SUBJECT_RECORD.',
      });
    }
  }

  private async getExistingTemplate(id: string): Promise<TemplateEntity> {
    const template = await this.prisma.documentTemplate.findUnique({
      where: { id },
      select: templateSelect,
    });

    if (!template) {
      throw new NotFoundException({
        code: 'DOCUMENT_TEMPLATE_NOT_FOUND',
        message: 'Document template not found.',
      });
    }

    return template;
  }

  private async ensureDocumentEntityExists(
    entityType: DocumentEntityType,
    entityId: string,
  ): Promise<void> {
    let exists = false;

    switch (entityType) {
      case DocumentEntityType.CUSTOMER:
      case DocumentEntityType.TUTOR:
        exists = Boolean(await this.prisma.tutor.findUnique({ where: { id: entityId }, select: { id: true } }));
        break;
      case DocumentEntityType.SUBJECT:
      case DocumentEntityType.PET:
        exists = Boolean(await this.prisma.pet.findUnique({ where: { id: entityId }, select: { id: true } }));
        break;
      case DocumentEntityType.BOOKING:
      case DocumentEntityType.APPOINTMENT:
        exists = Boolean(await this.prisma.appointment.findUnique({ where: { id: entityId }, select: { id: true } }));
        break;
      case DocumentEntityType.SERVICE:
        exists = Boolean(await this.prisma.service.findUnique({ where: { id: entityId }, select: { id: true } }));
        break;
      case DocumentEntityType.SUBJECT_RECORD:
      case DocumentEntityType.CLINICAL_RECORD:
        exists = Boolean(await this.prisma.clinicalRecord.findUnique({ where: { id: entityId }, select: { id: true } }));
        break;
      case DocumentEntityType.REMINDER:
        exists = Boolean(await this.prisma.reminder.findUnique({ where: { id: entityId }, select: { id: true } }));
        break;
      case DocumentEntityType.WORK_SESSION:
        exists = Boolean(await this.prisma.workSession.findUnique({ where: { id: entityId }, select: { id: true } }));
        break;
      case DocumentEntityType.QUOTE:
        exists = Boolean(await this.prisma.quote.findUnique({ where: { id: entityId }, select: { id: true } }));
        break;
    }

    if (!exists) {
      throw new NotFoundException({
        code: 'DOCUMENT_ENTITY_NOT_FOUND',
        message: 'Business entity not found for documents.',
        details: { entityType },
      });
    }
  }

  private compatibleEntityTypes(
    entityType: DocumentEntityType,
  ): DocumentEntityType[] {
    switch (entityType) {
      case DocumentEntityType.CUSTOMER:
      case DocumentEntityType.TUTOR:
        return [DocumentEntityType.TUTOR, DocumentEntityType.CUSTOMER];
      case DocumentEntityType.SUBJECT:
      case DocumentEntityType.PET:
        return [DocumentEntityType.PET, DocumentEntityType.SUBJECT];
      case DocumentEntityType.BOOKING:
      case DocumentEntityType.APPOINTMENT:
        return [DocumentEntityType.APPOINTMENT, DocumentEntityType.BOOKING];
      case DocumentEntityType.SUBJECT_RECORD:
      case DocumentEntityType.CLINICAL_RECORD:
        return [
          DocumentEntityType.CLINICAL_RECORD,
          DocumentEntityType.SUBJECT_RECORD,
        ];
      default:
        return [entityType];
    }
  }

  private documentEntityTypeToActivityLogEntityType(
    entityType: DocumentEntityType,
  ): ActivityLogEntityType {
    switch (entityType) {
      case DocumentEntityType.CUSTOMER:
        return ActivityLogEntityType.CUSTOMER;
      case DocumentEntityType.TUTOR:
        return ActivityLogEntityType.TUTOR;
      case DocumentEntityType.SUBJECT:
        return ActivityLogEntityType.SUBJECT;
      case DocumentEntityType.PET:
        return ActivityLogEntityType.PET;
      case DocumentEntityType.BOOKING:
        return ActivityLogEntityType.BOOKING;
      case DocumentEntityType.APPOINTMENT:
        return ActivityLogEntityType.APPOINTMENT;
      case DocumentEntityType.SERVICE:
        return ActivityLogEntityType.SERVICE;
      case DocumentEntityType.SUBJECT_RECORD:
        return ActivityLogEntityType.SUBJECT_RECORD;
      case DocumentEntityType.CLINICAL_RECORD:
        return ActivityLogEntityType.CLINICAL_RECORD;
      case DocumentEntityType.REMINDER:
        return ActivityLogEntityType.REMINDER;
      case DocumentEntityType.WORK_SESSION:
        return ActivityLogEntityType.WORK_SESSION;
      case DocumentEntityType.QUOTE:
        return ActivityLogEntityType.QUOTE;
    }
  }

  private async ensureGeneratedDocumentReadable(
    entityType: DocumentEntityType,
    entityId: string,
    context?: DocumentOperationContext,
  ): Promise<void> {
    if (entityType !== DocumentEntityType.QUOTE) {
      return;
    }

    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to download quote documents.',
      });
    }

    if (context.actorRole === UserRole.ADMIN) {
      return;
    }

    const quote = await this.prisma.quote.findUnique({
      where: { id: entityId },
      select: {
        createdById: true,
        workSession: {
          select: {
            professionalId: true,
          },
        },
      },
    });

    if (!quote) {
      throw new NotFoundException({
        code: 'QUOTE_NOT_FOUND',
        message: 'Quote not found for generated document.',
      });
    }

    if (
      quote.createdById !== context.actorUserId &&
      quote.workSession?.professionalId !== context.actorUserId
    ) {
      throw new ForbiddenException({
        code: 'QUOTE_DOCUMENT_ACCESS_DENIED',
        message:
          'STAFF can only access quote documents they created or quote documents linked to assigned WorkSessions.',
      });
    }
  }

  private async toTemplateResponse(
    template: TemplateEntity,
  ): Promise<DocumentTemplateResponse> {
    const {
      backgroundAttachmentId,
      createdById: _createdById,
      definition,
      ...publicTemplate
    } = template;

    return {
      ...publicTemplate,
      definition: this.asDefinition(definition),
      background: backgroundAttachmentId
        ? await this.attachments.getAttachmentResponse(backgroundAttachmentId)
        : null,
    };
  }

  private toGeneratedResponse(
    document: GeneratedDocumentEntity,
    attachment: AttachmentResponse,
  ): GeneratedDocumentResponse {
    const { attachmentId: _attachmentId, template, ...publicDocument } = document;

    return {
      ...publicDocument,
      templateName: template?.name ?? null,
      attachment,
      downloadUrl: `/documents/${document.id}/file`,
    };
  }

  private asDefinition(value: Prisma.JsonValue): DocumentTemplateDefinition {
    return value as unknown as DocumentTemplateDefinition;
  }

  private async recordTemplateEvent(
    action: string,
    message: string,
    template: TemplateEntity,
    context: DocumentOperationContext | undefined,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    const safeMetadata = {
      templateType: template.type,
      active: template.active,
      ...metadata,
    };
    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: context?.actorUserId,
      entityType: 'DocumentTemplate',
      entityId: template.id,
      layer: 'service',
      module: 'documents',
      context,
      metadata: safeMetadata,
    });
    await this.activityLogs.record({
      entityType: ActivityLogEntityType.DOCUMENT,
      entityId: template.id,
      actorUserId: context?.actorUserId,
      action,
      title: this.getTemplateActivityTitle(action),
      metadata: safeMetadata,
    });
  }

  private async recordGenerationEvents(
    document: GeneratedDocumentEntity,
    snapshot: PrescriptionDocumentSnapshot,
    context?: DocumentOperationContext,
  ): Promise<void> {
    const metadata = {
      documentId: document.id,
      templateId: document.templateId,
      templateType: document.templateType,
      state: 'GENERATED',
      itemCount: snapshot.prescription.items.length,
      hasObservations: Boolean(snapshot.prescription.observations),
      relatedEntityType: document.relatedEntityType,
      relatedEntityId: document.relatedEntityId,
    };
    await this.systemEvents.recordAudit({
      action: 'document.generated',
      message: 'Document generated.',
      actorUserId: context?.actorUserId,
      entityType: 'GeneratedDocument',
      entityId: document.id,
      layer: 'service',
      module: 'documents',
      context,
      metadata: {
        ...metadata,
        entityType: document.entityType,
        entityId: document.entityId,
      },
    });
    await this.activityLogs.record({
      entityType: this.documentEntityTypeToActivityLogEntityType(
        document.entityType,
      ),
      entityId: document.entityId,
      actorUserId: context?.actorUserId,
      action: 'document.generated',
      title: 'Se genero una receta PDF.',
      metadata,
    });

    if (
      (document.relatedEntityType === DocumentEntityType.CLINICAL_RECORD ||
        document.relatedEntityType === DocumentEntityType.SUBJECT_RECORD) &&
      document.relatedEntityId
    ) {
      await this.activityLogs.record({
        entityType: this.documentEntityTypeToActivityLogEntityType(
          document.relatedEntityType,
        ),
        entityId: document.relatedEntityId,
        actorUserId: context?.actorUserId,
        action: 'document.generated',
        title: 'Se genero una receta PDF asociada.',
        metadata,
      });
    }
  }

  private getTemplateActivityTitle(action: string): string {
    if (action === 'document_template.created') {
      return 'Se creo una plantilla de documento.';
    }

    if (action === 'document_template.deactivated') {
      return 'Se desactivo una plantilla de documento.';
    }

    if (action.includes('background')) {
      return 'Se actualizo el fondo de una plantilla.';
    }

    return 'Se actualizo una plantilla de documento.';
  }
}
