import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ActivityLogEntityType, Prisma } from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { SystemEventsService } from '../system-events/system-events.service';
import { CreateTutorDto } from './dto/create-tutor.dto';
import { UpdateTutorDto } from './dto/update-tutor.dto';

const tutorSelect = {
  id: true,
  firstName: true,
  lastName: true,
  phone: true,
  email: true,
  address: true,
  notes: true,
  privacyStatus: true,
  privacyBlockedAt: true,
  privacyBlockedById: true,
  privacyAnonymizedAt: true,
  privacyAnonymizedById: true,
  privacyActionSourceRequestId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TutorSelect;

type TutorResponse = Prisma.TutorGetPayload<{
  select: typeof tutorSelect;
}>;

type TutorOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@Injectable()
export class TutorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  findAll(search?: string | null): Promise<TutorResponse[]> {
    return this.prisma.tutor.findMany({
      where: this.buildSearchWhere(search),
      select: tutorSelect,
      orderBy: [
        {
          lastName: 'asc',
        },
        {
          firstName: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });
  }

  async findOne(id: string): Promise<TutorResponse> {
    const tutor = await this.prisma.tutor.findUnique({
      where: {
        id,
      },
      select: tutorSelect,
    });

    if (!tutor) {
      throw new NotFoundException({
        code: 'TUTOR_NOT_FOUND',
        message: 'Tutor not found.',
      });
    }

    return tutor;
  }

  async create(
    input: CreateTutorDto,
    context?: TutorOperationContext,
  ): Promise<TutorResponse> {
    await this.ensureEmailAvailable(input.email);

    const tutor = await this.prisma.tutor.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        email: input.email ?? null,
        address: input.address ?? null,
        notes: input.notes ?? null,
      },
      select: tutorSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'tutor.created',
      message: 'Tutor created.',
      entityType: 'Tutor',
      entityId: tutor.id,
      layer: 'service',
      module: 'tutors',
      context,
      metadata: {
        hasEmail: Boolean(tutor.email),
        hasAddress: Boolean(tutor.address),
        hasNotes: Boolean(tutor.notes),
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CUSTOMER,
      entityId: tutor.id,
      actorUserId: context?.actorUserId,
      action: 'tutor.created',
      title: 'Se creo el tutor.',
      metadata: {
        hasEmail: Boolean(tutor.email),
        hasAddress: Boolean(tutor.address),
        hasNotes: Boolean(tutor.notes),
      },
    });

    return tutor;
  }

  async update(
    id: string,
    input: UpdateTutorDto,
    context?: TutorOperationContext,
  ): Promise<TutorResponse> {
    const data = this.buildUpdateData(input);
    const changedFields = Object.keys(data);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'TUTOR_UPDATE_EMPTY',
        message: 'Provide at least one tutor field to update.',
      });
    }

    await this.ensureTutorExists(id);
    await this.ensureEmailAvailable(input.email, id);

    const tutor = await this.prisma.tutor.update({
      where: {
        id,
      },
      data,
      select: tutorSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'tutor.updated',
      message: 'Tutor updated.',
      entityType: 'Tutor',
      entityId: tutor.id,
      layer: 'service',
      module: 'tutors',
      context,
      metadata: {
        changedFields,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CUSTOMER,
      entityId: tutor.id,
      actorUserId: context?.actorUserId,
      action: 'tutor.updated',
      title: 'Se actualizo el tutor.',
      metadata: {
        changedFields,
      },
    });

    return tutor;
  }

  async remove(
    id: string,
    context?: TutorOperationContext,
  ): Promise<TutorResponse> {
    await this.ensureTutorExists(id);

    const petsCount = await this.prisma.pet.count({
      where: {
        tutorId: id,
      },
    });

    if (petsCount > 0) {
      throw new ConflictException({
        code: 'TUTOR_HAS_PETS',
        message: 'Tutor has pets and cannot be deleted while pets exist.',
      });
    }

    const tutor = await this.prisma.tutor.delete({
      where: {
        id,
      },
      select: tutorSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'tutor.deleted',
      message: 'Tutor deleted.',
      entityType: 'Tutor',
      entityId: tutor.id,
      layer: 'service',
      module: 'tutors',
      context,
      metadata: {
        deleteMode: 'physical',
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CUSTOMER,
      entityId: tutor.id,
      actorUserId: context?.actorUserId,
      action: 'tutor.deleted',
      title: 'Se elimino el tutor.',
      metadata: {
        deleteMode: 'physical',
      },
    });

    return tutor;
  }

  private buildSearchWhere(
    search?: string | null,
  ): Prisma.TutorWhereInput | undefined {
    const terms = this.splitSearchTerms(search);

    if (terms.length === 0) {
      return undefined;
    }

    return {
      AND: terms.map((term) => ({
        OR: [
          {
            firstName: {
              contains: term,
              mode: 'insensitive',
            },
          },
          {
            lastName: {
              contains: term,
              mode: 'insensitive',
            },
          },
        ],
      })),
    };
  }

  private splitSearchTerms(search?: string | null): string[] {
    return search?.split(/\s+/).filter(Boolean) ?? [];
  }

  private async ensureTutorExists(id: string): Promise<void> {
    const tutor = await this.prisma.tutor.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    if (!tutor) {
      throw new NotFoundException({
        code: 'TUTOR_NOT_FOUND',
        message: 'Tutor not found.',
      });
    }
  }

  private async ensureEmailAvailable(
    email: string | null | undefined,
    ignoredTutorId?: string,
  ): Promise<void> {
    if (!email) {
      return;
    }

    const tutor = await this.prisma.tutor.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
      },
    });

    if (tutor && tutor.id !== ignoredTutorId) {
      throw new ConflictException({
        code: 'TUTOR_EMAIL_ALREADY_EXISTS',
        message: 'Another tutor already uses this email.',
      });
    }
  }

  private buildUpdateData(input: UpdateTutorDto): Prisma.TutorUpdateInput {
    const data: Prisma.TutorUpdateInput = {};

    if (input.firstName !== undefined) {
      data.firstName = input.firstName;
    }

    if (input.lastName !== undefined) {
      data.lastName = input.lastName;
    }

    if (input.phone !== undefined) {
      data.phone = input.phone;
    }

    if (input.email !== undefined) {
      data.email = input.email;
    }

    if (input.address !== undefined) {
      data.address = input.address;
    }

    if (input.notes !== undefined) {
      data.notes = input.notes;
    }

    return data;
  }
}
