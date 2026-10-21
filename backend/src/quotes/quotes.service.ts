import {
  BadRequestException,
  ConflictException,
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
  QuoteCreationMode,
  QuoteItemType,
  QuoteStatus,
  UserRole,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import {
  businessDatePart,
  resolveBusinessTimeZone,
} from '../common/time/business-day';
import {
  AttachmentResponse,
  AttachmentsService,
} from '../attachments/attachments.service';
import { DocumentPdfService } from '../documents/document-pdf.service';
import {
  QuoteDocumentSnapshot,
  toJsonInput,
} from '../documents/documents.types';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateQuoteDto, CreateQuoteItemDto } from './dto/create-quote.dto';
import { ListQuotesQueryDto } from './dto/list-quotes-query.dto';
import { UpdateQuoteDto } from './dto/update-quote.dto';

const quoteSummarySelect = {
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
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      items: true,
    },
  },
} satisfies Prisma.QuoteSelect;

const quoteDetailSelect = {
  ...quoteSummarySelect,
  notes: true,
  terms: true,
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
    orderBy: [
      {
        sortOrder: 'asc',
      },
      {
        createdAt: 'asc',
      },
    ],
  },
  createdBy: {
    select: {
      id: true,
      name: true,
      role: true,
      active: true,
    },
  },
  workSession: {
    select: {
      professionalId: true,
    },
  },
} satisfies Prisma.QuoteSelect;

const quoteDocumentSelect = {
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

const tutorSnapshotSelect = {
  id: true,
  firstName: true,
  lastName: true,
  phone: true,
  email: true,
} satisfies Prisma.TutorSelect;

const petSnapshotSelect = {
  id: true,
  name: true,
  tutorId: true,
  tutor: {
    select: tutorSnapshotSelect,
  },
} satisfies Prisma.PetSelect;

const workSessionQuoteSourceSelect = {
  id: true,
  petId: true,
  tutorId: true,
  professionalId: true,
  petNameSnapshot: true,
  tutorNameSnapshot: true,
  tutorPhoneSnapshot: true,
  tutorEmailSnapshot: true,
  professionalNameSnapshot: true,
} satisfies Prisma.WorkSessionSelect;

const serviceSnapshotSelect = {
  id: true,
  name: true,
  description: true,
  priceCents: true,
  active: true,
} satisfies Prisma.ServiceSelect;

const productQuoteSnapshotSelect = {
  id: true,
  internalCode: true,
  barcode: true,
  name: true,
  salePriceCents: true,
  unitOfMeasure: true,
  active: true,
} satisfies Prisma.ProductSelect;

type QuoteSummaryRecord = Prisma.QuoteGetPayload<{
  select: typeof quoteSummarySelect;
}>;

type QuoteDetailRecord = Prisma.QuoteGetPayload<{
  select: typeof quoteDetailSelect;
}>;

type QuoteGeneratedDocumentRecord = Prisma.GeneratedDocumentGetPayload<{
  select: typeof quoteDocumentSelect;
}>;

type TutorSnapshot = Prisma.TutorGetPayload<{
  select: typeof tutorSnapshotSelect;
}>;

type PetSnapshot = Prisma.PetGetPayload<{
  select: typeof petSnapshotSelect;
}>;

type WorkSessionQuoteSource = Prisma.WorkSessionGetPayload<{
  select: typeof workSessionQuoteSourceSelect;
}>;

type ServiceSnapshot = Prisma.ServiceGetPayload<{
  select: typeof serviceSnapshotSelect;
}>;

type ProductQuoteSnapshot = Prisma.ProductGetPayload<{
  select: typeof productQuoteSnapshotSelect;
}>;

type AuthenticatedActor = {
  id: string;
  role: UserRole;
};

type QuoteSource = {
  tutorId: string | null;
  petId: string | null;
  workSessionId: string | null;
  customerNameSnapshot: string | null;
  customerPhoneSnapshot: string | null;
  customerEmailSnapshot: string | null;
  subjectNameSnapshot: string | null;
  professionalNameSnapshot: string;
};

type PreparedQuoteItem = {
  itemType: QuoteItemType;
  serviceId: string | null;
  productId: string | null;
  description: string;
  productNameSnapshot: string | null;
  productInternalCodeSnapshot: string | null;
  productBarcodeSnapshot: string | null;
  productUnitOfMeasureSnapshot: ProductQuoteSnapshot['unitOfMeasure'] | null;
  quantity: Prisma.Decimal;
  unitPriceCents: number;
  lineTotalCents: number;
  sortOrder: number;
};

export type QuoteOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

@Injectable()
export class QuotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
    private readonly attachments: AttachmentsService,
    private readonly pdf: DocumentPdfService,
  ) {}

  async findAll(query: ListQuotesQueryDto = {}, context?: QuoteOperationContext) {
    const actor = this.requireActor(context);
    const quotes = await this.prisma.quote.findMany({
      where: this.buildListWhere(query, actor),
      select: quoteSummarySelect,
      orderBy: [
        {
          issuedAt: 'desc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });

    return quotes.map((quote) => this.toSummaryResponse(quote));
  }

  async findOne(id: string, context?: QuoteOperationContext) {
    const actor = this.requireActor(context);
    const quote = await this.findAccessibleQuote(id, actor);
    return this.toDetailResponse(quote);
  }

  async createStandard(input: CreateQuoteDto, context?: QuoteOperationContext) {
    return this.create(input, QuoteCreationMode.STANDARD, context);
  }

  async createQuick(input: CreateQuoteDto, context?: QuoteOperationContext) {
    return this.create(input, QuoteCreationMode.QUICK, context);
  }

  async update(
    id: string,
    input: UpdateQuoteDto,
    context?: QuoteOperationContext,
  ) {
    const actor = this.requireActor(context);
    const currentQuote = await this.findAccessibleQuote(id, actor);

    if (currentQuote.status !== QuoteStatus.DRAFT) {
      await this.recordTransitionBlocked(
        currentQuote,
        currentQuote.status,
        currentQuote.status,
        'QUOTE_NOT_EDITABLE',
        actor,
        context,
      );
      throw new ConflictException({
        code: 'QUOTE_NOT_EDITABLE',
        message: 'Only DRAFT quotes can be edited.',
        details: {
          quoteId: currentQuote.id,
          status: currentQuote.status,
        },
      });
    }

    const hasFieldUpdate = this.hasQuoteFieldUpdate(input);
    const replacesItems = input.items !== undefined;

    if (!hasFieldUpdate && !replacesItems) {
      throw new BadRequestException({
        code: 'QUOTE_UPDATE_EMPTY',
        message: 'Provide at least one quote field or items array to update.',
      });
    }

    this.assertDiscountChangeAllowed(
      actor,
      input.discountCents,
      currentQuote.discountCents,
    );

    const source = await this.resolveQuoteSource(input, actor, currentQuote);
    const preparedItems = replacesItems
      ? await this.prepareItems(input.items ?? [])
      : undefined;
    const totals = this.calculateTotals(
      preparedItems
        ? this.sumLineTotals(preparedItems)
        : currentQuote.subtotalCents,
      input.discountCents ?? currentQuote.discountCents,
    );

    const updatedQuote = await this.prisma.$transaction(async (transaction) => {
      if (preparedItems) {
        await transaction.quoteItem.deleteMany({
          where: {
            quoteId: currentQuote.id,
          },
        });
      }

      await transaction.quote.update({
        where: {
          id: currentQuote.id,
        },
        data: {
          ...this.buildQuoteUpdateData(input, source),
          subtotalCents: totals.subtotalCents,
          discountCents: totals.discountCents,
          totalCents: totals.totalCents,
          items: preparedItems
            ? {
                create: preparedItems.map((item) =>
                  this.toQuoteItemCreateInput(item),
                ),
              }
            : undefined,
        },
        select: {
          id: true,
        },
      });

      return transaction.quote.findUniqueOrThrow({
        where: {
          id: currentQuote.id,
        },
        select: quoteDetailSelect,
      });
    });

    await this.recordMutation(
      'quote.updated',
      'Quote updated.',
      'Se actualizo la cotizacion.',
      updatedQuote,
      actor,
      context,
      undefined,
      currentQuote.discountCents,
    );

    return this.toDetailResponse(updatedQuote);
  }

  async send(id: string, context?: QuoteOperationContext) {
    return this.transition(
      id,
      QuoteStatus.SENT,
      [QuoteStatus.DRAFT],
      context,
      (quote) => {
        if (quote._count.items < 1) {
          throw new ConflictException({
            code: 'QUOTE_SEND_REQUIRES_ITEMS',
            message: 'A DRAFT quote needs at least one item before sending.',
          });
        }

        return {
          sentAt: new Date(),
        };
      },
    );
  }

  async accept(id: string, context?: QuoteOperationContext) {
    return this.transition(
      id,
      QuoteStatus.ACCEPTED,
      [QuoteStatus.SENT],
      context,
      () => ({
        acceptedAt: new Date(),
      }),
    );
  }

  async reject(id: string, context?: QuoteOperationContext) {
    return this.transition(
      id,
      QuoteStatus.REJECTED,
      [QuoteStatus.SENT],
      context,
      () => ({
        rejectedAt: new Date(),
      }),
    );
  }

  async cancel(id: string, context?: QuoteOperationContext) {
    return this.transition(
      id,
      QuoteStatus.CANCELLED,
      [QuoteStatus.DRAFT, QuoteStatus.SENT],
      context,
      () => ({
        cancelledAt: new Date(),
      }),
    );
  }

  async generateDocument(id: string, context?: QuoteOperationContext) {
    const actor = this.requireActor(context);
    const quote = await this.findAccessibleQuote(id, actor);
    const snapshot = await this.buildQuoteDocumentSnapshot(
      quote,
      actor.id,
    );
    const document = await this.prisma.generatedDocument.create({
      data: {
        templateId: null,
        templateType: DocumentTemplateType.OTHER,
        entityType: DocumentEntityType.QUOTE,
        entityId: quote.id,
        relatedEntityType: quote.workSessionId
          ? DocumentEntityType.WORK_SESSION
          : null,
        relatedEntityId: quote.workSessionId,
        snapshot: toJsonInput(snapshot),
        createdById: actor.id,
      },
      select: quoteDocumentSelect,
    });

    let attachment: AttachmentResponse | null = null;

    try {
      const pdf = await this.pdf.renderQuote(snapshot);
      attachment = await this.attachments.storeGeneratedPdf(
        document.id,
        AttachmentCategory.DOCUMENT,
        `cotizacion-${quote.number}.pdf`,
        pdf,
        context,
      );
      const completed = await this.prisma.generatedDocument.update({
        where: { id: document.id },
        data: { attachmentId: attachment.id },
        select: quoteDocumentSelect,
      });

      await this.recordDocumentGenerated(completed, quote, actor, context);
      return this.toGeneratedDocumentResponse(completed, attachment);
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

  async listDocuments(id: string, context?: QuoteOperationContext) {
    const actor = this.requireActor(context);
    const quote = await this.findAccessibleQuote(id, actor);
    const documents = await this.prisma.generatedDocument.findMany({
      where: {
        entityType: DocumentEntityType.QUOTE,
        entityId: quote.id,
      },
      select: quoteDocumentSelect,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return Promise.all(
      documents.map(async (document) => {
        if (!document.attachmentId) {
          throw new InternalServerErrorException({
            code: 'GENERATED_DOCUMENT_FILE_MISSING',
            message: 'Generated quote document does not have an attached PDF.',
          });
        }

        return this.toGeneratedDocumentResponse(
          document,
          await this.attachments.getAttachmentResponse(document.attachmentId),
        );
      }),
    );
  }

  private async create(
    input: CreateQuoteDto,
    creationMode: QuoteCreationMode,
    context?: QuoteOperationContext,
  ) {
    const actor = this.requireActor(context);
    this.assertDiscountChangeAllowed(actor, input.discountCents, 0);
    const [source, items, currencyCode] = await Promise.all([
      this.resolveQuoteSource(input, actor),
      this.prepareItems(input.items ?? []),
      this.resolveCurrencyCode(),
    ]);
    const totals = this.calculateTotals(
      this.sumLineTotals(items),
      input.discountCents ?? 0,
    );

    const quote = await this.prisma.quote.create({
      data: {
        number: await this.generateQuoteNumber(),
        status: QuoteStatus.DRAFT,
        creationMode,
        tutorId: source.tutorId,
        petId: source.petId,
        workSessionId: source.workSessionId,
        createdById: actor.id,
        validUntil: input.validUntil,
        customerNameSnapshot: source.customerNameSnapshot,
        customerPhoneSnapshot: source.customerPhoneSnapshot,
        customerEmailSnapshot: source.customerEmailSnapshot,
        subjectNameSnapshot: source.subjectNameSnapshot,
        professionalNameSnapshot: source.professionalNameSnapshot,
        currencyCode,
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        totalCents: totals.totalCents,
        notes: input.notes ?? null,
        terms: input.terms ?? null,
        items: {
          create: items.map((item) => this.toQuoteItemCreateInput(item)),
        },
      },
      select: quoteDetailSelect,
    });

    await this.recordMutation(
      creationMode === QuoteCreationMode.QUICK
        ? 'quote.quick_created'
        : 'quote.created',
      creationMode === QuoteCreationMode.QUICK
        ? 'Quick quote created.'
        : 'Quote created.',
      creationMode === QuoteCreationMode.QUICK
        ? 'Se creo una cotizacion rapida.'
        : 'Se creo una cotizacion.',
      quote,
      actor,
      context,
    );

    return this.toDetailResponse(quote);
  }

  private async transition(
    id: string,
    nextStatus: QuoteStatus,
    allowedPreviousStatuses: QuoteStatus[],
    context: QuoteOperationContext | undefined,
    buildData: (quote: QuoteDetailRecord) => Prisma.QuoteUncheckedUpdateInput,
  ) {
    const actor = this.requireActor(context);
    const quote = await this.findAccessibleQuote(id, actor);

    if (!allowedPreviousStatuses.includes(quote.status)) {
      await this.recordTransitionBlocked(
        quote,
        quote.status,
        nextStatus,
        'QUOTE_STATUS_TRANSITION_INVALID',
        actor,
        context,
      );
      throw new ConflictException({
        code: 'QUOTE_STATUS_TRANSITION_INVALID',
        message: 'This quote status transition is not allowed.',
        details: {
          quoteId: quote.id,
          currentStatus: quote.status,
          requestedStatus: nextStatus,
        },
      });
    }

    let transitionData: Prisma.QuoteUncheckedUpdateInput;
    try {
      transitionData = buildData(quote);
    } catch (error) {
      await this.recordTransitionBlocked(
        quote,
        quote.status,
        nextStatus,
        error instanceof ConflictException
          ? 'QUOTE_SEND_REQUIRES_ITEMS'
          : 'QUOTE_STATUS_TRANSITION_INVALID',
        actor,
        context,
      );
      throw error;
    }

    const updatedQuote = await this.prisma.quote.update({
      where: {
        id: quote.id,
      },
      data: {
        ...transitionData,
        status: nextStatus,
      },
      select: quoteDetailSelect,
    });

    await this.recordMutation(
      this.getTransitionAction(nextStatus),
      `Quote ${nextStatus.toLowerCase()}.`,
      this.getTransitionActivityTitle(nextStatus),
      updatedQuote,
      actor,
      context,
      quote.status,
    );

    return this.toDetailResponse(updatedQuote);
  }

  private requireActor(context?: QuoteOperationContext): AuthenticatedActor {
    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to use Quotes.',
      });
    }

    return {
      id: context.actorUserId,
      role: context.actorRole,
    };
  }

  private async findAccessibleQuote(
    id: string,
    actor: AuthenticatedActor,
  ): Promise<QuoteDetailRecord> {
    const quote = await this.prisma.quote.findUnique({
      where: {
        id,
      },
      select: quoteDetailSelect,
    });

    if (!quote) {
      throw new NotFoundException({
        code: 'QUOTE_NOT_FOUND',
        message: 'Quote not found.',
      });
    }

    if (
      actor.role === UserRole.STAFF &&
      quote.createdById !== actor.id &&
      quote.workSession?.professionalId !== actor.id
    ) {
      throw new ForbiddenException({
        code: 'QUOTE_MANAGEMENT_DENIED',
        message:
          'STAFF can only manage quotes they created or quotes linked to assigned WorkSessions.',
      });
    }

    return quote;
  }

  private buildListWhere(
    query: ListQuotesQueryDto,
    actor: AuthenticatedActor,
  ): Prisma.QuoteWhereInput {
    const where: Prisma.QuoteWhereInput = {};

    if (actor.role === UserRole.STAFF) {
      where.OR = [
        {
          createdById: actor.id,
        },
        {
          workSession: {
            professionalId: actor.id,
          },
        },
      ];
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.tutorId) {
      where.tutorId = query.tutorId;
    }

    if (query.petId) {
      where.petId = query.petId;
    }

    if (query.workSessionId) {
      where.workSessionId = query.workSessionId;
    }

    if (query.search) {
      const searchWhere = [
        {
          number: {
            contains: query.search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
        {
          customerNameSnapshot: {
            contains: query.search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
        {
          subjectNameSnapshot: {
            contains: query.search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
      ];
      where.AND = [...(where.AND ? this.toArray(where.AND) : []), { OR: searchWhere }];
    }

    return where;
  }

  private async resolveQuoteSource(
    input: CreateQuoteDto | UpdateQuoteDto,
    actor: AuthenticatedActor,
    currentQuote?: QuoteDetailRecord,
  ): Promise<QuoteSource> {
    const professional = await this.prisma.user.findUnique({
      where: {
        id: actor.id,
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!professional) {
      throw new UnauthorizedException({
        code: 'AUTH_USER_NOT_FOUND',
        message: 'Authenticated user no longer exists.',
      });
    }

    const requestedWorkSessionId =
      input.workSessionId !== undefined
        ? input.workSessionId
        : currentQuote?.workSessionId;
    const requestedPetId =
      input.petId !== undefined ? input.petId : currentQuote?.petId;
    const requestedTutorId =
      input.tutorId !== undefined ? input.tutorId : currentQuote?.tutorId;

    if (requestedWorkSessionId) {
      const workSession = await this.prisma.workSession.findUnique({
        where: {
          id: requestedWorkSessionId,
        },
        select: workSessionQuoteSourceSelect,
      });

      if (!workSession) {
        throw new NotFoundException({
          code: 'WORK_SESSION_NOT_FOUND',
          message: 'WorkSession not found for this Quote.',
        });
      }

      if (actor.role === UserRole.STAFF && workSession.professionalId !== actor.id) {
        throw new ForbiddenException({
          code: 'QUOTE_WORK_SESSION_ASSIGNMENT_DENIED',
          message:
            'STAFF can only link quotes to WorkSessions assigned to themselves.',
        });
      }

      if (requestedPetId && requestedPetId !== workSession.petId) {
        throw new BadRequestException({
          code: 'QUOTE_WORK_SESSION_PET_MISMATCH',
          message: 'Quote pet must match the linked WorkSession pet.',
        });
      }

      if (requestedTutorId && requestedTutorId !== workSession.tutorId) {
        throw new BadRequestException({
          code: 'QUOTE_WORK_SESSION_TUTOR_MISMATCH',
          message: 'Quote tutor must match the linked WorkSession tutor.',
        });
      }

      return {
        tutorId: workSession.tutorId,
        petId: workSession.petId,
        workSessionId: workSession.id,
        customerNameSnapshot: workSession.tutorNameSnapshot,
        customerPhoneSnapshot: workSession.tutorPhoneSnapshot,
        customerEmailSnapshot: workSession.tutorEmailSnapshot,
        subjectNameSnapshot: workSession.petNameSnapshot,
        professionalNameSnapshot: workSession.professionalNameSnapshot,
      };
    }

    const pet = requestedPetId ? await this.findPetSnapshot(requestedPetId) : null;
    const tutor = requestedTutorId
      ? await this.findTutorSnapshot(requestedTutorId)
      : pet?.tutor ?? null;

    if (pet && tutor && pet.tutorId !== tutor.id) {
      throw new BadRequestException({
        code: 'QUOTE_PET_TUTOR_MISMATCH',
        message: 'Quote pet must belong to the provided tutor.',
      });
    }

    return {
      tutorId: tutor?.id ?? null,
      petId: pet?.id ?? null,
      workSessionId: null,
      customerNameSnapshot:
        input.customerName ??
        this.formatTutorName(tutor) ??
        currentQuote?.customerNameSnapshot ??
        null,
      customerPhoneSnapshot:
        input.customerPhone ??
        tutor?.phone ??
        currentQuote?.customerPhoneSnapshot ??
        null,
      customerEmailSnapshot:
        input.customerEmail ??
        tutor?.email ??
        currentQuote?.customerEmailSnapshot ??
        null,
      subjectNameSnapshot:
        input.subjectName ??
        pet?.name ??
        currentQuote?.subjectNameSnapshot ??
        null,
      professionalNameSnapshot:
        currentQuote?.professionalNameSnapshot ?? professional.name,
    };
  }

  private async findTutorSnapshot(id: string): Promise<TutorSnapshot> {
    const tutor = await this.prisma.tutor.findUnique({
      where: {
        id,
      },
      select: tutorSnapshotSelect,
    });

    if (!tutor) {
      throw new NotFoundException({
        code: 'TUTOR_NOT_FOUND',
        message: 'Tutor not found for this Quote.',
      });
    }

    return tutor;
  }

  private async findPetSnapshot(id: string): Promise<PetSnapshot> {
    const pet = await this.prisma.pet.findUnique({
      where: {
        id,
      },
      select: petSnapshotSelect,
    });

    if (!pet) {
      throw new NotFoundException({
        code: 'PET_NOT_FOUND',
        message: 'Pet not found for this Quote.',
      });
    }

    return pet;
  }

  private async prepareItems(items: CreateQuoteItemDto[]) {
    const preparedItems: PreparedQuoteItem[] = [];

    for (const [index, item] of items.entries()) {
      if (item.itemType === QuoteItemType.SERVICE) {
        preparedItems.push(await this.prepareServiceItem(item, index));
      } else if (item.itemType === QuoteItemType.PRODUCT) {
        preparedItems.push(await this.prepareProductItem(item, index));
      } else if (item.itemType === QuoteItemType.MANUAL) {
        preparedItems.push(this.prepareManualItem(item, index));
      } else {
        throw new BadRequestException({
          code: 'QUOTE_ITEM_TYPE_UNSUPPORTED',
          message: 'Only SERVICE, PRODUCT and MANUAL quote items are supported.',
        });
      }
    }

    return preparedItems;
  }

  private async prepareServiceItem(
    item: CreateQuoteItemDto,
    index: number,
  ): Promise<PreparedQuoteItem> {
    if (!item.serviceId) {
      throw new BadRequestException({
        code: 'QUOTE_SERVICE_ITEM_REQUIRES_SERVICE',
        message: 'SERVICE quote items require serviceId.',
      });
    }

    const service = await this.prisma.service.findUnique({
      where: {
        id: item.serviceId,
      },
      select: serviceSnapshotSelect,
    });

    if (!service) {
      throw new NotFoundException({
        code: 'SERVICE_NOT_FOUND',
        message: 'Service not found for this Quote.',
      });
    }

    if (!service.active) {
      throw new ConflictException({
        code: 'QUOTE_SERVICE_INACTIVE',
        message: 'Only active Services can be quoted.',
      });
    }

    return this.buildPreparedItem({
      description: this.buildServiceDescription(service),
      itemType: QuoteItemType.SERVICE,
      quantity: item.quantity,
      productId: null,
      productNameSnapshot: null,
      productInternalCodeSnapshot: null,
      productBarcodeSnapshot: null,
      productUnitOfMeasureSnapshot: null,
      serviceId: service.id,
      sortOrder: item.sortOrder ?? index,
      unitPriceCents: service.priceCents ?? 0,
    });
  }

  private async prepareProductItem(
    item: CreateQuoteItemDto,
    index: number,
  ): Promise<PreparedQuoteItem> {
    if (!item.productId) {
      throw new BadRequestException({
        code: 'QUOTE_PRODUCT_ITEM_REQUIRES_PRODUCT',
        message: 'PRODUCT quote items require productId.',
      });
    }

    const product = await this.prisma.product.findUnique({
      where: {
        id: item.productId,
      },
      select: productQuoteSnapshotSelect,
    });

    if (!product) {
      throw new NotFoundException({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product not found for this Quote.',
      });
    }

    if (!product.active) {
      throw new ConflictException({
        code: 'QUOTE_PRODUCT_INACTIVE',
        message: 'Only active Products can be quoted.',
      });
    }

    return this.buildPreparedItem({
      description: product.name,
      itemType: QuoteItemType.PRODUCT,
      quantity: item.quantity,
      productId: product.id,
      productNameSnapshot: product.name,
      productInternalCodeSnapshot: product.internalCode,
      productBarcodeSnapshot: product.barcode,
      productUnitOfMeasureSnapshot: product.unitOfMeasure,
      serviceId: null,
      sortOrder: item.sortOrder ?? index,
      unitPriceCents: product.salePriceCents,
    });
  }

  private prepareManualItem(
    item: CreateQuoteItemDto,
    index: number,
  ): PreparedQuoteItem {
    if (!item.description) {
      throw new BadRequestException({
        code: 'QUOTE_MANUAL_ITEM_REQUIRES_DESCRIPTION',
        message: 'MANUAL quote items require description.',
      });
    }

    if (item.unitPriceCents === undefined) {
      throw new BadRequestException({
        code: 'QUOTE_MANUAL_ITEM_REQUIRES_PRICE',
        message: 'MANUAL quote items require unitPriceCents.',
      });
    }

    return this.buildPreparedItem({
      description: item.description,
      itemType: QuoteItemType.MANUAL,
      quantity: item.quantity,
      productId: null,
      productNameSnapshot: null,
      productInternalCodeSnapshot: null,
      productBarcodeSnapshot: null,
      productUnitOfMeasureSnapshot: null,
      serviceId: null,
      sortOrder: item.sortOrder ?? index,
      unitPriceCents: item.unitPriceCents,
    });
  }

  private buildPreparedItem(input: {
    description: string;
    itemType: QuoteItemType;
    quantity: number;
    productId: string | null;
    productNameSnapshot: string | null;
    productInternalCodeSnapshot: string | null;
    productBarcodeSnapshot: string | null;
    productUnitOfMeasureSnapshot: ProductQuoteSnapshot['unitOfMeasure'] | null;
    serviceId: string | null;
    sortOrder: number;
    unitPriceCents: number;
  }): PreparedQuoteItem {
    const quantity = new Prisma.Decimal(input.quantity.toString());
    const lineTotalCents = quantity
      .mul(input.unitPriceCents)
      .toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP)
      .toNumber();

    return {
      itemType: input.itemType,
      serviceId: input.serviceId,
      productId: input.productId,
      description: input.description,
      productNameSnapshot: input.productNameSnapshot,
      productInternalCodeSnapshot: input.productInternalCodeSnapshot,
      productBarcodeSnapshot: input.productBarcodeSnapshot,
      productUnitOfMeasureSnapshot: input.productUnitOfMeasureSnapshot,
      quantity,
      unitPriceCents: input.unitPriceCents,
      lineTotalCents,
      sortOrder: input.sortOrder,
    };
  }

  private sumLineTotals(items: PreparedQuoteItem[]): number {
    return items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  }

  // D9: fixed discount capped at the subtotal, so the total is never negative
  // (mirrors Quote_total_consistency_check).
  private calculateTotals(subtotalCents: number, discountCents: number) {
    if (discountCents > subtotalCents) {
      throw new BadRequestException({
        code: 'QUOTE_DISCOUNT_EXCEEDS_SUBTOTAL',
        message: 'Quote discount cannot exceed the subtotal.',
        details: { subtotalCents, discountCents },
      });
    }

    return {
      subtotalCents,
      discountCents,
      totalCents: subtotalCents - discountCents,
    };
  }

  // Only ADMIN applies or changes a discount; STAFF may resend the current value.
  private assertDiscountChangeAllowed(
    actor: AuthenticatedActor,
    requestedDiscountCents: number | undefined,
    currentDiscountCents: number,
  ): void {
    if (
      actor.role !== UserRole.ADMIN &&
      requestedDiscountCents !== undefined &&
      requestedDiscountCents !== currentDiscountCents
    ) {
      throw new ForbiddenException({
        code: 'QUOTE_DISCOUNT_ADMIN_ONLY',
        message: 'Only ADMIN can apply or change a quote discount.',
      });
    }
  }

  private toQuoteItemCreateInput(
    item: PreparedQuoteItem,
  ): Prisma.QuoteItemCreateWithoutQuoteInput {
    return {
      itemType: item.itemType,
      service: item.serviceId
        ? {
            connect: {
              id: item.serviceId,
            },
          }
        : undefined,
      product: item.productId
        ? {
            connect: {
              id: item.productId,
            },
          }
        : undefined,
      description: item.description,
      productNameSnapshot: item.productNameSnapshot,
      productInternalCodeSnapshot: item.productInternalCodeSnapshot,
      productBarcodeSnapshot: item.productBarcodeSnapshot,
      productUnitOfMeasureSnapshot: item.productUnitOfMeasureSnapshot,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
      sortOrder: item.sortOrder,
    };
  }

  private buildQuoteUpdateData(
    input: UpdateQuoteDto,
    source: QuoteSource,
  ): Prisma.QuoteUncheckedUpdateInput {
    const data: Prisma.QuoteUncheckedUpdateInput = {};

    if (input.tutorId !== undefined || input.petId !== undefined || input.workSessionId !== undefined || input.customerName !== undefined || input.customerPhone !== undefined || input.customerEmail !== undefined || input.subjectName !== undefined) {
      data.tutorId = source.tutorId;
      data.petId = source.petId;
      data.workSessionId = source.workSessionId;
      data.customerNameSnapshot = source.customerNameSnapshot;
      data.customerPhoneSnapshot = source.customerPhoneSnapshot;
      data.customerEmailSnapshot = source.customerEmailSnapshot;
      data.subjectNameSnapshot = source.subjectNameSnapshot;
      data.professionalNameSnapshot = source.professionalNameSnapshot;
    }

    if (input.validUntil !== undefined) {
      data.validUntil = input.validUntil;
    }

    if (input.notes !== undefined) {
      data.notes = input.notes;
    }

    if (input.terms !== undefined) {
      data.terms = input.terms;
    }

    return data;
  }

  private hasQuoteFieldUpdate(input: UpdateQuoteDto): boolean {
    return [
      input.tutorId,
      input.petId,
      input.workSessionId,
      input.customerName,
      input.customerPhone,
      input.customerEmail,
      input.subjectName,
      input.validUntil,
      input.notes,
      input.terms,
      input.discountCents,
    ].some((value) => value !== undefined);
  }

  private async resolveCurrencyCode(): Promise<string> {
    const settings = await this.prisma.businessSettings.findUnique({
      where: {
        id: 'default',
      },
      select: {
        currencyCode: true,
      },
    });

    return settings?.currencyCode ?? 'CLP';
  }

  private async buildQuoteDocumentSnapshot(
    quote: QuoteDetailRecord,
    actorUserId: string,
  ): Promise<QuoteDocumentSnapshot> {
    const [settings, generator] = await Promise.all([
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
      this.prisma.user.findUnique({
        where: { id: actorUserId },
        select: { id: true, name: true },
      }),
    ]);

    if (!generator) {
      throw new UnauthorizedException({
        code: 'AUTH_USER_NOT_FOUND',
        message: 'Authenticated user no longer exists.',
      });
    }

    const contact =
      [settings?.contactEmail, settings?.contactPhone, settings?.contactAddress]
        .filter(Boolean)
        .join(' | ') || null;

    return {
      schemaVersion: 1,
      subject: {
        entityType: DocumentEntityType.QUOTE,
        entityId: quote.id,
        relatedEntityType: quote.workSessionId
          ? DocumentEntityType.WORK_SESSION
          : null,
        relatedEntityId: quote.workSessionId,
      },
      business: {
        name: settings?.businessName ?? 'VetLite',
        contact,
        timeZone: settings?.timeZone ?? 'America/Santiago',
        primaryColor: settings?.primaryColor ?? null,
        secondaryColor: settings?.secondaryColor ?? null,
        logoUrl: settings?.logoUrl ?? null,
      },
      generatedBy: generator,
      generatedAt: new Date().toISOString(),
      quote: {
        id: quote.id,
        number: quote.number,
        status: quote.status,
        creationMode: quote.creationMode,
        issuedAt: quote.issuedAt.toISOString(),
        validUntil: quote.validUntil?.toISOString() ?? null,
        customerNameSnapshot: quote.customerNameSnapshot,
        customerPhoneSnapshot: quote.customerPhoneSnapshot,
        customerEmailSnapshot: quote.customerEmailSnapshot,
        subjectNameSnapshot: quote.subjectNameSnapshot,
        professionalNameSnapshot: quote.professionalNameSnapshot,
        currencyCode: quote.currencyCode,
        subtotalCents: quote.subtotalCents,
        discountCents: quote.discountCents,
        totalCents: quote.totalCents,
        notes: quote.notes,
        terms: quote.terms,
        items: quote.items.map((item) => ({
          description: item.description,
          itemType: item.itemType,
          lineTotalCents: item.lineTotalCents,
          productBarcodeSnapshot: item.productBarcodeSnapshot,
          productInternalCodeSnapshot: item.productInternalCodeSnapshot,
          productNameSnapshot: item.productNameSnapshot,
          productUnitOfMeasureSnapshot: item.productUnitOfMeasureSnapshot,
          quantity: item.quantity.toFixed(3),
          sortOrder: item.sortOrder,
          unitPriceCents: item.unitPriceCents,
        })),
      },
      legend:
        'Cotizacion no tributaria. No valida como boleta, factura ni comprobante de pago.',
    };
  }

  private async generateQuoteNumber(): Promise<string> {
    // Business date (BusinessSettings.timeZone), matching the issue date shown
    // in the quote PDF instead of the UTC day.
    const settings = await this.prisma.businessSettings.findUnique({
      where: { id: 'default' },
      select: { timeZone: true },
    });
    const datePart = businessDatePart(
      new Date(),
      resolveBusinessTimeZone(settings?.timeZone),
    );

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
      const number = `Q-${datePart}-${suffix}`;
      const existing = await this.prisma.quote.findUnique({
        where: {
          number,
        },
        select: {
          id: true,
        },
      });

      if (!existing) {
        return number;
      }
    }

    throw new ConflictException({
      code: 'QUOTE_NUMBER_GENERATION_FAILED',
      message: 'Could not generate a unique quote number.',
    });
  }

  private buildServiceDescription(service: ServiceSnapshot): string {
    return service.description
      ? `${service.name} - ${service.description}`.slice(0, 500)
      : service.name;
  }

  private formatTutorName(tutor: TutorSnapshot | null): string | null {
    if (!tutor) {
      return null;
    }

    return `${tutor.firstName} ${tutor.lastName}`.trim();
  }

  private getTransitionAction(
    status: QuoteStatus,
  ): 'quote.sent' | 'quote.accepted' | 'quote.rejected' | 'quote.cancelled' {
    if (status === QuoteStatus.SENT) {
      return 'quote.sent';
    }
    if (status === QuoteStatus.ACCEPTED) {
      return 'quote.accepted';
    }
    if (status === QuoteStatus.REJECTED) {
      return 'quote.rejected';
    }
    return 'quote.cancelled';
  }

  private getTransitionActivityTitle(status: QuoteStatus): string {
    if (status === QuoteStatus.SENT) {
      return 'Se envio la cotizacion.';
    }
    if (status === QuoteStatus.ACCEPTED) {
      return 'Se acepto la cotizacion.';
    }
    if (status === QuoteStatus.REJECTED) {
      return 'Se rechazo la cotizacion.';
    }
    return 'Se cancelo la cotizacion.';
  }

  private async recordMutation(
    action:
      | 'quote.created'
      | 'quote.quick_created'
      | 'quote.updated'
      | 'quote.sent'
      | 'quote.accepted'
      | 'quote.rejected'
      | 'quote.cancelled',
    message: string,
    activityTitle: string,
    quote: QuoteDetailRecord,
    actor: AuthenticatedActor,
    context?: QuoteOperationContext,
    previousStatus?: QuoteStatus,
    previousDiscountCents?: number,
  ): Promise<void> {
    const metadata = {
      ...this.buildSafeMetadata(quote, previousStatus),
      ...(previousDiscountCents !== undefined &&
      previousDiscountCents !== quote.discountCents
        ? { previousDiscountCents, newDiscountCents: quote.discountCents }
        : {}),
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'Quote',
      entityId: quote.id,
      layer: 'service',
      module: 'quotes',
      context,
      metadata,
    });

    await this.recordActivityForRelatedEntities(
      action,
      activityTitle,
      quote,
      actor,
      metadata,
    );
  }

  private async recordTransitionBlocked(
    quote: QuoteDetailRecord,
    previousStatus: QuoteStatus,
    requestedStatus: QuoteStatus,
    code: string,
    actor: AuthenticatedActor,
    context?: QuoteOperationContext,
  ): Promise<void> {
    await this.systemEvents.recordAudit({
      action: 'quote.transition_blocked',
      message: 'Quote transition blocked.',
      actorUserId: actor.id,
      entityType: 'Quote',
      entityId: quote.id,
      layer: 'service',
      module: 'quotes',
      context,
      metadata: {
        quoteId: quote.id,
        previousStatus,
        requestedStatus,
        code,
        creationMode: quote.creationMode,
        itemCount: quote._count.items,
        subtotalCents: quote.subtotalCents,
        totalCents: quote.totalCents,
        hasTutor: Boolean(quote.tutorId),
        hasPet: Boolean(quote.petId),
        hasWorkSession: Boolean(quote.workSessionId),
      },
    });
  }

  private async recordActivityForRelatedEntities(
    action: string,
    title: string,
    quote: QuoteDetailRecord,
    actor: AuthenticatedActor,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    await this.activityLogs.record({
      entityType: ActivityLogEntityType.QUOTE,
      entityId: quote.id,
      actorUserId: actor.id,
      action,
      title,
      metadata,
    });

    const relatedTargets: Array<{
      entityType: ActivityLogEntityType;
      entityId: string;
    }> = [];

    if (quote.tutorId) {
      relatedTargets.push({
        entityType: ActivityLogEntityType.CUSTOMER,
        entityId: quote.tutorId,
      });
    }

    if (quote.petId) {
      relatedTargets.push({
        entityType: ActivityLogEntityType.SUBJECT,
        entityId: quote.petId,
      });
    }

    if (quote.workSessionId) {
      relatedTargets.push({
        entityType: ActivityLogEntityType.WORK_SESSION,
        entityId: quote.workSessionId,
      });
    }

    for (const target of relatedTargets) {
      await this.activityLogs.record({
        ...target,
        actorUserId: actor.id,
        action,
        title,
        metadata,
      });
    }
  }

  private async recordDocumentGenerated(
    document: QuoteGeneratedDocumentRecord,
    quote: QuoteDetailRecord,
    actor: AuthenticatedActor,
    context?: QuoteOperationContext,
  ): Promise<void> {
    const metadata = {
      ...this.buildSafeMetadata(quote),
      documentId: document.id,
      templateType: document.templateType,
      hasNotes: Boolean(quote.notes),
      hasTerms: Boolean(quote.terms),
    };

    await this.systemEvents.recordAudit({
      action: 'quote.document_generated',
      message: 'Quote PDF document generated.',
      actorUserId: actor.id,
      entityType: 'Quote',
      entityId: quote.id,
      layer: 'service',
      module: 'quotes',
      context,
      metadata,
    });

    await this.recordActivityForRelatedEntities(
      'quote.document_generated',
      'Se genero un PDF de cotizacion.',
      quote,
      actor,
      metadata,
    );
  }

  private buildSafeMetadata(
    quote: QuoteDetailRecord,
    previousStatus?: QuoteStatus,
  ) {
    return {
      quoteId: quote.id,
      previousStatus,
      newStatus: quote.status,
      creationMode: quote.creationMode,
      itemCount: quote._count.items,
      itemTypes: this.getItemTypes(quote),
      productItemCount: quote.items.filter(
        (item) => item.itemType === QuoteItemType.PRODUCT,
      ).length,
      productIds: quote.items
        .filter((item) => item.itemType === QuoteItemType.PRODUCT)
        .map((item) => item.productId)
        .filter(Boolean),
      quantitiesByItemType: this.getQuantitiesByItemType(quote),
      subtotalCents: quote.subtotalCents,
      discountCents: quote.discountCents,
      totalCents: quote.totalCents,
      hasTutor: Boolean(quote.tutorId),
      hasPet: Boolean(quote.petId),
      hasWorkSession: Boolean(quote.workSessionId),
      hasProductBarcodes: quote.items.some(
        (item) =>
          item.itemType === QuoteItemType.PRODUCT &&
          Boolean(item.productBarcodeSnapshot),
      ),
    };
  }

  private toSummaryResponse(quote: QuoteSummaryRecord) {
    const { _count, ...fields } = quote;

    return {
      ...fields,
      itemCount: _count.items,
    };
  }

  private toDetailResponse(quote: QuoteDetailRecord) {
    const { _count, items, workSession: _workSession, ...fields } = quote;

    return {
      ...fields,
      itemCount: _count.items,
      items: items.map((item) => ({
        ...item,
        quantity: item.quantity.toFixed(3),
      })),
    };
  }

  private getItemTypes(quote: QuoteDetailRecord) {
    return [...new Set(quote.items.map((item) => item.itemType))];
  }

  private getQuantitiesByItemType(quote: QuoteDetailRecord) {
    return quote.items.reduce<Record<string, string>>((accumulator, item) => {
      const current = new Prisma.Decimal(accumulator[item.itemType] ?? '0');
      accumulator[item.itemType] = current.plus(item.quantity).toFixed(3);
      return accumulator;
    }, {});
  }

  private toGeneratedDocumentResponse(
    document: QuoteGeneratedDocumentRecord,
    attachment: AttachmentResponse,
  ) {
    const { attachmentId: _attachmentId, template, ...publicDocument } = document;

    return {
      ...publicDocument,
      templateName: template?.name ?? null,
      attachment,
      downloadUrl: `/documents/${document.id}/file`,
    };
  }

  private toArray<T>(value: T | T[]): T[] {
    return Array.isArray(value) ? value : [value];
  }
}
