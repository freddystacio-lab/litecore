import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  AppointmentStatus,
  Prisma,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { isConstraintViolation } from '../prisma/constraint-violation';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { SystemEventsService } from '../system-events/system-events.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { ListAppointmentsQueryDto } from './dto/list-appointments-query.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

const appointmentSelect = {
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
} satisfies Prisma.AppointmentSelect;

// Keep in sync with the WHERE clause of the "Appointment_pet_no_overlap"
// exclusion constraint (migration 20261020120000).
const nonBlockingStatuses: AppointmentStatus[] = [
  AppointmentStatus.CANCELLED,
  AppointmentStatus.NO_SHOW,
];

const PET_OVERLAP_CONSTRAINT = 'Appointment_pet_no_overlap';

type AppointmentResponse = Prisma.AppointmentGetPayload<{
  select: typeof appointmentSelect;
}>;

type AppointmentOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  findAll(query: ListAppointmentsQueryDto = {}): Promise<AppointmentResponse[]> {
    return this.prisma.appointment.findMany({
      where: this.buildRangeWhere(query),
      select: appointmentSelect,
      orderBy: [
        {
          startAt: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });
  }

  async findOne(id: string): Promise<AppointmentResponse> {
    const appointment = await this.prisma.appointment.findUnique({
      where: {
        id,
      },
      select: appointmentSelect,
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Appointment not found.',
      });
    }

    return appointment;
  }

  async create(
    input: CreateAppointmentDto,
    context?: AppointmentOperationContext,
  ): Promise<AppointmentResponse> {
    const status = input.status ?? AppointmentStatus.SCHEDULED;

    this.assertValidTimeRange(input.startAt, input.endAt);
    await this.ensurePetExists(input.petId);
    await this.ensureServiceExists(input.serviceId);
    await this.ensureUserExists(input.createdById);

    if (this.isBlockingStatus(status)) {
      await this.ensureNoPetScheduleConflict(
        input.petId,
        input.startAt,
        input.endAt,
      );
    }

    const appointment = await this.withPetOverlapGuard(() =>
      this.prisma.appointment.create({
        data: {
          startAt: input.startAt,
          endAt: input.endAt,
          reason: input.reason ?? null,
          status,
          petId: input.petId,
          serviceId: input.serviceId ?? null,
          createdById: input.createdById ?? null,
        },
        select: appointmentSelect,
      }),
    );

    await this.systemEvents.recordAudit({
      action: 'appointment.created',
      message: 'Appointment created.',
      entityType: 'Appointment',
      entityId: appointment.id,
      layer: 'service',
      module: 'appointments',
      context,
      metadata: {
        petId: appointment.petId,
        status: appointment.status,
        hasReason: Boolean(appointment.reason),
        hasService: Boolean(appointment.serviceId),
        hasCreatedBy: Boolean(appointment.createdById),
      },
    });

    const petName = await this.findPetActivityName(appointment.petId);
    await this.activityLogs.record({
      entityType: ActivityLogEntityType.APPOINTMENT,
      entityId: appointment.id,
      actorUserId: context?.actorUserId,
      action: 'appointment.created',
      title: petName
        ? `Se creo la cita de ${petName}.`
        : 'Se creo la cita.',
      metadata: {
        petId: appointment.petId,
        status: appointment.status,
        hasReason: Boolean(appointment.reason),
        hasService: Boolean(appointment.serviceId),
        hasCreatedBy: Boolean(appointment.createdById),
      },
    });

    return appointment;
  }

  async update(
    id: string,
    input: UpdateAppointmentDto,
    context?: AppointmentOperationContext,
  ): Promise<AppointmentResponse> {
    const data = this.buildUpdateData(input);
    const changedFields = Object.keys(data);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'APPOINTMENT_UPDATE_EMPTY',
        message: 'Provide at least one appointment field to update.',
      });
    }

    const currentAppointment = await this.getExistingAppointment(id);

    if (input.petId !== undefined) {
      await this.ensurePetExists(input.petId);
    }

    if (input.serviceId !== undefined) {
      await this.ensureServiceExists(input.serviceId);
    }

    if (input.createdById !== undefined) {
      await this.ensureUserExists(input.createdById);
    }

    const candidatePetId = input.petId ?? currentAppointment.petId;
    const candidateStartAt = input.startAt ?? currentAppointment.startAt;
    const candidateEndAt = input.endAt ?? currentAppointment.endAt;
    const candidateStatus = input.status ?? currentAppointment.status;

    this.assertValidTimeRange(candidateStartAt, candidateEndAt);

    if (this.isBlockingStatus(candidateStatus)) {
      await this.ensureNoPetScheduleConflict(
        candidatePetId,
        candidateStartAt,
        candidateEndAt,
        id,
      );
    }

    const appointment = await this.withPetOverlapGuard(() =>
      this.prisma.appointment.update({
        where: {
          id,
        },
        data,
        select: appointmentSelect,
      }),
    );

    await this.systemEvents.recordAudit({
      action: 'appointment.updated',
      message: 'Appointment updated.',
      entityType: 'Appointment',
      entityId: appointment.id,
      layer: 'service',
      module: 'appointments',
      context,
      metadata: {
        changedFields,
      },
    });

    const petName = await this.findPetActivityName(appointment.petId);
    await this.activityLogs.record({
      entityType: ActivityLogEntityType.APPOINTMENT,
      entityId: appointment.id,
      actorUserId: context?.actorUserId,
      action: 'appointment.updated',
      title: petName
        ? `Se actualizo la cita de ${petName}.`
        : 'Se actualizo la cita.',
      metadata: {
        changedFields,
      },
    });

    return appointment;
  }

  async remove(
    id: string,
    context?: AppointmentOperationContext,
  ): Promise<AppointmentResponse> {
    await this.getExistingAppointment(id);

    const remindersCount = await this.prisma.reminder.count({
      where: {
        appointmentId: id,
      },
    });

    if (remindersCount > 0) {
      throw new ConflictException({
        code: 'APPOINTMENT_HAS_REMINDERS',
        message:
          'Appointment has reminders and cannot be deleted while reminders exist.',
        details: {
          reminders: remindersCount,
        },
      });
    }

    const appointment = await this.prisma.appointment.delete({
      where: {
        id,
      },
      select: appointmentSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'appointment.deleted',
      message: 'Appointment deleted.',
      entityType: 'Appointment',
      entityId: appointment.id,
      layer: 'service',
      module: 'appointments',
      context,
      metadata: {
        deleteMode: 'physical',
      },
    });

    const petName = await this.findPetActivityName(appointment.petId);
    await this.activityLogs.record({
      entityType: ActivityLogEntityType.APPOINTMENT,
      entityId: appointment.id,
      actorUserId: context?.actorUserId,
      action: 'appointment.deleted',
      title: petName
        ? `Se elimino la cita de ${petName}.`
        : 'Se elimino la cita.',
      metadata: {
        deleteMode: 'physical',
      },
    });

    return appointment;
  }

  private async getExistingAppointment(
    id: string,
  ): Promise<AppointmentResponse> {
    const appointment = await this.prisma.appointment.findUnique({
      where: {
        id,
      },
      select: appointmentSelect,
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Appointment not found.',
      });
    }

    return appointment;
  }

  private async ensurePetExists(petId: string): Promise<void> {
    const pet = await this.prisma.pet.findUnique({
      where: {
        id: petId,
      },
      select: {
        id: true,
      },
    });

    if (!pet) {
      throw new NotFoundException({
        code: 'PET_NOT_FOUND',
        message: 'Pet not found for this appointment.',
      });
    }
  }

  private async findPetActivityName(petId: string): Promise<string | null> {
    const pet = await this.prisma.pet.findUnique({
      where: {
        id: petId,
      },
      select: {
        name: true,
      },
    });

    return pet?.name ?? null;
  }

  private async ensureServiceExists(
    serviceId: string | null | undefined,
  ): Promise<void> {
    if (!serviceId) {
      return;
    }

    const service = await this.prisma.service.findUnique({
      where: {
        id: serviceId,
      },
      select: {
        id: true,
      },
    });

    if (!service) {
      throw new NotFoundException({
        code: 'SERVICE_NOT_FOUND',
        message: 'Service not found for this appointment.',
      });
    }
  }

  private async ensureUserExists(
    createdById: string | null | undefined,
  ): Promise<void> {
    if (!createdById) {
      return;
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: createdById,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found for this appointment.',
      });
    }
  }

  private assertValidTimeRange(startAt: Date, endAt: Date): void {
    if (endAt.getTime() <= startAt.getTime()) {
      throw new BadRequestException({
        code: 'APPOINTMENT_INVALID_TIME_RANGE',
        message: 'Appointment endAt must be after startAt.',
      });
    }
  }

  // ensureNoPetScheduleConflict gives a detailed error in the common case; this
  // catches the race where two requests pass that check at the same time and
  // the database exclusion constraint rejects the second write.
  private async withPetOverlapGuard<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isConstraintViolation(error, PET_OVERLAP_CONSTRAINT)) {
        throw new ConflictException({
          code: 'APPOINTMENT_TIME_CONFLICT',
          message: 'Pet already has an appointment in this time range.',
        });
      }
      throw error;
    }
  }

  private async ensureNoPetScheduleConflict(
    petId: string,
    startAt: Date,
    endAt: Date,
    ignoredAppointmentId?: string,
  ): Promise<void> {
    const conflictingAppointment = await this.prisma.appointment.findFirst({
      where: {
        id: ignoredAppointmentId
          ? {
              not: ignoredAppointmentId,
            }
          : undefined,
        petId,
        status: {
          notIn: nonBlockingStatuses,
        },
        startAt: {
          lt: endAt,
        },
        endAt: {
          gt: startAt,
        },
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (conflictingAppointment) {
      throw new ConflictException({
        code: 'APPOINTMENT_TIME_CONFLICT',
        message: 'Pet already has an appointment in this time range.',
        details: {
          conflictingAppointmentId: conflictingAppointment.id,
          status: conflictingAppointment.status,
        },
      });
    }
  }

  private isBlockingStatus(status: AppointmentStatus): boolean {
    return !nonBlockingStatuses.includes(status);
  }

  private buildRangeWhere(
    query: ListAppointmentsQueryDto,
  ): Prisma.AppointmentWhereInput | undefined {
    if (query.from && query.to && query.to.getTime() <= query.from.getTime()) {
      throw new BadRequestException({
        code: 'APPOINTMENT_FILTER_INVALID_RANGE',
        message: 'Appointment filter "to" must be after "from".',
      });
    }

    const where: Prisma.AppointmentWhereInput = {};

    if (query.from) {
      where.endAt = {
        gt: query.from,
      };
    }

    if (query.to) {
      where.startAt = {
        lt: query.to,
      };
    }

    return Object.keys(where).length > 0 ? where : undefined;
  }

  private buildUpdateData(
    input: UpdateAppointmentDto,
  ): Prisma.AppointmentUncheckedUpdateInput {
    const data: Prisma.AppointmentUncheckedUpdateInput = {};

    if (input.startAt !== undefined) {
      data.startAt = input.startAt;
    }

    if (input.endAt !== undefined) {
      data.endAt = input.endAt;
    }

    if (input.reason !== undefined) {
      data.reason = input.reason;
    }

    if (input.status !== undefined) {
      data.status = input.status;
    }

    if (input.petId !== undefined) {
      data.petId = input.petId;
    }

    if (input.serviceId !== undefined) {
      data.serviceId = input.serviceId;
    }

    if (input.createdById !== undefined) {
      data.createdById = input.createdById;
    }

    return data;
  }
}
