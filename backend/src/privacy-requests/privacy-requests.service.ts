import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AttachmentEntityType,
  DocumentEntityType,
  Prisma,
  PrivacyRequestStatus,
  PrivacyRequestType,
  SystemEventCategory,
  SystemEventSeverity,
  TutorPrivacyStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreatePrivacyRequestDto } from './dto/create-privacy-request.dto';
import { ListPrivacyRequestsQueryDto } from './dto/list-privacy-requests-query.dto';
import { UpdatePrivacyRequestDto } from './dto/update-privacy-request.dto';

const privacyRequestSelect = {
  id: true,
  type: true,
  status: true,
  requesterName: true,
  requesterEmail: true,
  requesterPhone: true,
  subjectName: true,
  subjectEmail: true,
  subjectPhone: true,
  customerId: true,
  description: true,
  internalNotes: true,
  resolutionSummary: true,
  receivedAt: true,
  dueAt: true,
  resolvedAt: true,
  createdById: true,
  resolvedById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PrivacyRequestSelect;

type PrivacyRequestRecord = Prisma.PrivacyRequestGetPayload<{
  select: typeof privacyRequestSelect;
}>;

export type PrivacyRequestPersonalDataExport = {
  version: '1.0';
  generatedAt: string;
  privacyRequest: Record<string, unknown>;
  subject: Record<string, unknown>;
  context: Record<string, unknown>;
  sections: Record<string, unknown>;
  excluded: Array<{ section: string; reason: string }>;
};

export type PrivacyRequestOperationContext = SystemEventContext & {
  actorUserId?: string;
};

const terminalStatuses = new Set<PrivacyRequestStatus>([
  PrivacyRequestStatus.COMPLETED,
  PrivacyRequestStatus.REJECTED,
  PrivacyRequestStatus.CANCELLED,
]);

@Injectable()
export class PrivacyRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
  ) {}

  findAll(query: ListPrivacyRequestsQueryDto = {}) {
    return this.prisma.privacyRequest.findMany({
      where: this.buildListWhere(query),
      select: privacyRequestSelect,
      orderBy: [{ receivedAt: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  async findOne(id: string): Promise<PrivacyRequestRecord> {
    const request = await this.prisma.privacyRequest.findUnique({
      where: { id },
      select: privacyRequestSelect,
    });

    if (!request) {
      throw new NotFoundException({
        code: 'PRIVACY_REQUEST_NOT_FOUND',
        message: 'Privacy request not found.',
      });
    }

    return request;
  }

  async exportPersonalData(
    id: string,
    context?: PrivacyRequestOperationContext,
  ): Promise<PrivacyRequestPersonalDataExport> {
    const request = await this.findOne(id);

    if (!request.customerId) {
      throw new BadRequestException({
        code: 'PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED',
        message: 'A linked customer is required to export personal data.',
      });
    }

    const customer = await this.prisma.tutor.findUnique({
      where: { id: request.customerId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        address: true,
        notes: true,
        privacyStatus: true,
        privacyBlockedAt: true,
        privacyAnonymizedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!customer) {
      throw new NotFoundException({
        code: 'PRIVACY_REQUEST_CUSTOMER_NOT_FOUND',
        message: 'Related customer not found.',
      });
    }

    const subjects = await this.prisma.pet.findMany({
      where: { tutorId: customer.id },
      select: {
        id: true,
        name: true,
        species: true,
        breed: true,
        sex: true,
        birthDate: true,
        weightKg: true,
        notes: true,
        tutorId: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    const subjectIds = subjects.map((subject) => subject.id);

    const [
      bookings,
      subjectRecords,
      reminders,
      workSessions,
      quotes,
      sales,
      privacyRequests,
    ] = await Promise.all([
      this.prisma.appointment.findMany({
        where: { petId: { in: subjectIds } },
        select: {
          id: true,
          startAt: true,
          endAt: true,
          reason: true,
          status: true,
          petId: true,
          serviceId: true,
          createdById: true,
          createdAt: true,
          updatedAt: true,
          service: {
            select: {
              id: true,
              name: true,
              durationMinutes: true,
              priceCents: true,
              active: true,
            },
          },
        },
        orderBy: [{ startAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.clinicalRecord.findMany({
        where: { petId: { in: subjectIds } },
        select: {
          id: true,
          title: true,
          notes: true,
          diagnosis: true,
          treatment: true,
          petId: true,
          createdById: true,
          workSessionId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.reminder.findMany({
        where: { petId: { in: subjectIds } },
        select: {
          id: true,
          title: true,
          notes: true,
          dueAt: true,
          status: true,
          petId: true,
          appointmentId: true,
          workSessionId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.workSession.findMany({
        where: {
          OR: [{ tutorId: customer.id }, { petId: { in: subjectIds } }],
        },
        select: {
          id: true,
          status: true,
          startedAt: true,
          closedAt: true,
          appointmentId: true,
          petId: true,
          tutorId: true,
          professionalId: true,
          cancellationReason: true,
          cancelledById: true,
          cancelledByNameSnapshot: true,
          petNameSnapshot: true,
          petSpeciesSnapshot: true,
          tutorNameSnapshot: true,
          tutorPhoneSnapshot: true,
          tutorEmailSnapshot: true,
          professionalNameSnapshot: true,
          createdAt: true,
          updatedAt: true,
          services: {
            select: {
              id: true,
              serviceId: true,
              serviceNameSnapshot: true,
              serviceDescriptionSnapshot: true,
              unitPriceCentsSnapshot: true,
              quantity: true,
              createdAt: true,
            },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
          products: {
            select: {
              id: true,
              productId: true,
              inventoryMovementId: true,
              productNameSnapshot: true,
              productInternalCodeSnapshot: true,
              productBarcodeSnapshot: true,
              productUnitOfMeasureSnapshot: true,
              unitPriceCentsSnapshot: true,
              quantity: true,
              createdById: true,
              lastCorrectedAt: true,
              lastCorrectedById: true,
              voidedAt: true,
              voidedById: true,
              createdAt: true,
              updatedAt: true,
            },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
        orderBy: [{ startedAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.quote.findMany({
        where: {
          OR: [{ tutorId: customer.id }, { petId: { in: subjectIds } }],
        },
        select: {
          id: true,
          number: true,
          status: true,
          creationMode: true,
          tutorId: true,
          petId: true,
          workSessionId: true,
          createdById: true,
          issuedAt: true,
          validUntil: true,
          sentAt: true,
          acceptedAt: true,
          rejectedAt: true,
          cancelledAt: true,
          customerNameSnapshot: true,
          customerPhoneSnapshot: true,
          customerEmailSnapshot: true,
          subjectNameSnapshot: true,
          professionalNameSnapshot: true,
          currencyCode: true,
          subtotalCents: true,
          discountCents: true,
          totalCents: true,
          notes: true,
          terms: true,
          createdAt: true,
          updatedAt: true,
          items: {
            select: {
              id: true,
              itemType: true,
              serviceId: true,
              productId: true,
              description: true,
              productNameSnapshot: true,
              productInternalCodeSnapshot: true,
              productBarcodeSnapshot: true,
              productUnitOfMeasureSnapshot: true,
              quantity: true,
              unitPriceCents: true,
              lineTotalCents: true,
              sortOrder: true,
              createdAt: true,
            },
            orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          },
        },
        orderBy: [{ issuedAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.sale.findMany({
        where: {
          OR: [{ tutorId: customer.id }, { petId: { in: subjectIds } }],
        },
        select: {
          id: true,
          number: true,
          status: true,
          sourceType: true,
          sourceId: true,
          quoteId: true,
          workSessionId: true,
          tutorId: true,
          petId: true,
          createdById: true,
          confirmedById: true,
          cancelledById: true,
          voidedById: true,
          issuedAt: true,
          confirmedAt: true,
          cancelledAt: true,
          voidedAt: true,
          customerNameSnapshot: true,
          customerPhoneSnapshot: true,
          customerEmailSnapshot: true,
          subjectNameSnapshot: true,
          professionalNameSnapshot: true,
          currencyCode: true,
          subtotalCents: true,
          discountCents: true,
          totalCents: true,
          createdAt: true,
          updatedAt: true,
          items: {
            select: {
              id: true,
              itemType: true,
              sourceType: true,
              sourceId: true,
              serviceId: true,
              productId: true,
              quoteItemId: true,
              inventoryMovementId: true,
              stockHandling: true,
              description: true,
              productNameSnapshot: true,
              productInternalCodeSnapshot: true,
              productBarcodeSnapshot: true,
              productUnitOfMeasureSnapshot: true,
              quantity: true,
              unitPriceCents: true,
              lineTotalCents: true,
              sortOrder: true,
              createdAt: true,
            },
            orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          },
          payments: {
            select: {
              id: true,
              cashSessionId: true,
              amountCents: true,
              method: true,
              receivedAt: true,
              receivedById: true,
              voidedAt: true,
              voidedById: true,
              createdAt: true,
              updatedAt: true,
            },
            orderBy: [{ receivedAt: 'asc' }, { id: 'asc' }],
          },
        },
        orderBy: [{ issuedAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.privacyRequest.findMany({
        where: { customerId: customer.id },
        select: {
          id: true,
          type: true,
          status: true,
          requesterName: true,
          requesterEmail: true,
          requesterPhone: true,
          subjectName: true,
          subjectEmail: true,
          subjectPhone: true,
          customerId: true,
          description: true,
          resolutionSummary: true,
          receivedAt: true,
          dueAt: true,
          resolvedAt: true,
          createdById: true,
          resolvedById: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ receivedAt: 'desc' }, { id: 'desc' }],
      }),
    ]);

    const bookingIds = bookings.map((booking) => booking.id);
    const subjectRecordIds = subjectRecords.map((record) => record.id);
    const workSessionIds = workSessions.map((workSession) => workSession.id);
    const quoteIds = quotes.map((quote) => quote.id);
    const documents = await this.findGeneratedDocumentMetadata({
      customerId: customer.id,
      subjectIds,
      bookingIds,
      subjectRecordIds,
      workSessionIds,
      quoteIds,
    });
    const documentIds = documents.map((document) => document.id);
    const attachments = await this.findAttachmentMetadata({
      customerId: customer.id,
      subjectIds,
      bookingIds,
      subjectRecordIds,
      workSessionIds,
      documentIds,
    });
    const documentAttachmentsById = new Map(
      attachments
        .filter(
          (attachment) => attachment.entityType === AttachmentEntityType.DOCUMENT,
        )
        .map((attachment) => [attachment.id, attachment]),
    );
    const documentsWithAttachments = documents.map((document) => {
      const { attachmentId, ...documentMetadata } = document;

      return {
        ...documentMetadata,
        attachment: attachmentId
          ? documentAttachmentsById.get(attachmentId) ?? null
          : null,
      };
    });
    const counts = {
      customer: 1,
      subjects: subjects.length,
      bookings: bookings.length,
      subjectRecords: subjectRecords.length,
      reminders: reminders.length,
      workSessions: workSessions.length,
      quotes: quotes.length,
      sales: sales.length,
      payments: sales.reduce((total, sale) => total + sale.payments.length, 0),
      documents: documents.length,
      attachments: attachments.length,
      privacyRequests: privacyRequests.length,
    };

    await this.recordAudit(
      'privacy_request.export_generated',
      'Privacy request export generated.',
      request,
      context,
      {
        type: request.type,
        status: request.status,
        hasCustomer: true,
        privacyRequestId: request.id,
        customerId: customer.id,
        requestId: context?.requestId,
        actorUserId: context?.actorUserId,
        counts,
      },
    );

    return {
      version: '1.0',
      generatedAt: new Date().toISOString(),
      privacyRequest: this.toExportPrivacyRequest(request),
      subject: {
        customerId: customer.id,
        customerName: `${customer.firstName} ${customer.lastName}`.trim(),
        requestSubjectName: request.subjectName,
        requestType: request.type,
      },
      context: {
        requestId: context?.requestId,
        actorUserId: context?.actorUserId,
        format: 'json',
        note:
          'Exportacion operativa preparada tecnicamente; requiere validacion legal antes de entrega formal.',
      },
      sections: {
        customer,
        subjects,
        bookings,
        subjectRecords,
        reminders,
        workSessions,
        quotes,
        sales,
        payments: sales.flatMap((sale) =>
          sale.payments.map((payment) => ({
            ...payment,
            saleId: sale.id,
          })),
        ),
        documents: documentsWithAttachments,
        attachments,
        privacyRequests,
      },
      excluded: [
        {
          section: 'securityCredentialsAndSessionRevocations',
          reason:
            'Credenciales, sesiones y hashes tecnicos se excluyen del paquete operativo.',
        },
        {
          section: 'generatedDocumentSnapshotsAndFiles',
          reason:
            'Se entrega metadata de documentos; snapshots y archivos binarios requieren revision especifica.',
        },
        {
          section: 'attachmentFilePayloadsAndInternalLocators',
          reason:
            'Se entrega metadata de adjuntos; bytes, rutas internas y localizadores de almacenamiento no se incluyen.',
        },
        {
          section: 'customFieldValues',
          reason:
            'Valores personalizados quedan fuera hasta contar con clasificacion de sensibilidad por campo.',
        },
        {
          section: 'auditAndActivityRawMetadata',
          reason:
            'Eventos tecnicos e historial visible completo quedan fuera para evitar copiar metadata operativa sensible.',
        },
        {
          section: 'paymentFreeText',
          reason:
            'Referencias, notas y motivos libres de pagos se omiten por posible contenido bancario o de tarjeta.',
        },
        {
          section: 'cashRegisterAndInventoryLedgers',
          reason:
            'Caja e inventario se conservan como historicos operativos; solo se incluyen pagos y lineas relacionados.',
        },
      ],
    };
  }

  async create(
    input: CreatePrivacyRequestDto,
    context?: PrivacyRequestOperationContext,
  ): Promise<PrivacyRequestRecord> {
    const actorUserId = this.requireActor(context);
    await this.ensureCustomerExists(input.customerId);

    const receivedAt = input.receivedAt ? new Date(input.receivedAt) : new Date();
    const dueAt = input.dueAt ? new Date(input.dueAt) : null;
    this.ensureDueAtIsValid(receivedAt, dueAt);

    const request = await this.prisma.privacyRequest.create({
      data: {
        type: input.type,
        status: PrivacyRequestStatus.RECEIVED,
        requesterName: input.requesterName,
        requesterEmail: input.requesterEmail,
        requesterPhone: input.requesterPhone ?? null,
        subjectName: input.subjectName,
        subjectEmail: input.subjectEmail ?? null,
        subjectPhone: input.subjectPhone ?? null,
        customerId: input.customerId ?? null,
        description: input.description ?? null,
        internalNotes: input.internalNotes ?? null,
        receivedAt,
        dueAt,
        createdById: actorUserId,
      },
      select: privacyRequestSelect,
    });

    await this.recordAudit(
      'privacy_request.created',
      'Privacy request created.',
      request,
      context,
      {
        type: request.type,
        status: request.status,
        hasCustomer: Boolean(request.customerId),
      },
    );

    return request;
  }

  async blockCustomer(
    id: string,
    context?: PrivacyRequestOperationContext,
  ): Promise<PrivacyRequestRecord> {
    const actorUserId = this.requireActor(context);

    return this.prisma.$transaction(async (transaction) => {
      const request = await this.findOneInTransaction(transaction, id);
      this.ensureRequestHasCustomer(request);

      const customer = await transaction.tutor.findUnique({
        where: { id: request.customerId },
        select: { id: true, privacyStatus: true },
      });

      if (!customer) {
        throw new NotFoundException({
          code: 'PRIVACY_REQUEST_CUSTOMER_NOT_FOUND',
          message: 'Related customer not found.',
        });
      }

      if (customer.privacyStatus === TutorPrivacyStatus.ANONYMIZED) {
        throw new BadRequestException({
          code: 'PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED',
          message: 'Related customer is already anonymized.',
        });
      }

      if (customer.privacyStatus === TutorPrivacyStatus.BLOCKED) {
        throw new BadRequestException({
          code: 'PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED',
          message: 'Related customer is already blocked.',
        });
      }

      await transaction.tutor.update({
        where: { id: customer.id },
        data: {
          privacyStatus: TutorPrivacyStatus.BLOCKED,
          privacyBlockedAt: new Date(),
          privacyBlockedById: actorUserId,
          privacyActionSourceRequestId: request.id,
        },
        select: { id: true },
      });

      await this.recordPrivacyActionAudit(transaction, {
        action: 'privacy_request.customer_blocked',
        message: 'Privacy request customer blocked.',
        request,
        context,
        actorUserId,
        customerId: customer.id,
        previousPrivacyStatus: customer.privacyStatus,
        newPrivacyStatus: TutorPrivacyStatus.BLOCKED,
      });

      return request;
    });
  }

  async anonymizeCustomer(
    id: string,
    context?: PrivacyRequestOperationContext,
  ): Promise<PrivacyRequestRecord> {
    const actorUserId = this.requireActor(context);

    return this.prisma.$transaction(async (transaction) => {
      const request = await this.findOneInTransaction(transaction, id);
      this.ensureRequestHasCustomer(request);

      const customer = await transaction.tutor.findUnique({
        where: { id: request.customerId },
        select: { id: true, privacyStatus: true },
      });

      if (!customer) {
        throw new NotFoundException({
          code: 'PRIVACY_REQUEST_CUSTOMER_NOT_FOUND',
          message: 'Related customer not found.',
        });
      }

      if (customer.privacyStatus === TutorPrivacyStatus.ANONYMIZED) {
        throw new BadRequestException({
          code: 'PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED',
          message: 'Related customer is already anonymized.',
        });
      }

      await transaction.tutor.update({
        where: { id: customer.id },
        data: {
          firstName: 'Cliente',
          lastName: 'Anonimizado',
          email: null,
          phone: 'Anonimizado',
          address: null,
          notes: null,
          privacyStatus: TutorPrivacyStatus.ANONYMIZED,
          privacyAnonymizedAt: new Date(),
          privacyAnonymizedById: actorUserId,
          privacyActionSourceRequestId: request.id,
        },
        select: { id: true },
      });

      await this.recordPrivacyActionAudit(transaction, {
        action: 'privacy_request.customer_anonymized',
        message: 'Privacy request customer anonymized.',
        request,
        context,
        actorUserId,
        customerId: customer.id,
        previousPrivacyStatus: customer.privacyStatus,
        newPrivacyStatus: TutorPrivacyStatus.ANONYMIZED,
      });

      return request;
    });
  }

  async update(
    id: string,
    input: UpdatePrivacyRequestDto,
    context?: PrivacyRequestOperationContext,
  ): Promise<PrivacyRequestRecord> {
    const actorUserId = this.requireActor(context);
    const current = await this.findOne(id);
    const changedFields = this.getChangedFields(input);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'PRIVACY_REQUEST_UPDATE_EMPTY',
        message: 'Provide at least one privacy request field to update.',
      });
    }

    const nextStatus = input.status ?? current.status;
    this.ensureStatusTransitionIsValid(current.status, nextStatus);

    const nextResolutionSummary =
      input.resolutionSummary ?? current.resolutionSummary;
    this.ensureResolutionIsPresent(nextStatus, nextResolutionSummary);

    const dueAt = input.dueAt ? new Date(input.dueAt) : undefined;
    if (dueAt !== undefined) {
      this.ensureDueAtIsValid(current.receivedAt, dueAt);
    }

    const resolvesRequest =
      current.status !== nextStatus &&
      (nextStatus === PrivacyRequestStatus.COMPLETED ||
        nextStatus === PrivacyRequestStatus.REJECTED);

    const updated = await this.prisma.privacyRequest.update({
      where: { id },
      data: {
        status: input.status,
        internalNotes: input.internalNotes,
        resolutionSummary: input.resolutionSummary,
        dueAt,
        resolvedAt: resolvesRequest ? new Date() : undefined,
        resolvedById: resolvesRequest ? actorUserId : undefined,
      },
      select: privacyRequestSelect,
    });

    await this.recordAudit(
      'privacy_request.updated',
      'Privacy request updated.',
      updated,
      context,
      {
        type: updated.type,
        status: updated.status,
        hasCustomer: Boolean(updated.customerId),
        changedFields,
      },
    );

    if (current.status !== updated.status) {
      await this.recordAudit(
        'privacy_request.status_changed',
        'Privacy request status changed.',
        updated,
        context,
        {
          type: updated.type,
          status: updated.status,
          previousStatus: current.status,
          nextStatus: updated.status,
          hasCustomer: Boolean(updated.customerId),
          changedFields,
        },
      );
    }

    return updated;
  }

  private buildListWhere(
    query: ListPrivacyRequestsQueryDto,
  ): Prisma.PrivacyRequestWhereInput | undefined {
    const where: Prisma.PrivacyRequestWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.type) {
      where.type = query.type;
    }

    if (query.customerId) {
      where.customerId = query.customerId;
    }

    if (query.search) {
      where.OR = [
        { requesterName: { contains: query.search, mode: 'insensitive' } },
        { requesterEmail: { contains: query.search, mode: 'insensitive' } },
        { subjectName: { contains: query.search, mode: 'insensitive' } },
        { subjectEmail: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    return Object.keys(where).length > 0 ? where : undefined;
  }

  private requireActor(
    context?: PrivacyRequestOperationContext,
  ): string {
    if (!context?.actorUserId) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to manage privacy requests.',
      });
    }

    return context.actorUserId;
  }

  private async ensureCustomerExists(customerId?: string): Promise<void> {
    if (!customerId) {
      return;
    }

    const customer = await this.prisma.tutor.findUnique({
      where: { id: customerId },
      select: { id: true },
    });

    if (!customer) {
      throw new NotFoundException({
        code: 'PRIVACY_REQUEST_CUSTOMER_NOT_FOUND',
        message: 'Related customer not found.',
      });
    }
  }

  private async findOneInTransaction(
    transaction: Prisma.TransactionClient,
    id: string,
  ): Promise<PrivacyRequestRecord> {
    const request = await transaction.privacyRequest.findUnique({
      where: { id },
      select: privacyRequestSelect,
    });

    if (!request) {
      throw new NotFoundException({
        code: 'PRIVACY_REQUEST_NOT_FOUND',
        message: 'Privacy request not found.',
      });
    }

    return request;
  }

  private ensureRequestHasCustomer(request: PrivacyRequestRecord): asserts request is PrivacyRequestRecord & { customerId: string } {
    if (!request.customerId) {
      throw new BadRequestException({
        code: 'PRIVACY_REQUEST_CUSTOMER_REQUIRED',
        message: 'A linked customer is required for this privacy action.',
      });
    }
  }

  private ensureDueAtIsValid(receivedAt: Date, dueAt: Date | null): void {
    if (!dueAt) {
      return;
    }

    if (dueAt.getTime() < receivedAt.getTime()) {
      throw new BadRequestException({
        code: 'PRIVACY_REQUEST_DUE_AT_INVALID',
        message: 'dueAt must be greater than or equal to receivedAt.',
      });
    }
  }

  private ensureStatusTransitionIsValid(
    currentStatus: PrivacyRequestStatus,
    nextStatus: PrivacyRequestStatus,
  ): void {
    if (
      terminalStatuses.has(currentStatus) &&
      nextStatus !== currentStatus
    ) {
      throw new BadRequestException({
        code: 'PRIVACY_REQUEST_TERMINAL_STATUS',
        message: 'Terminal privacy requests cannot change status.',
      });
    }
  }

  private ensureResolutionIsPresent(
    nextStatus: PrivacyRequestStatus,
    resolutionSummary: string | null | undefined,
  ): void {
    if (
      (nextStatus === PrivacyRequestStatus.COMPLETED ||
        nextStatus === PrivacyRequestStatus.REJECTED) &&
      !resolutionSummary
    ) {
      throw new BadRequestException({
        code: 'PRIVACY_REQUEST_RESOLUTION_REQUIRED',
        message: 'resolutionSummary is required for completed or rejected requests.',
      });
    }
  }

  private getChangedFields(input: UpdatePrivacyRequestDto): string[] {
    return (Object.keys(input) as Array<keyof UpdatePrivacyRequestDto>).filter(
      (key) => input[key] !== undefined,
    );
  }

  private async recordAudit(
    action:
      | 'privacy_request.created'
      | 'privacy_request.updated'
      | 'privacy_request.status_changed'
      | 'privacy_request.export_generated',
    message: string,
    request: PrivacyRequestRecord,
    context: PrivacyRequestOperationContext | undefined,
    metadata: {
      type: PrivacyRequestType;
      status: PrivacyRequestStatus;
      previousStatus?: PrivacyRequestStatus;
      nextStatus?: PrivacyRequestStatus;
      hasCustomer: boolean;
      changedFields?: string[];
      privacyRequestId?: string;
      customerId?: string;
      requestId?: string;
      actorUserId?: string;
      counts?: Record<string, number>;
    },
  ): Promise<void> {
    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: context?.actorUserId,
      entityType: 'PrivacyRequest',
      entityId: request.id,
      layer: 'service',
      module: 'privacy-requests',
      context,
      metadata,
    });
  }

  private async recordPrivacyActionAudit(
    transaction: Prisma.TransactionClient,
    input: {
      action:
        | 'privacy_request.customer_blocked'
        | 'privacy_request.customer_anonymized';
      message: string;
      request: PrivacyRequestRecord;
      context: PrivacyRequestOperationContext | undefined;
      actorUserId: string;
      customerId: string;
      previousPrivacyStatus: TutorPrivacyStatus;
      newPrivacyStatus: TutorPrivacyStatus;
    },
  ): Promise<void> {
    await transaction.systemEvent.create({
      data: {
        category: SystemEventCategory.AUDIT,
        severity: SystemEventSeverity.INFO,
        action: input.action,
        message: input.message,
        actorUserId: input.actorUserId,
        entityType: 'PrivacyRequest',
        entityId: input.request.id,
        requestId: input.context?.requestId,
        ipAddress: input.context?.ipAddress,
        userAgent: input.context?.userAgent,
        metadata: this.buildPrivacyActionMetadata(input),
      },
    });
  }

  private buildPrivacyActionMetadata(input: {
    request: PrivacyRequestRecord;
    context: PrivacyRequestOperationContext | undefined;
    actorUserId: string;
    customerId: string;
    previousPrivacyStatus: TutorPrivacyStatus;
    newPrivacyStatus: TutorPrivacyStatus;
  }): Prisma.InputJsonObject {
    const metadata: Record<string, string> = {
      privacyRequestId: input.request.id,
      customerId: input.customerId,
      actorUserId: input.actorUserId,
      previousPrivacyStatus: input.previousPrivacyStatus,
      newPrivacyStatus: input.newPrivacyStatus,
      layer: 'service',
      module: 'privacy-requests',
    };

    if (input.context?.requestId) {
      metadata.requestId = input.context.requestId;
    }

    return metadata as Prisma.InputJsonObject;
  }

  private async findGeneratedDocumentMetadata(input: {
    customerId: string;
    subjectIds: string[];
    bookingIds: string[];
    subjectRecordIds: string[];
    workSessionIds: string[];
    quoteIds: string[];
  }) {
    const where: Prisma.GeneratedDocumentWhereInput[] = [
      {
        entityType: {
          in: [DocumentEntityType.TUTOR, DocumentEntityType.CUSTOMER],
        },
        entityId: input.customerId,
      },
    ];

    this.pushDocumentWhere(
      where,
      [DocumentEntityType.PET, DocumentEntityType.SUBJECT],
      input.subjectIds,
    );
    this.pushDocumentWhere(
      where,
      [DocumentEntityType.APPOINTMENT, DocumentEntityType.BOOKING],
      input.bookingIds,
    );
    this.pushDocumentWhere(
      where,
      [DocumentEntityType.CLINICAL_RECORD, DocumentEntityType.SUBJECT_RECORD],
      input.subjectRecordIds,
    );
    this.pushDocumentWhere(
      where,
      [DocumentEntityType.WORK_SESSION],
      input.workSessionIds,
    );
    this.pushDocumentWhere(
      where,
      [DocumentEntityType.QUOTE],
      input.quoteIds,
    );

    if (input.subjectRecordIds.length > 0) {
      where.push({
        relatedEntityType: {
          in: [
            DocumentEntityType.CLINICAL_RECORD,
            DocumentEntityType.SUBJECT_RECORD,
          ],
        },
        relatedEntityId: { in: input.subjectRecordIds },
      });
    }

    return this.prisma.generatedDocument.findMany({
      where: { OR: where },
      select: {
        id: true,
        templateId: true,
        templateType: true,
        entityType: true,
        entityId: true,
        relatedEntityType: true,
        relatedEntityId: true,
        attachmentId: true,
        createdById: true,
        createdAt: true,
        template: {
          select: {
            name: true,
          },
        },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  private async findAttachmentMetadata(input: {
    customerId: string;
    subjectIds: string[];
    bookingIds: string[];
    subjectRecordIds: string[];
    workSessionIds: string[];
    documentIds: string[];
  }) {
    const where: Prisma.AttachmentWhereInput[] = [
      {
        entityType: {
          in: [AttachmentEntityType.TUTOR, AttachmentEntityType.CUSTOMER],
        },
        entityId: input.customerId,
      },
    ];

    this.pushAttachmentWhere(
      where,
      [AttachmentEntityType.PET, AttachmentEntityType.SUBJECT],
      input.subjectIds,
    );
    this.pushAttachmentWhere(
      where,
      [AttachmentEntityType.APPOINTMENT, AttachmentEntityType.BOOKING],
      input.bookingIds,
    );
    this.pushAttachmentWhere(
      where,
      [AttachmentEntityType.CLINICAL_RECORD, AttachmentEntityType.SUBJECT_RECORD],
      input.subjectRecordIds,
    );
    this.pushAttachmentWhere(
      where,
      [AttachmentEntityType.WORK_SESSION],
      input.workSessionIds,
    );
    this.pushAttachmentWhere(
      where,
      [AttachmentEntityType.DOCUMENT],
      input.documentIds,
    );

    return this.prisma.attachment.findMany({
      where: { OR: where },
      select: {
        id: true,
        entityType: true,
        entityId: true,
        category: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        isPrimary: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  private pushDocumentWhere(
    where: Prisma.GeneratedDocumentWhereInput[],
    entityTypes: DocumentEntityType[],
    entityIds: string[],
  ): void {
    if (entityIds.length === 0) {
      return;
    }

    where.push({
      entityType: { in: entityTypes },
      entityId: { in: entityIds },
    });
  }

  private pushAttachmentWhere(
    where: Prisma.AttachmentWhereInput[],
    entityTypes: AttachmentEntityType[],
    entityIds: string[],
  ): void {
    if (entityIds.length === 0) {
      return;
    }

    where.push({
      entityType: { in: entityTypes },
      entityId: { in: entityIds },
    });
  }

  private toExportPrivacyRequest(
    request: PrivacyRequestRecord,
  ): Record<string, unknown> {
    const { internalNotes: _internalNotes, ...exportableRequest } = request;
    return exportableRequest;
  }
}
