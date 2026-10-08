import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  Prisma,
  ReminderStatus,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateReminderDto } from './dto/create-reminder.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';

const reminderSelect = {
  id: true,
  title: true,
  notes: true,
  dueAt: true,
  status: true,
  petId: true,
  appointmentId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ReminderSelect;

type ReminderResponse = Prisma.ReminderGetPayload<{
  select: typeof reminderSelect;
}>;

type ReminderOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@Injectable()
export class RemindersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  findAll(): Promise<ReminderResponse[]> {
    return this.prisma.reminder.findMany({
      select: reminderSelect,
      orderBy: [
        {
          dueAt: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });
  }

  async findOne(id: string): Promise<ReminderResponse> {
    return this.getExistingReminder(id);
  }

  async create(
    input: CreateReminderDto,
    context?: ReminderOperationContext,
  ): Promise<ReminderResponse> {
    const status = input.status ?? ReminderStatus.PENDING;

    await this.ensurePetExists(input.petId);
    await this.ensureAppointmentMatchesPet(input.appointmentId, input.petId);

    const reminder = await this.prisma.reminder.create({
      data: {
        title: input.title,
        notes: input.notes ?? null,
        dueAt: input.dueAt,
        status,
        petId: input.petId,
        appointmentId: input.appointmentId ?? null,
      },
      select: reminderSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'reminder.created',
      message: 'Reminder created.',
      actorUserId: context?.actorUserId,
      entityType: 'Reminder',
      entityId: reminder.id,
      layer: 'service',
      module: 'reminders',
      context,
      metadata: {
        petId: reminder.petId,
        status: reminder.status,
        hasAppointment: Boolean(reminder.appointmentId),
        hasNotes: Boolean(reminder.notes),
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.REMINDER,
      entityId: reminder.id,
      actorUserId: context?.actorUserId,
      action: 'reminder.created',
      title: 'Se creo el recordatorio.',
      metadata: {
        petId: reminder.petId,
        status: reminder.status,
        hasAppointment: Boolean(reminder.appointmentId),
        hasNotes: Boolean(reminder.notes),
      },
    });

    return reminder;
  }

  async update(
    id: string,
    input: UpdateReminderDto,
    context?: ReminderOperationContext,
  ): Promise<ReminderResponse> {
    const data = this.buildUpdateData(input);
    const changedFields = Object.keys(data);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'REMINDER_UPDATE_EMPTY',
        message: 'Provide at least one reminder field to update.',
      });
    }

    const currentReminder = await this.getExistingReminder(id);
    const candidatePetId = input.petId ?? currentReminder.petId;
    const candidateAppointmentId =
      input.appointmentId !== undefined
        ? input.appointmentId
        : currentReminder.appointmentId;

    if (input.petId !== undefined) {
      await this.ensurePetExists(input.petId);
    }

    await this.ensureAppointmentMatchesPet(
      candidateAppointmentId,
      candidatePetId,
    );

    const reminder = await this.prisma.reminder.update({
      where: {
        id,
      },
      data,
      select: reminderSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'reminder.updated',
      message: 'Reminder updated.',
      actorUserId: context?.actorUserId,
      entityType: 'Reminder',
      entityId: reminder.id,
      layer: 'service',
      module: 'reminders',
      context,
      metadata: {
        changedFields,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.REMINDER,
      entityId: reminder.id,
      actorUserId: context?.actorUserId,
      action: 'reminder.updated',
      title:
        changedFields.length === 1 && changedFields.includes('status')
          ? 'Se cambio el estado del recordatorio.'
          : 'Se actualizo el recordatorio.',
      metadata: {
        changedFields,
        status: reminder.status,
      },
    });

    return reminder;
  }

  async remove(
    id: string,
    context?: ReminderOperationContext,
  ): Promise<ReminderResponse> {
    await this.getExistingReminder(id);

    const reminder = await this.prisma.reminder.delete({
      where: {
        id,
      },
      select: reminderSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'reminder.deleted',
      message: 'Reminder deleted.',
      actorUserId: context?.actorUserId,
      entityType: 'Reminder',
      entityId: reminder.id,
      layer: 'service',
      module: 'reminders',
      context,
      metadata: {
        deleteMode: 'physical',
        petId: reminder.petId,
        hadAppointment: Boolean(reminder.appointmentId),
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.REMINDER,
      entityId: reminder.id,
      actorUserId: context?.actorUserId,
      action: 'reminder.deleted',
      title: 'Se elimino el recordatorio.',
      metadata: {
        deleteMode: 'physical',
        petId: reminder.petId,
        hadAppointment: Boolean(reminder.appointmentId),
      },
    });

    return reminder;
  }

  private async getExistingReminder(id: string): Promise<ReminderResponse> {
    const reminder = await this.prisma.reminder.findUnique({
      where: {
        id,
      },
      select: reminderSelect,
    });

    if (!reminder) {
      throw new NotFoundException({
        code: 'REMINDER_NOT_FOUND',
        message: 'Reminder not found.',
      });
    }

    return reminder;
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
        message: 'Pet not found for this reminder.',
      });
    }
  }

  private async ensureAppointmentMatchesPet(
    appointmentId: string | null | undefined,
    petId: string,
  ): Promise<void> {
    if (!appointmentId) {
      return;
    }

    const appointment = await this.prisma.appointment.findUnique({
      where: {
        id: appointmentId,
      },
      select: {
        id: true,
        petId: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException({
        code: 'APPOINTMENT_NOT_FOUND',
        message: 'Appointment not found for this reminder.',
      });
    }

    if (appointment.petId !== petId) {
      throw new BadRequestException({
        code: 'REMINDER_APPOINTMENT_PET_MISMATCH',
        message: 'Reminder appointment must belong to the same pet.',
      });
    }
  }

  private buildUpdateData(
    input: UpdateReminderDto,
  ): Prisma.ReminderUncheckedUpdateInput {
    const data: Prisma.ReminderUncheckedUpdateInput = {};

    if (input.title !== undefined) {
      data.title = input.title;
    }

    if (input.notes !== undefined) {
      data.notes = input.notes;
    }

    if (input.dueAt !== undefined) {
      data.dueAt = input.dueAt;
    }

    if (input.status !== undefined) {
      data.status = input.status;
    }

    if (input.petId !== undefined) {
      data.petId = input.petId;
    }

    if (input.appointmentId !== undefined) {
      data.appointmentId = input.appointmentId;
    }

    return data;
  }
}
