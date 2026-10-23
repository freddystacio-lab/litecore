import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  AppointmentStatus,
  InventoryMovementReason,
  InventoryMovementSourceType,
  InventoryMovementType,
  Prisma,
  UserRole,
  WorkSessionStatus,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import {
  businessDateOf,
  resolveBusinessTimeZone,
} from '../common/time/business-day';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { ListWorkSessionsQueryDto } from './dto/list-work-sessions-query.dto';
import { AddWorkSessionServiceDto } from './dto/add-work-session-service.dto';
import { AddWorkSessionProductDto } from './dto/add-work-session-product.dto';
import { CancelWorkSessionDto } from './dto/cancel-work-session.dto';
import { CompleteWorkSessionDto } from './dto/complete-work-session.dto';
import { StartDirectWorkSessionDto } from './dto/start-direct-work-session.dto';
import { StartFromAppointmentDto } from './dto/start-from-appointment.dto';
import { UpdateWorkSessionProductDto } from './dto/update-work-session-product.dto';
import { UpdateWorkSessionServiceDto } from './dto/update-work-session-service.dto';

const workSessionFields = {
  id: true,
  status: true,
  startedAt: true,
  closedAt: true,
  appointmentId: true,
  petId: true,
  tutorId: true,
  professionalId: true,
  petNameSnapshot: true,
  petSpeciesSnapshot: true,
  tutorNameSnapshot: true,
  tutorPhoneSnapshot: true,
  tutorEmailSnapshot: true,
  professionalNameSnapshot: true,
  createdAt: true,
  updatedAt: true,
} as const;

const workSessionCounts = {
  select: {
    reminders: true,
    services: true,
    products: true,
  },
} as const;

const workSessionSummarySelect = {
  ...workSessionFields,
  cancellationReason: true,
  clinicalRecord: {
    select: {
      id: true,
    },
  },
  _count: workSessionCounts,
} satisfies Prisma.WorkSessionSelect;

const workSessionDetailSelect = {
  ...workSessionFields,
  cancellationReason: true,
  cancelledById: true,
  cancelledByNameSnapshot: true,
  appointment: {
    select: {
      id: true,
      status: true,
      startAt: true,
      endAt: true,
      serviceId: true,
    },
  },
  pet: {
    select: {
      id: true,
      name: true,
      species: true,
      breed: true,
      sex: true,
      birthDate: true,
      weightKg: true,
      tutorId: true,
    },
  },
  tutor: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      email: true,
    },
  },
  professional: {
    select: {
      id: true,
      name: true,
      role: true,
      active: true,
    },
  },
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
    orderBy: {
      createdAt: 'asc',
    },
  },
  products: {
    select: {
      id: true,
      workSessionId: true,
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
    orderBy: {
      createdAt: 'asc',
    },
  },
  clinicalRecord: {
    select: {
      id: true,
    },
  },
  _count: workSessionCounts,
} satisfies Prisma.WorkSessionSelect;

const sourcePetSelect = {
  id: true,
  name: true,
  species: true,
  tutorId: true,
  tutor: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      email: true,
    },
  },
} satisfies Prisma.PetSelect;

const professionalSelect = {
  id: true,
  name: true,
  active: true,
} satisfies Prisma.UserSelect;

const cancellationActorSelect = {
  id: true,
  name: true,
} satisfies Prisma.UserSelect;

const performedServiceSelect = {
  id: true,
  workSessionId: true,
  serviceId: true,
  serviceNameSnapshot: true,
  serviceDescriptionSnapshot: true,
  unitPriceCentsSnapshot: true,
  quantity: true,
  createdAt: true,
} satisfies Prisma.WorkSessionServiceSelect;

const workSessionProductSelect = {
  id: true,
  workSessionId: true,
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
} satisfies Prisma.WorkSessionProductSelect;

const catalogServiceSnapshotSelect = {
  id: true,
  name: true,
  description: true,
  priceCents: true,
  active: true,
} satisfies Prisma.ServiceSelect;

const catalogProductSnapshotSelect = {
  id: true,
  name: true,
  internalCode: true,
  barcode: true,
  salePriceCents: true,
  unitOfMeasure: true,
  active: true,
  controlsStock: true,
  currentStock: true,
} satisfies Prisma.ProductSelect;

const productMovementAuditSelect = {
  id: true,
  productId: true,
  type: true,
  quantityDelta: true,
  stockBefore: true,
  stockAfter: true,
  reason: true,
  sourceType: true,
  sourceId: true,
} satisfies Prisma.InventoryMovementSelect;

const manageableWorkSessionSelect = {
  id: true,
  status: true,
  professionalId: true,
} satisfies Prisma.WorkSessionSelect;

const completionWorkSessionSelect = {
  id: true,
  status: true,
  professionalId: true,
  petId: true,
  appointmentId: true,
  petNameSnapshot: true,
  clinicalRecord: {
    select: {
      id: true,
    },
  },
} satisfies Prisma.WorkSessionSelect;

const clinicalRecordForCompletionSelect = {
  id: true,
  petId: true,
  workSessionId: true,
} satisfies Prisma.ClinicalRecordSelect;

const validAppointmentStatuses: AppointmentStatus[] = [
  AppointmentStatus.SCHEDULED,
  AppointmentStatus.CONFIRMED,
];

type WorkSessionSummaryRecord = Prisma.WorkSessionGetPayload<{
  select: typeof workSessionSummarySelect;
}>;

type WorkSessionDetailRecord = Prisma.WorkSessionGetPayload<{
  select: typeof workSessionDetailSelect;
}>;

type SourcePet = Prisma.PetGetPayload<{
  select: typeof sourcePetSelect;
}>;

type Professional = Prisma.UserGetPayload<{
  select: typeof professionalSelect;
}>;

type CancellationActor = Prisma.UserGetPayload<{
  select: typeof cancellationActorSelect;
}>;

type PerformedService = Prisma.WorkSessionServiceGetPayload<{
  select: typeof performedServiceSelect;
}>;

type WorkSessionProduct = Prisma.WorkSessionProductGetPayload<{
  select: typeof workSessionProductSelect;
}>;

type CatalogProductSnapshot = Prisma.ProductGetPayload<{
  select: typeof catalogProductSnapshotSelect;
}>;

type ProductMovementAudit = Prisma.InventoryMovementGetPayload<{
  select: typeof productMovementAuditSelect;
}>;

type ManageableWorkSession = Prisma.WorkSessionGetPayload<{
  select: typeof manageableWorkSessionSelect;
}>;

type CompletionWorkSession = Prisma.WorkSessionGetPayload<{
  select: typeof completionWorkSessionSelect;
}>;

type ClinicalRecordForCompletion = Prisma.ClinicalRecordGetPayload<{
  select: typeof clinicalRecordForCompletionSelect;
}>;

type AuthenticatedActor = {
  id: string;
  role: UserRole;
};

type LockedWorkSessionProduct = {
  id: string;
  active: boolean;
  controlsStock: boolean;
  currentStock: Prisma.Decimal;
  name: string;
  internalCode: string | null;
  barcode: string | null;
  salePriceCents: number;
  unitOfMeasure: CatalogProductSnapshot['unitOfMeasure'];
};

export type WorkSessionOperationContext = SystemEventContext & {
  actorUserId?: string;
  actorRole?: UserRole;
};

@Injectable()
export class WorkSessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  async findAll(query: ListWorkSessionsQueryDto = {}) {
    const workSessions = await this.prisma.workSession.findMany({
      where: this.buildListWhere(query),
      select: workSessionSummarySelect,
      orderBy: [
        {
          status: 'asc',
        },
        {
          startedAt: 'desc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });

    return workSessions.map((workSession) =>
      this.toSummaryResponse(workSession),
    );
  }

  async findOne(id: string) {
    const workSession = await this.prisma.workSession.findUnique({
      where: {
        id,
      },
      select: workSessionDetailSelect,
    });

    if (!workSession) {
      throw new NotFoundException({
        code: 'WORK_SESSION_NOT_FOUND',
        message: 'WorkSession not found.',
      });
    }

    return this.toDetailResponse(workSession);
  }

  async startDirect(
    input: StartDirectWorkSessionDto,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const [pet, professional] = await Promise.all([
      this.findSourcePet(input.petId),
      this.resolveProfessional(input.professionalId, actor),
    ]);

    const workSession = await this.prisma.workSession.create({
      data: this.buildCreateData(pet, professional),
      select: workSessionDetailSelect,
    });

    await this.recordStarted(
      'work_session.started_direct',
      'WorkSession started directly.',
      'Se inicio una atencion directa.',
      workSession,
      actor,
      context,
    );

    return this.toDetailResponse(workSession);
  }

  async startFromAppointment(
    appointmentId: string,
    input: StartFromAppointmentDto = {},
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const appointment = await this.prisma.appointment.findUnique({
      where: {
        id: appointmentId,
      },
      select: {
        id: true,
        status: true,
        workSession: {
          select: {
            id: true,
          },
        },
        pet: {
          select: sourcePetSelect,
        },
      },
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Appointment not found for this WorkSession.',
      });
    }

    if (!validAppointmentStatuses.includes(appointment.status)) {
      throw new ConflictException({
        code: 'WORK_SESSION_APPOINTMENT_STATUS_INVALID',
        message:
          'Only SCHEDULED or CONFIRMED appointments can start a WorkSession.',
        details: {
          appointmentId: appointment.id,
          status: appointment.status,
        },
      });
    }

    if (appointment.workSession) {
      this.throwAppointmentAlreadyUsed(appointment.id);
    }

    const professional = await this.resolveProfessional(
      input.professionalId,
      actor,
    );

    let workSession: WorkSessionDetailRecord;
    try {
      workSession = await this.prisma.workSession.create({
        data: this.buildCreateData(
          appointment.pet,
          professional,
          appointment.id,
        ),
        select: workSessionDetailSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        this.throwAppointmentAlreadyUsed(appointment.id);
      }

      throw error;
    }

    await this.recordStarted(
      'work_session.started_from_appointment',
      'WorkSession started from an appointment.',
      'Se inicio una atencion desde una cita.',
      workSession,
      actor,
      context,
    );

    return this.toDetailResponse(workSession);
  }

  async cancel(
    workSessionId: string,
    input: CancelWorkSessionDto,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const [workSession, cancellationActor] = await Promise.all([
      this.findManageableWorkSession(workSessionId, actor),
      this.findCancellationActor(actor.id),
    ]);
    const closedAt = new Date();

    const cancelledWorkSession = await this.prisma.$transaction(
      async (transaction) => {
        const updated = await transaction.workSession.updateMany({
          where: {
            id: workSession.id,
            status: WorkSessionStatus.IN_PROGRESS,
          },
          data: {
            status: WorkSessionStatus.CANCELLED,
            cancellationReason: input.cancellationReason,
            cancelledById: cancellationActor.id,
            cancelledByNameSnapshot: cancellationActor.name,
            closedAt,
          },
        });

        if (updated.count !== 1) {
          this.throwNotInProgress(workSession.id, workSession.status);
        }

        return transaction.workSession.findUniqueOrThrow({
          where: {
            id: workSession.id,
          },
          select: workSessionDetailSelect,
        });
      },
    );

    await this.recordCancelled(cancelledWorkSession, actor, context);

    return this.toDetailResponse(cancelledWorkSession);
  }

  async complete(
    workSessionId: string,
    input: CompleteWorkSessionDto,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const workSession = await this.findCompletableWorkSession(
      workSessionId,
      actor,
    );
    const closedAt = new Date();

    const result = await this.prisma.$transaction(async (transaction) => {
      const currentWorkSession = await transaction.workSession.findUnique({
        where: {
          id: workSession.id,
        },
        select: completionWorkSessionSelect,
      });

      if (!currentWorkSession) {
        throw new NotFoundException({
          code: 'WORK_SESSION_NOT_FOUND',
          message: 'WorkSession not found.',
        });
      }

      if (currentWorkSession.status !== WorkSessionStatus.IN_PROGRESS) {
        this.throwNotInProgress(
          currentWorkSession.id,
          currentWorkSession.status,
        );
      }

      const clinicalRecordResult =
        await this.ensureClinicalRecordForCompletion(
          transaction,
          currentWorkSession,
          input,
          actor,
          closedAt,
        );

      const appointmentCompleted = await this.completeLinkedAppointment(
        transaction,
        currentWorkSession.appointmentId,
      );

      const updated = await transaction.workSession.updateMany({
        where: {
          id: currentWorkSession.id,
          status: WorkSessionStatus.IN_PROGRESS,
        },
        data: {
          status: WorkSessionStatus.COMPLETED,
          closedAt,
        },
      });

      if (updated.count !== 1) {
        this.throwNotInProgress(
          currentWorkSession.id,
          currentWorkSession.status,
        );
      }

      const completedWorkSession =
        await transaction.workSession.findUniqueOrThrow({
          where: {
            id: currentWorkSession.id,
          },
          select: workSessionDetailSelect,
        });

      return {
        workSession: completedWorkSession,
        clinicalRecordId: clinicalRecordResult.clinicalRecordId,
        createdClinicalRecord: clinicalRecordResult.created,
        associatedClinicalRecord: clinicalRecordResult.associated,
        updatedClinicalRecord: clinicalRecordResult.updated,
        appointmentCompleted,
      };
    });

    await this.recordCompleted(
      result.workSession,
      actor,
      {
        clinicalRecordId: result.clinicalRecordId,
        createdClinicalRecord: result.createdClinicalRecord,
        associatedClinicalRecord: result.associatedClinicalRecord,
        updatedClinicalRecord: result.updatedClinicalRecord,
        appointmentCompleted: result.appointmentCompleted,
      },
      context,
    );

    return this.toDetailResponse(result.workSession);
  }

  async listProducts(workSessionId: string) {
    await this.ensureWorkSessionExists(workSessionId);
    const products = await this.prisma.workSessionProduct.findMany({
      where: {
        workSessionId,
      },
      select: workSessionProductSelect,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    return products.map((product) => this.toWorkSessionProductResponse(product));
  }

  async addProduct(
    workSessionId: string,
    input: AddWorkSessionProductDto,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const workSession = await this.findManageableWorkSession(
      workSessionId,
      actor,
    );
    const quantity = this.toDecimal(input.quantity);

    const result = await this.prisma.$transaction(
      async (transaction) => {
        const product = await this.lockProduct(input.productId, transaction);
        await this.ensureCatalogProductCanBeUsed(product, actor, context);

        const workSessionProduct =
          await transaction.workSessionProduct.create({
            data: {
              workSessionId: workSession.id,
              productId: product.id,
              productNameSnapshot: product.name,
              productInternalCodeSnapshot: product.internalCode,
              productBarcodeSnapshot: product.barcode,
              productUnitOfMeasureSnapshot: product.unitOfMeasure,
              unitPriceCentsSnapshot: product.salePriceCents,
              quantity,
              createdById: actor.id,
            },
            select: workSessionProductSelect,
          });

        if (!product.controlsStock) {
          return {
            workSessionProduct,
            movement: null,
          };
        }

        const stockBefore = product.currentStock;
        const quantityDelta = quantity.negated();
        const stockAfter = stockBefore.plus(quantityDelta);
        await this.ensureStockAfterAllowed(
          product.id,
          stockAfter,
          actor,
          context,
        );

        await transaction.product.update({
          where: { id: product.id },
          data: { currentStock: stockAfter },
          select: { id: true },
        });

        const movement = await transaction.inventoryMovement.create({
          data: {
            productId: product.id,
            type: InventoryMovementType.WORK_SESSION_USE,
            quantityDelta,
            stockBefore,
            stockAfter,
            reason: InventoryMovementReason.OTHER,
            sourceType: InventoryMovementSourceType.WORK_SESSION,
            sourceId: workSessionProduct.id,
            createdById: actor.id,
          },
          select: {
            id: true,
            productId: true,
            type: true,
            quantityDelta: true,
            stockBefore: true,
            stockAfter: true,
            reason: true,
            sourceType: true,
            sourceId: true,
          },
        });

        const updatedWorkSessionProduct =
          await transaction.workSessionProduct.update({
            where: { id: workSessionProduct.id },
            data: { inventoryMovementId: movement.id },
            select: workSessionProductSelect,
          });

        return {
          workSessionProduct: updatedWorkSessionProduct,
          movement,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordProductMutation(
      'work_session.product_added',
      'Product added to WorkSession.',
      'Se agrego un producto usado a la atencion.',
      workSession,
      result.workSessionProduct,
      actor,
      context,
      result.movement,
    );

    return this.toWorkSessionProductResponse(result.workSessionProduct);
  }

  async updateProductQuantity(
    workSessionId: string,
    workSessionProductId: string,
    input: UpdateWorkSessionProductDto,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const workSession = await this.findManageableWorkSession(
      workSessionId,
      actor,
    );
    const newQuantity = this.toDecimal(input.quantity);

    const result = await this.prisma.$transaction(
      async (transaction) => {
        const current = await this.findWorkSessionProductForUpdate(
          transaction,
          workSession.id,
          workSessionProductId,
        );
        this.ensureWorkSessionProductIsActive(current);

        if (current.quantity.equals(newQuantity)) {
          throw new ConflictException({
            code: 'WORK_SESSION_PRODUCT_QUANTITY_NO_CHANGE',
            message:
              'New WorkSession product quantity must differ from current quantity.',
          });
        }

        const product = await this.lockProduct(current.productId, transaction);
        let movement: ProductMovementAudit | null = null;

        if (product.controlsStock) {
          const quantityDelta = current.quantity.minus(newQuantity);
          const stockBefore = product.currentStock;
          const stockAfter = stockBefore.plus(quantityDelta);
          await this.ensureStockAfterAllowed(
            product.id,
            stockAfter,
            actor,
            context,
          );

          await transaction.product.update({
            where: { id: product.id },
            data: { currentStock: stockAfter },
            select: { id: true },
          });

          movement = await transaction.inventoryMovement.create({
            data: {
              productId: product.id,
              type: quantityDelta.isNegative()
                ? InventoryMovementType.WORK_SESSION_USE
                : InventoryMovementType.WORK_SESSION_USE_VOID,
              quantityDelta,
              stockBefore,
              stockAfter,
              reason: InventoryMovementReason.ADMIN_CORRECTION,
              sourceType: InventoryMovementSourceType.WORK_SESSION,
              sourceId: current.id,
              createdById: actor.id,
            },
            select: productMovementAuditSelect,
          });
        }

        const updated = await transaction.workSessionProduct.update({
          where: { id: current.id },
          data: {
            quantity: newQuantity,
            lastCorrectedAt: new Date(),
            lastCorrectedById: actor.id,
          },
          select: workSessionProductSelect,
        });

        return {
          workSessionProduct: updated,
          movement,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordProductMutation(
      'work_session.product_quantity_corrected',
      'WorkSession product quantity corrected.',
      'Se corrigio la cantidad de un producto usado.',
      workSession,
      result.workSessionProduct,
      actor,
      context,
      result.movement,
    );

    return this.toWorkSessionProductResponse(result.workSessionProduct);
  }

  async voidProduct(
    workSessionId: string,
    workSessionProductId: string,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const workSession = await this.findManageableWorkSession(
      workSessionId,
      actor,
    );

    const result = await this.prisma.$transaction(
      async (transaction) => {
        const current = await this.findWorkSessionProductForUpdate(
          transaction,
          workSession.id,
          workSessionProductId,
        );
        this.ensureWorkSessionProductIsActive(current);

        const product = await this.lockProduct(current.productId, transaction);
        let movement: ProductMovementAudit | null = null;

        if (product.controlsStock) {
          const stockBefore = product.currentStock;
          const quantityDelta = current.quantity;
          const stockAfter = stockBefore.plus(quantityDelta);

          await transaction.product.update({
            where: { id: product.id },
            data: { currentStock: stockAfter },
            select: { id: true },
          });

          movement = await transaction.inventoryMovement.create({
            data: {
              productId: product.id,
              type: InventoryMovementType.WORK_SESSION_USE_VOID,
              quantityDelta,
              stockBefore,
              stockAfter,
              reason: InventoryMovementReason.ADMIN_CORRECTION,
              sourceType: InventoryMovementSourceType.WORK_SESSION,
              sourceId: current.id,
              createdById: actor.id,
            },
            select: productMovementAuditSelect,
          });
        }

        const voided = await transaction.workSessionProduct.update({
          where: { id: current.id },
          data: {
            voidedAt: new Date(),
            voidedById: actor.id,
          },
          select: workSessionProductSelect,
        });

        return {
          workSessionProduct: voided,
          movement,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.recordProductMutation(
      'work_session.product_voided',
      'WorkSession product voided.',
      'Se anulo un producto usado en la atencion.',
      workSession,
      result.workSessionProduct,
      actor,
      context,
      result.movement,
    );

    return this.toWorkSessionProductResponse(result.workSessionProduct);
  }

  async addService(
    workSessionId: string,
    input: AddWorkSessionServiceDto,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const workSession = await this.findManageableWorkSession(
      workSessionId,
      actor,
    );
    const service = await this.prisma.service.findUnique({
      where: {
        id: input.serviceId,
      },
      select: catalogServiceSnapshotSelect,
    });

    if (!service) {
      throw new NotFoundException({
        code: 'SERVICE_NOT_FOUND',
        message: 'Service not found for this WorkSession.',
      });
    }

    if (!service.active) {
      throw new ConflictException({
        code: 'WORK_SESSION_SERVICE_INACTIVE',
        message: 'Only active Services can be added to a WorkSession.',
        details: {
          serviceId: service.id,
        },
      });
    }

    let performedService: PerformedService;
    try {
      performedService = await this.prisma.workSessionService.create({
        data: {
          workSessionId: workSession.id,
          serviceId: service.id,
          serviceNameSnapshot: service.name,
          serviceDescriptionSnapshot: service.description,
          unitPriceCentsSnapshot: service.priceCents,
          quantity: this.toDecimal(input.quantity),
        },
        select: performedServiceSelect,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        this.throwServiceAlreadyAdded(workSession.id, service.id);
      }

      throw error;
    }

    await this.recordServiceMutation(
      'work_session.service_added',
      'Service added to WorkSession.',
      'Se agrego un servicio realizado a la atencion.',
      workSession,
      performedService,
      actor,
      context,
    );

    return this.toPerformedServiceResponse(performedService);
  }

  async updateServiceQuantity(
    workSessionId: string,
    serviceId: string,
    input: UpdateWorkSessionServiceDto,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const workSession = await this.findManageableWorkSession(
      workSessionId,
      actor,
    );
    await this.ensurePerformedServiceExists(workSession.id, serviceId);

    const performedService = await this.prisma.workSessionService.update({
      where: {
        workSessionId_serviceId: {
          workSessionId: workSession.id,
          serviceId,
        },
      },
      data: {
        quantity: this.toDecimal(input.quantity),
      },
      select: performedServiceSelect,
    });

    await this.recordServiceMutation(
      'work_session.service_quantity_updated',
      'WorkSession service quantity updated.',
      'Se actualizo la cantidad de un servicio realizado.',
      workSession,
      performedService,
      actor,
      context,
    );

    return this.toPerformedServiceResponse(performedService);
  }

  async removeService(
    workSessionId: string,
    serviceId: string,
    context?: WorkSessionOperationContext,
  ) {
    const actor = this.requireActor(context);
    const workSession = await this.findManageableWorkSession(
      workSessionId,
      actor,
    );
    await this.ensurePerformedServiceExists(workSession.id, serviceId);

    const performedService = await this.prisma.workSessionService.delete({
      where: {
        workSessionId_serviceId: {
          workSessionId: workSession.id,
          serviceId,
        },
      },
      select: performedServiceSelect,
    });

    await this.recordServiceMutation(
      'work_session.service_removed',
      'Service removed from WorkSession.',
      'Se elimino un servicio realizado de la atencion.',
      workSession,
      performedService,
      actor,
      context,
    );

    return this.toPerformedServiceResponse(performedService);
  }

  private requireActor(
    context?: WorkSessionOperationContext,
  ): AuthenticatedActor {
    if (!context?.actorUserId || !context.actorRole) {
      throw new UnauthorizedException({
        code: 'AUTH_TOKEN_REQUIRED',
        message: 'Authentication token is required to use WorkSessions.',
      });
    }

    return {
      id: context.actorUserId,
      role: context.actorRole,
    };
  }

  private async findSourcePet(petId: string): Promise<SourcePet> {
    const pet = await this.prisma.pet.findUnique({
      where: {
        id: petId,
      },
      select: sourcePetSelect,
    });

    if (!pet) {
      throw new NotFoundException({
        code: 'PET_NOT_FOUND',
        message: 'Pet not found for this WorkSession.',
      });
    }

    return pet;
  }

  private async resolveProfessional(
    requestedProfessionalId: string | undefined,
    actor: AuthenticatedActor,
  ): Promise<Professional> {
    const professionalId = requestedProfessionalId ?? actor.id;

    if (actor.role === UserRole.STAFF && professionalId !== actor.id) {
      throw new ForbiddenException({
        code: 'WORK_SESSION_PROFESSIONAL_ASSIGNMENT_DENIED',
        message: 'STAFF can only start a WorkSession assigned to themselves.',
      });
    }

    const professional = await this.prisma.user.findUnique({
      where: {
        id: professionalId,
      },
      select: professionalSelect,
    });

    if (!professional) {
      throw new NotFoundException({
        code: 'WORK_SESSION_PROFESSIONAL_NOT_FOUND',
        message: 'Professional not found for this WorkSession.',
      });
    }

    if (!professional.active) {
      throw new ConflictException({
        code: 'WORK_SESSION_PROFESSIONAL_INACTIVE',
        message: 'Professional must be active to start a WorkSession.',
      });
    }

    return professional;
  }

  private async findCancellationActor(id: string): Promise<CancellationActor> {
    const actor = await this.prisma.user.findUnique({
      where: {
        id,
      },
      select: cancellationActorSelect,
    });

    if (!actor) {
      throw new UnauthorizedException({
        code: 'AUTH_USER_NOT_FOUND',
        message: 'Authenticated user no longer exists.',
      });
    }

    return actor;
  }

  private async findManageableWorkSession(
    id: string,
    actor: AuthenticatedActor,
  ): Promise<ManageableWorkSession> {
    const workSession = await this.prisma.workSession.findUnique({
      where: {
        id,
      },
      select: manageableWorkSessionSelect,
    });

    if (!workSession) {
      throw new NotFoundException({
        code: 'WORK_SESSION_NOT_FOUND',
        message: 'WorkSession not found.',
      });
    }

    if (
      actor.role === UserRole.STAFF &&
      workSession.professionalId !== actor.id
    ) {
      throw new ForbiddenException({
        code: 'WORK_SESSION_MANAGEMENT_DENIED',
        message: 'STAFF can only manage their assigned WorkSessions.',
      });
    }

    if (workSession.status !== WorkSessionStatus.IN_PROGRESS) {
      this.throwNotInProgress(workSession.id, workSession.status);
    }

    return workSession;
  }

  private async findCompletableWorkSession(
    id: string,
    actor: AuthenticatedActor,
  ): Promise<CompletionWorkSession> {
    const workSession = await this.prisma.workSession.findUnique({
      where: {
        id,
      },
      select: completionWorkSessionSelect,
    });

    if (!workSession) {
      throw new NotFoundException({
        code: 'WORK_SESSION_NOT_FOUND',
        message: 'WorkSession not found.',
      });
    }

    if (
      actor.role === UserRole.STAFF &&
      workSession.professionalId !== actor.id
    ) {
      throw new ForbiddenException({
        code: 'WORK_SESSION_MANAGEMENT_DENIED',
        message: 'STAFF can only manage their assigned WorkSessions.',
      });
    }

    if (workSession.status !== WorkSessionStatus.IN_PROGRESS) {
      this.throwNotInProgress(workSession.id, workSession.status);
    }

    return workSession;
  }

  private async ensureClinicalRecordForCompletion(
    transaction: Prisma.TransactionClient,
    workSession: CompletionWorkSession,
    input: CompleteWorkSessionDto,
    actor: AuthenticatedActor,
    closedAt: Date,
  ): Promise<{
    clinicalRecordId: string;
    created: boolean;
    associated: boolean;
    updated: boolean;
  }> {
    const clinicalUpdateData = this.buildCompletionClinicalUpdateData(input);

    if (workSession.clinicalRecord) {
      if (
        input.clinicalRecordId &&
        input.clinicalRecordId !== workSession.clinicalRecord.id
      ) {
        this.throwWorkSessionAlreadyHasClinicalRecord(workSession.id);
      }

      if (Object.keys(clinicalUpdateData).length > 0) {
        await transaction.clinicalRecord.update({
          where: {
            id: workSession.clinicalRecord.id,
          },
          data: clinicalUpdateData,
          select: {
            id: true,
          },
        });
      }

      return {
        clinicalRecordId: workSession.clinicalRecord.id,
        created: false,
        associated: false,
        updated: Object.keys(clinicalUpdateData).length > 0,
      };
    }

    if (input.clinicalRecordId) {
      const clinicalRecord = await transaction.clinicalRecord.findUnique({
        where: {
          id: input.clinicalRecordId,
        },
        select: clinicalRecordForCompletionSelect,
      });

      if (!clinicalRecord) {
        throw new NotFoundException({
          code: 'CLINICAL_RECORD_NOT_FOUND',
          message: 'ClinicalRecord not found for this WorkSession.',
        });
      }

      this.ensureClinicalRecordCanBeAssociated(workSession, clinicalRecord);

      await this.updateClinicalRecordForCompletion(
        transaction,
        clinicalRecord.id,
        {
          ...clinicalUpdateData,
          workSessionId: workSession.id,
        },
      );

      return {
        clinicalRecordId: clinicalRecord.id,
        created: false,
        associated: true,
        updated: Object.keys(clinicalUpdateData).length > 0,
      };
    }

    if (!input.notes) {
      throw new BadRequestException({
        code: 'WORK_SESSION_COMPLETION_CLINICAL_NOTES_REQUIRED',
        message:
          'Clinical notes are required to complete a WorkSession without an existing ClinicalRecord.',
      });
    }

    const settings = await transaction.businessSettings.findUnique({
      where: { id: 'default' },
      select: { timeZone: true },
    });
    const clinicalRecord = await transaction.clinicalRecord.create({
      data: {
        title: this.buildCompletionClinicalTitle(
          workSession,
          closedAt,
          resolveBusinessTimeZone(settings?.timeZone),
        ),
        notes: input.notes,
        diagnosis: input.diagnosis ?? null,
        treatment: input.treatment ?? null,
        petId: workSession.petId,
        createdById: actor.id,
        workSessionId: workSession.id,
      },
      select: {
        id: true,
      },
    });

    return {
      clinicalRecordId: clinicalRecord.id,
      created: true,
      associated: false,
      updated: false,
    };
  }

  private async updateClinicalRecordForCompletion(
    transaction: Prisma.TransactionClient,
    clinicalRecordId: string,
    data: Prisma.ClinicalRecordUncheckedUpdateInput,
  ): Promise<void> {
    try {
      await transaction.clinicalRecord.update({
        where: {
          id: clinicalRecordId,
        },
        data,
        select: {
          id: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException({
          code: 'CLINICAL_RECORD_WORK_SESSION_ALREADY_LINKED',
          message: 'This WorkSession already has a principal clinical record.',
        });
      }

      throw error;
    }
  }

  private ensureClinicalRecordCanBeAssociated(
    workSession: CompletionWorkSession,
    clinicalRecord: ClinicalRecordForCompletion,
  ): void {
    if (clinicalRecord.petId !== workSession.petId) {
      throw new BadRequestException({
        code: 'CLINICAL_RECORD_WORK_SESSION_PET_MISMATCH',
        message: 'Clinical record and WorkSession must belong to the same pet.',
        details: {
          workSessionId: workSession.id,
          clinicalRecordPetId: clinicalRecord.petId,
          workSessionPetId: workSession.petId,
        },
      });
    }

    if (
      clinicalRecord.workSessionId &&
      clinicalRecord.workSessionId !== workSession.id
    ) {
      throw new ConflictException({
        code: 'CLINICAL_RECORD_WORK_SESSION_ALREADY_LINKED',
        message: 'This ClinicalRecord is already linked to another WorkSession.',
        details: {
          clinicalRecordId: clinicalRecord.id,
          workSessionId: clinicalRecord.workSessionId,
        },
      });
    }
  }

  private async completeLinkedAppointment(
    transaction: Prisma.TransactionClient,
    appointmentId: string | null,
  ): Promise<boolean> {
    if (!appointmentId) {
      return false;
    }

    const updated = await transaction.appointment.updateMany({
      where: {
        id: appointmentId,
        status: {
          in: validAppointmentStatuses,
        },
      },
      data: {
        status: AppointmentStatus.COMPLETED,
      },
    });

    return updated.count === 1;
  }

  private async ensurePerformedServiceExists(
    workSessionId: string,
    serviceId: string,
  ): Promise<void> {
    const performedService = await this.prisma.workSessionService.findUnique({
      where: {
        workSessionId_serviceId: {
          workSessionId,
          serviceId,
        },
      },
      select: {
        id: true,
      },
    });

    if (!performedService) {
      throw new NotFoundException({
        code: 'WORK_SESSION_SERVICE_NOT_FOUND',
        message: 'Service is not attached to this WorkSession.',
        details: {
          workSessionId,
          serviceId,
        },
      });
    }
  }

  private async ensureWorkSessionExists(workSessionId: string): Promise<void> {
    const workSession = await this.prisma.workSession.findUnique({
      where: { id: workSessionId },
      select: { id: true },
    });

    if (!workSession) {
      throw new NotFoundException({
        code: 'WORK_SESSION_NOT_FOUND',
        message: 'WorkSession not found.',
      });
    }
  }

  private async lockProduct(
    productId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<LockedWorkSessionProduct> {
    const products = await transaction.$queryRaw<LockedWorkSessionProduct[]>`
      SELECT "id", "active", "controlsStock", "currentStock", "name", "internalCode", "barcode", "salePriceCents", "unitOfMeasure"
      FROM "Product"
      WHERE "id" = ${productId}
      FOR UPDATE
    `;
    const product = products[0];
    if (!product) {
      throw new NotFoundException({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product not found for this WorkSession.',
      });
    }

    return product;
  }

  private async ensureCatalogProductCanBeUsed(
    product: LockedWorkSessionProduct,
    actor: AuthenticatedActor,
    context?: WorkSessionOperationContext,
  ): Promise<void> {
    if (!product.active) {
      await this.recordWorkSessionProductBlocked(
        product.id,
        'WORK_SESSION_PRODUCT_INACTIVE',
        actor,
        context,
      );
      throw new ConflictException({
        code: 'WORK_SESSION_PRODUCT_INACTIVE',
        message: 'Only active Products can be added to a WorkSession.',
        details: {
          productId: product.id,
        },
      });
    }
  }

  private async ensureStockAfterAllowed(
    productId: string,
    stockAfter: Prisma.Decimal,
    actor: AuthenticatedActor,
    context?: WorkSessionOperationContext,
  ): Promise<void> {
    if (!stockAfter.isNegative()) {
      return;
    }

    await this.recordWorkSessionProductBlocked(
      productId,
      'WORK_SESSION_PRODUCT_INSUFFICIENT_STOCK',
      actor,
      context,
    );
    throw new ConflictException({
      code: 'WORK_SESSION_PRODUCT_INSUFFICIENT_STOCK',
      message: 'Product stock is insufficient for this WorkSession use.',
      details: {
        productId,
      },
    });
  }

  private async findWorkSessionProductForUpdate(
    transaction: Prisma.TransactionClient,
    workSessionId: string,
    workSessionProductId: string,
  ): Promise<WorkSessionProduct> {
    const lockedRows = await transaction.$queryRaw<Array<{ id: string }>>`
      SELECT "id"
      FROM "WorkSessionProduct"
      WHERE "id" = ${workSessionProductId}
      AND "workSessionId" = ${workSessionId}
      FOR UPDATE
    `;
    if (lockedRows.length === 0) {
      throw new NotFoundException({
        code: 'WORK_SESSION_PRODUCT_NOT_FOUND',
        message: 'Product use line is not attached to this WorkSession.',
        details: {
          workSessionId,
          workSessionProductId,
        },
      });
    }

    const workSessionProduct = await transaction.workSessionProduct.findFirst({
      where: {
        id: workSessionProductId,
        workSessionId,
      },
      select: workSessionProductSelect,
    });

    if (!workSessionProduct) {
      throw new NotFoundException({
        code: 'WORK_SESSION_PRODUCT_NOT_FOUND',
        message: 'Product use line is not attached to this WorkSession.',
        details: {
          workSessionId,
          workSessionProductId,
        },
      });
    }

    return workSessionProduct;
  }

  private ensureWorkSessionProductIsActive(
    workSessionProduct: WorkSessionProduct,
  ): void {
    if (!workSessionProduct.voidedAt) {
      return;
    }

    throw new ConflictException({
      code: 'WORK_SESSION_PRODUCT_ALREADY_VOIDED',
      message: 'Voided WorkSession product lines cannot be changed again.',
      details: {
        workSessionProductId: workSessionProduct.id,
      },
    });
  }

  private buildCreateData(
    pet: SourcePet,
    professional: Professional,
    appointmentId?: string,
  ): Prisma.WorkSessionUncheckedCreateInput {
    return {
      appointmentId: appointmentId ?? null,
      petId: pet.id,
      tutorId: pet.tutor.id,
      professionalId: professional.id,
      petNameSnapshot: pet.name,
      petSpeciesSnapshot: pet.species,
      tutorNameSnapshot: `${pet.tutor.firstName} ${pet.tutor.lastName}`.trim(),
      tutorPhoneSnapshot: pet.tutor.phone,
      tutorEmailSnapshot: pet.tutor.email,
      professionalNameSnapshot: professional.name,
    };
  }

  private buildCompletionClinicalUpdateData(
    input: CompleteWorkSessionDto,
  ): Prisma.ClinicalRecordUncheckedUpdateInput {
    const data: Prisma.ClinicalRecordUncheckedUpdateInput = {};

    if (input.notes !== undefined) {
      data.notes = input.notes;
    }

    if (input.diagnosis !== undefined) {
      data.diagnosis = input.diagnosis;
    }

    if (input.treatment !== undefined) {
      data.treatment = input.treatment;
    }

    return data;
  }

  private buildCompletionClinicalTitle(
    workSession: CompletionWorkSession,
    closedAt: Date,
    timeZone: string,
  ): string {
    // Business date (BusinessSettings.timeZone), so an evening attention in
    // Chile is not titled with the next UTC day.
    const date = businessDateOf(closedAt, timeZone);
    return `Atencion ${workSession.petNameSnapshot} ${date}`.slice(0, 120);
  }

  private buildListWhere(
    query: ListWorkSessionsQueryDto,
  ): Prisma.WorkSessionWhereInput | undefined {
    if (query.from && query.to && query.to.getTime() <= query.from.getTime()) {
      throw new BadRequestException({
        code: 'WORK_SESSION_FILTER_INVALID_RANGE',
        message: 'WorkSession filter "to" must be after "from".',
      });
    }

    const where: Prisma.WorkSessionWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.petId) {
      where.petId = query.petId;
    }

    if (query.tutorId) {
      where.tutorId = query.tutorId;
    }

    if (query.professionalId) {
      where.professionalId = query.professionalId;
    }

    if (query.from || query.to) {
      where.startedAt = {
        gte: query.from,
        lt: query.to,
      };
    }

    return Object.keys(where).length > 0 ? where : undefined;
  }

  private async recordStarted(
    action: 'work_session.started_direct' | 'work_session.started_from_appointment',
    message: string,
    activityTitle: string,
    workSession: WorkSessionDetailRecord,
    actor: AuthenticatedActor,
    context?: WorkSessionOperationContext,
  ): Promise<void> {
    const metadata = {
      petId: workSession.petId,
      tutorId: workSession.tutorId,
      professionalId: workSession.professionalId,
      appointmentId: workSession.appointmentId,
      status: workSession.status,
      startedAt: workSession.startedAt.toISOString(),
      hasAppointment: Boolean(workSession.appointmentId),
      professionalAssignedByAdmin:
        actor.role === UserRole.ADMIN &&
        workSession.professionalId !== actor.id,
      clinicalRecordCount: workSession.clinicalRecord ? 1 : 0,
      reminderCount: workSession._count.reminders,
      serviceCount: workSession._count.services,
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'WorkSession',
      entityId: workSession.id,
      layer: 'service',
      module: 'work-sessions',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.WORK_SESSION,
      entityId: workSession.id,
      actorUserId: actor.id,
      action,
      title: activityTitle,
      metadata,
    });
  }

  private async recordServiceMutation(
    action:
      | 'work_session.service_added'
      | 'work_session.service_quantity_updated'
      | 'work_session.service_removed',
    message: string,
    activityTitle: string,
    workSession: ManageableWorkSession,
    performedService: PerformedService,
    actor: AuthenticatedActor,
    context?: WorkSessionOperationContext,
  ): Promise<void> {
    const metadata = {
      workSessionId: workSession.id,
      workSessionServiceId: performedService.id,
      serviceId: performedService.serviceId,
      professionalId: workSession.professionalId,
      quantity: performedService.quantity.toFixed(3),
      status: workSession.status,
      managedByAdmin: actor.role === UserRole.ADMIN,
      managedByAssignedProfessional:
        workSession.professionalId === actor.id,
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'WorkSession',
      entityId: workSession.id,
      layer: 'service',
      module: 'work-sessions',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.WORK_SESSION,
      entityId: workSession.id,
      actorUserId: actor.id,
      action,
      title: activityTitle,
      metadata,
    });
  }

  private async recordProductMutation(
    action:
      | 'work_session.product_added'
      | 'work_session.product_quantity_corrected'
      | 'work_session.product_voided',
    message: string,
    activityTitle: string,
    workSession: ManageableWorkSession,
    workSessionProduct: WorkSessionProduct,
    actor: AuthenticatedActor,
    context: WorkSessionOperationContext | undefined,
    movement: ProductMovementAudit | null,
  ): Promise<void> {
    const metadata = {
      workSessionId: workSession.id,
      workSessionProductId: workSessionProduct.id,
      productId: workSessionProduct.productId,
      inventoryMovementId: movement?.id ?? null,
      initialInventoryMovementId: workSessionProduct.inventoryMovementId,
      professionalId: workSession.professionalId,
      quantity: workSessionProduct.quantity.toFixed(3),
      unit: workSessionProduct.productUnitOfMeasureSnapshot,
      status: workSession.status,
      controlsStock: Boolean(movement),
      hasBarcode: Boolean(workSessionProduct.productBarcodeSnapshot),
      managedByAdmin: actor.role === UserRole.ADMIN,
      managedByAssignedProfessional: workSession.professionalId === actor.id,
      voided: Boolean(workSessionProduct.voidedAt),
      corrected: Boolean(workSessionProduct.lastCorrectedAt),
      movementType: movement?.type ?? null,
      movementReason: movement?.reason ?? null,
      quantityDelta: movement?.quantityDelta.toFixed(3) ?? null,
      stockBefore: movement?.stockBefore.toFixed(3) ?? null,
      stockAfter: movement?.stockAfter.toFixed(3) ?? null,
      sourceType: movement?.sourceType ?? null,
      sourceId: movement?.sourceId ?? null,
    };

    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: actor.id,
      entityType: 'WorkSession',
      entityId: workSession.id,
      layer: 'service',
      module: 'work-sessions',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.WORK_SESSION,
      entityId: workSession.id,
      actorUserId: actor.id,
      action,
      title: activityTitle,
      metadata,
    });

    if (!movement) {
      return;
    }

    const inventoryAction =
      movement.type === InventoryMovementType.WORK_SESSION_USE
        ? 'inventory.work_session_use_created'
        : 'inventory.work_session_use_reversed';
    const inventoryTitle =
      movement.type === InventoryMovementType.WORK_SESSION_USE
        ? 'Se desconto stock por atencion.'
        : 'Se reverso stock por atencion.';

    await this.systemEvents.recordAudit({
      action: inventoryAction,
      message:
        movement.type === InventoryMovementType.WORK_SESSION_USE
          ? 'Inventory WorkSession use created.'
          : 'Inventory WorkSession use reversed.',
      actorUserId: actor.id,
      entityType: 'Product',
      entityId: workSessionProduct.productId,
      layer: 'service',
      module: 'inventory',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.PRODUCT,
      entityId: workSessionProduct.productId,
      actorUserId: actor.id,
      action: inventoryAction,
      title: inventoryTitle,
      metadata,
    });
  }

  private async recordWorkSessionProductBlocked(
    productId: string,
    code: string,
    actor: AuthenticatedActor,
    context?: WorkSessionOperationContext,
  ): Promise<void> {
    await this.systemEvents.recordAudit({
      action: 'inventory.work_session_use_blocked',
      message: 'Inventory WorkSession use blocked.',
      actorUserId: actor.id,
      entityType: 'Product',
      entityId: productId,
      layer: 'service',
      module: 'inventory',
      context,
      metadata: {
        productId,
        code,
      },
    });
  }

  private async recordCancelled(
    workSession: WorkSessionDetailRecord,
    actor: AuthenticatedActor,
    context?: WorkSessionOperationContext,
  ): Promise<void> {
    const metadata = {
      workSessionId: workSession.id,
      appointmentId: workSession.appointmentId,
      petId: workSession.petId,
      tutorId: workSession.tutorId,
      professionalId: workSession.professionalId,
      cancelledById: workSession.cancelledById,
      actorUserId: actor.id,
      actorRole: actor.role,
      previousStatus: WorkSessionStatus.IN_PROGRESS,
      newStatus: workSession.status,
      closedAt: workSession.closedAt?.toISOString(),
      hasCancellationReason: Boolean(workSession.cancellationReason),
    };

    await this.systemEvents.recordAudit({
      action: 'work_session.cancelled',
      message: 'WorkSession cancelled.',
      actorUserId: actor.id,
      entityType: 'WorkSession',
      entityId: workSession.id,
      layer: 'service',
      module: 'work-sessions',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.WORK_SESSION,
      entityId: workSession.id,
      actorUserId: actor.id,
      action: 'work_session.cancelled',
      title: 'Se cancelo la atencion.',
      metadata,
    });
  }

  private async recordCompleted(
    workSession: WorkSessionDetailRecord,
    actor: AuthenticatedActor,
    clinicalRecordResult: {
      clinicalRecordId: string;
      createdClinicalRecord: boolean;
      associatedClinicalRecord: boolean;
      updatedClinicalRecord: boolean;
      appointmentCompleted: boolean;
    },
    context?: WorkSessionOperationContext,
  ): Promise<void> {
    const metadata = {
      workSessionId: workSession.id,
      appointmentId: workSession.appointmentId,
      petId: workSession.petId,
      tutorId: workSession.tutorId,
      professionalId: workSession.professionalId,
      actorUserId: actor.id,
      actorRole: actor.role,
      previousStatus: WorkSessionStatus.IN_PROGRESS,
      newStatus: workSession.status,
      closedAt: workSession.closedAt?.toISOString(),
      clinicalRecordId: clinicalRecordResult.clinicalRecordId,
      createdClinicalRecord: clinicalRecordResult.createdClinicalRecord,
      associatedClinicalRecord:
        clinicalRecordResult.associatedClinicalRecord,
      updatedClinicalRecord: clinicalRecordResult.updatedClinicalRecord,
      appointmentCompleted: clinicalRecordResult.appointmentCompleted,
      reminderCount: workSession._count.reminders,
      serviceCount: workSession._count.services,
    };

    await this.systemEvents.recordAudit({
      action: 'work_session.completed',
      message: 'WorkSession completed.',
      actorUserId: actor.id,
      entityType: 'WorkSession',
      entityId: workSession.id,
      layer: 'service',
      module: 'work-sessions',
      context,
      metadata,
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.WORK_SESSION,
      entityId: workSession.id,
      actorUserId: actor.id,
      action: 'work_session.completed',
      title: 'Se completo la atencion.',
      metadata,
    });

    if (workSession.appointmentId && clinicalRecordResult.appointmentCompleted) {
      await this.activityLogs.record({
        entityType: ActivityLogEntityType.BOOKING,
        entityId: workSession.appointmentId,
        actorUserId: actor.id,
        action: 'work_session.completed',
        title: 'La cita se marco como completada.',
        metadata,
      });
    }
  }

  private throwAppointmentAlreadyUsed(appointmentId: string): never {
    throw new ConflictException({
      code: 'WORK_SESSION_APPOINTMENT_ALREADY_USED',
      message: 'Appointment already has a WorkSession.',
      details: {
        appointmentId,
      },
    });
  }

  private throwServiceAlreadyAdded(
    workSessionId: string,
    serviceId: string,
  ): never {
    throw new ConflictException({
      code: 'WORK_SESSION_SERVICE_ALREADY_ADDED',
      message:
        'Service is already attached to this WorkSession. Update quantity instead.',
      details: {
        workSessionId,
        serviceId,
      },
    });
  }

  private throwWorkSessionAlreadyHasClinicalRecord(workSessionId: string): never {
    throw new ConflictException({
      code: 'CLINICAL_RECORD_WORK_SESSION_ALREADY_LINKED',
      message: 'This WorkSession already has a principal clinical record.',
      details: {
        workSessionId,
      },
    });
  }

  private throwNotInProgress(
    workSessionId: string,
    status: WorkSessionStatus,
  ): never {
    throw new ConflictException({
      code: 'WORK_SESSION_NOT_IN_PROGRESS',
      message: 'WorkSession can only be changed while it is IN_PROGRESS.',
      details: {
        workSessionId,
        status,
      },
    });
  }

  private toDecimal(quantity: number): Prisma.Decimal {
    return new Prisma.Decimal(quantity.toString());
  }

  private toPerformedServiceResponse(service: PerformedService) {
    const { workSessionId: _workSessionId, ...fields } = service;
    return {
      ...fields,
      quantity: service.quantity.toFixed(3),
    };
  }

  private toWorkSessionProductResponse(product: WorkSessionProduct) {
    const { workSessionId: _workSessionId, ...fields } = product;
    return {
      ...fields,
      quantity: product.quantity.toFixed(3),
    };
  }

  private toSummaryResponse(workSession: WorkSessionSummaryRecord) {
    const { _count, cancellationReason, clinicalRecord, ...fields } =
      workSession;
    return {
      ...fields,
      clinicalRecordId: clinicalRecord?.id ?? null,
      hasCancellationReason: Boolean(cancellationReason),
      counts: {
        clinicalRecords: clinicalRecord ? 1 : 0,
        ..._count,
      },
    };
  }

  private toDetailResponse(workSession: WorkSessionDetailRecord) {
    const { _count, services, products, clinicalRecord, ...fields } =
      workSession;
    return {
      ...fields,
      clinicalRecordId: clinicalRecord?.id ?? null,
      hasCancellationReason: Boolean(workSession.cancellationReason),
      services: services.map((service) => ({
        ...service,
        quantity: service.quantity.toFixed(3),
      })),
      products: products.map((product) =>
        this.toWorkSessionProductResponse(product),
      ),
      counts: {
        clinicalRecords: clinicalRecord ? 1 : 0,
        ..._count,
      },
    };
  }
}
