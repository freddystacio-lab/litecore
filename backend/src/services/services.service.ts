import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ActivityLogEntityType, Prisma } from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

const serviceSelect = {
  id: true,
  name: true,
  description: true,
  durationMinutes: true,
  priceCents: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ServiceSelect;

type ServiceResponse = Prisma.ServiceGetPayload<{
  select: typeof serviceSelect;
}>;

type ServiceOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  findAll(): Promise<ServiceResponse[]> {
    return this.prisma.service.findMany({
      select: serviceSelect,
      orderBy: [
        {
          active: 'desc',
        },
        {
          name: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });
  }

  async findOne(id: string): Promise<ServiceResponse> {
    const service = await this.prisma.service.findUnique({
      where: {
        id,
      },
      select: serviceSelect,
    });

    if (!service) {
      throw new NotFoundException({
        code: 'SERVICE_NOT_FOUND',
        message: 'Service not found.',
      });
    }

    return service;
  }

  async create(
    input: CreateServiceDto,
    context?: ServiceOperationContext,
  ): Promise<ServiceResponse> {
    await this.ensureNameAvailable(input.name);

    const service = await this.prisma.service.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        durationMinutes: input.durationMinutes,
        priceCents: input.priceCents ?? null,
        active: input.active ?? true,
      },
      select: serviceSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'service.created',
      message: 'Service created.',
      actorUserId: context?.actorUserId,
      entityType: 'Service',
      entityId: service.id,
      layer: 'service',
      module: 'services',
      context,
      metadata: {
        durationMinutes: service.durationMinutes,
        hasDescription: Boolean(service.description),
        hasPrice: service.priceCents !== null,
        active: service.active,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.SERVICE,
      entityId: service.id,
      actorUserId: context?.actorUserId,
      action: 'service.created',
      title: `Se creo el servicio ${service.name}.`,
      metadata: {
        durationMinutes: service.durationMinutes,
        hasDescription: Boolean(service.description),
        hasPrice: service.priceCents !== null,
        active: service.active,
      },
    });

    return service;
  }

  async update(
    id: string,
    input: UpdateServiceDto,
    context?: ServiceOperationContext,
  ): Promise<ServiceResponse> {
    const data = this.buildUpdateData(input);
    const changedFields = Object.keys(data);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'SERVICE_UPDATE_EMPTY',
        message: 'Provide at least one service field to update.',
      });
    }

    await this.ensureServiceExists(id);
    await this.ensureNameAvailable(input.name, id);

    const service = await this.prisma.service.update({
      where: {
        id,
      },
      data,
      select: serviceSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'service.updated',
      message: 'Service updated.',
      actorUserId: context?.actorUserId,
      entityType: 'Service',
      entityId: service.id,
      layer: 'service',
      module: 'services',
      context,
      metadata: {
        changedFields,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.SERVICE,
      entityId: service.id,
      actorUserId: context?.actorUserId,
      action: 'service.updated',
      title: `Se actualizo el servicio ${service.name}.`,
      metadata: {
        changedFields,
      },
    });

    return service;
  }

  async remove(
    id: string,
    context?: ServiceOperationContext,
  ): Promise<ServiceResponse> {
    await this.ensureServiceExists(id);

    const appointmentsCount = await this.prisma.appointment.count({
      where: {
        serviceId: id,
      },
    });

    if (appointmentsCount > 0) {
      throw new ConflictException({
        code: 'SERVICE_HAS_APPOINTMENTS',
        message:
          'Service has appointments and cannot be deleted while appointments exist.',
        details: {
          appointments: appointmentsCount,
        },
      });
    }

    const service = await this.prisma.service.delete({
      where: {
        id,
      },
      select: serviceSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'service.deleted',
      message: 'Service deleted.',
      actorUserId: context?.actorUserId,
      entityType: 'Service',
      entityId: service.id,
      layer: 'service',
      module: 'services',
      context,
      metadata: {
        deleteMode: 'physical',
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.SERVICE,
      entityId: service.id,
      actorUserId: context?.actorUserId,
      action: 'service.deleted',
      title: `Se elimino el servicio ${service.name}.`,
      metadata: {
        deleteMode: 'physical',
      },
    });

    return service;
  }

  private async ensureServiceExists(id: string): Promise<void> {
    const service = await this.prisma.service.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    if (!service) {
      throw new NotFoundException({
        code: 'SERVICE_NOT_FOUND',
        message: 'Service not found.',
      });
    }
  }

  private async ensureNameAvailable(
    name: string | undefined,
    ignoredServiceId?: string,
  ): Promise<void> {
    if (!name) {
      return;
    }

    const service = await this.prisma.service.findUnique({
      where: {
        name,
      },
      select: {
        id: true,
      },
    });

    if (service && service.id !== ignoredServiceId) {
      throw new ConflictException({
        code: 'SERVICE_NAME_ALREADY_EXISTS',
        message: 'Another service already uses this name.',
      });
    }
  }

  private buildUpdateData(input: UpdateServiceDto): Prisma.ServiceUpdateInput {
    const data: Prisma.ServiceUpdateInput = {};

    if (input.name !== undefined) {
      data.name = input.name;
    }

    if (input.description !== undefined) {
      data.description = input.description;
    }

    if (input.durationMinutes !== undefined) {
      data.durationMinutes = input.durationMinutes;
    }

    if (input.priceCents !== undefined) {
      data.priceCents = input.priceCents;
    }

    if (input.active !== undefined) {
      data.active = input.active;
    }

    return data;
  }
}
