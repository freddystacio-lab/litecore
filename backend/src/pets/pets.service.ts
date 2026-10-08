import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  AttachmentEntityType,
  PetSex,
  Prisma,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import {
  AttachmentResponse,
  AttachmentsService,
} from '../attachments/attachments.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { SystemEventsService } from '../system-events/system-events.service';
import { CreatePetDto } from './dto/create-pet.dto';
import { UpdatePetDto } from './dto/update-pet.dto';

const petSelect = {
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
} satisfies Prisma.PetSelect;

type PetResponse = Prisma.PetGetPayload<{
  select: typeof petSelect;
}> & {
  primaryPhoto: AttachmentResponse | null;
};

type PetRelationCounts = {
  appointments: number;
  attachments: number;
  clinicalRecords: number;
  reminders: number;
};

type PetOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@Injectable()
export class PetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  async findAll(search?: string | null): Promise<PetResponse[]> {
    const pets = await this.prisma.pet.findMany({
      where: this.buildSearchWhere(search),
      select: petSelect,
      orderBy: [
        {
          name: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });

    return this.attachPrimaryPhotos(pets);
  }

  async findOne(id: string): Promise<PetResponse> {
    const pet = await this.prisma.pet.findUnique({
      where: {
        id,
      },
      select: petSelect,
    });

    if (!pet) {
      throw new NotFoundException({
        code: 'PET_NOT_FOUND',
        message: 'Pet not found.',
      });
    }

    return this.attachPrimaryPhoto(pet);
  }

  async create(
    input: CreatePetDto,
    context?: PetOperationContext,
  ): Promise<PetResponse> {
    await this.ensureTutorExists(input.tutorId);

    const pet = await this.prisma.pet.create({
      data: {
        name: input.name,
        species: input.species,
        breed: input.breed ?? null,
        sex: input.sex ?? PetSex.UNKNOWN,
        birthDate: input.birthDate ?? null,
        weightKg: input.weightKg ?? null,
        notes: input.notes ?? null,
        tutorId: input.tutorId,
      },
      select: petSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'pet.created',
      message: 'Pet created.',
      entityType: 'Pet',
      entityId: pet.id,
      layer: 'service',
      module: 'pets',
      context,
      metadata: {
        tutorId: pet.tutorId,
        sex: pet.sex,
        hasBreed: Boolean(pet.breed),
        hasBirthDate: Boolean(pet.birthDate),
        hasWeightKg: pet.weightKg !== null,
        hasNotes: Boolean(pet.notes),
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.PET,
      entityId: pet.id,
      actorUserId: context?.actorUserId,
      action: 'pet.created',
      title: `Se creo la mascota ${pet.name}.`,
      metadata: {
        tutorId: pet.tutorId,
        sex: pet.sex,
        hasBreed: Boolean(pet.breed),
        hasBirthDate: Boolean(pet.birthDate),
        hasWeightKg: pet.weightKg !== null,
        hasNotes: Boolean(pet.notes),
      },
    });

    return {
      ...pet,
      primaryPhoto: null,
    };
  }

  async update(
    id: string,
    input: UpdatePetDto,
    context?: PetOperationContext,
  ): Promise<PetResponse> {
    const data = this.buildUpdateData(input);
    const changedFields = Object.keys(data);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'PET_UPDATE_EMPTY',
        message: 'Provide at least one pet field to update.',
      });
    }

    if (input.tutorId !== undefined) {
      await this.ensureTutorExists(input.tutorId);
    }

    await this.ensurePetExists(id);

    const pet = await this.prisma.pet.update({
      where: {
        id,
      },
      data,
      select: petSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'pet.updated',
      message: 'Pet updated.',
      entityType: 'Pet',
      entityId: pet.id,
      layer: 'service',
      module: 'pets',
      context,
      metadata: {
        changedFields,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.PET,
      entityId: pet.id,
      actorUserId: context?.actorUserId,
      action: 'pet.updated',
      title: `Se actualizo la mascota ${pet.name}.`,
      metadata: {
        changedFields,
      },
    });

    return this.attachPrimaryPhoto(pet);
  }

  async remove(
    id: string,
    context?: PetOperationContext,
  ): Promise<PetResponse> {
    await this.ensurePetExists(id);

    const relationCounts = await this.countRelations(id);

    if (this.hasRelations(relationCounts)) {
      throw new ConflictException({
        code: 'PET_HAS_RELATIONS',
        message:
          'Pet has appointments, clinical records, reminders, or attachments and cannot be deleted while those records exist.',
        details: relationCounts,
      });
    }

    const pet = await this.prisma.pet.delete({
      where: {
        id,
      },
      select: petSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'pet.deleted',
      message: 'Pet deleted.',
      entityType: 'Pet',
      entityId: pet.id,
      layer: 'service',
      module: 'pets',
      context,
      metadata: {
        deleteMode: 'physical',
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.PET,
      entityId: pet.id,
      actorUserId: context?.actorUserId,
      action: 'pet.deleted',
      title: `Se elimino la mascota ${pet.name}.`,
      metadata: {
        deleteMode: 'physical',
      },
    });

    return {
      ...pet,
      primaryPhoto: null,
    };
  }

  private buildSearchWhere(
    search?: string | null,
  ): Prisma.PetWhereInput | undefined {
    const terms = this.splitSearchTerms(search);

    if (terms.length === 0) {
      return undefined;
    }

    return {
      AND: terms.map((term) => ({
        name: {
          contains: term,
          mode: 'insensitive',
        },
      })),
    };
  }

  private splitSearchTerms(search?: string | null): string[] {
    return search?.split(/\s+/).filter(Boolean) ?? [];
  }

  private async ensureTutorExists(tutorId: string): Promise<void> {
    const tutor = await this.prisma.tutor.findUnique({
      where: {
        id: tutorId,
      },
      select: {
        id: true,
      },
    });

    if (!tutor) {
      throw new NotFoundException({
        code: 'TUTOR_NOT_FOUND',
        message: 'Tutor not found for this pet.',
      });
    }
  }

  private async ensurePetExists(id: string): Promise<void> {
    const pet = await this.prisma.pet.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    if (!pet) {
      throw new NotFoundException({
        code: 'PET_NOT_FOUND',
        message: 'Pet not found.',
      });
    }
  }

  private async countRelations(id: string): Promise<PetRelationCounts> {
    const [appointments, attachments, clinicalRecords, reminders] =
      await Promise.all([
        this.prisma.appointment.count({
          where: {
            petId: id,
          },
        }),
        this.prisma.attachment.count({
          where: {
            entityType: {
              in: [AttachmentEntityType.PET, AttachmentEntityType.SUBJECT],
            },
            entityId: id,
          },
        }),
        this.prisma.clinicalRecord.count({
          where: {
            petId: id,
          },
        }),
        this.prisma.reminder.count({
          where: {
            petId: id,
          },
        }),
      ]);

    return {
      appointments,
      attachments,
      clinicalRecords,
      reminders,
    };
  }

  private hasRelations(relationCounts: PetRelationCounts): boolean {
    return Object.values(relationCounts).some((count) => count > 0);
  }

  private buildUpdateData(input: UpdatePetDto): Prisma.PetUncheckedUpdateInput {
    const data: Prisma.PetUncheckedUpdateInput = {};

    if (input.name !== undefined) {
      data.name = input.name;
    }

    if (input.species !== undefined) {
      data.species = input.species;
    }

    if (input.breed !== undefined) {
      data.breed = input.breed;
    }

    if (input.sex !== undefined) {
      data.sex = input.sex;
    }

    if (input.birthDate !== undefined) {
      data.birthDate = input.birthDate;
    }

    if (input.weightKg !== undefined) {
      data.weightKg = input.weightKg;
    }

    if (input.notes !== undefined) {
      data.notes = input.notes;
    }

    if (input.tutorId !== undefined) {
      data.tutorId = input.tutorId;
    }

    return data;
  }

  private async attachPrimaryPhotos(
    pets: Array<Prisma.PetGetPayload<{ select: typeof petSelect }>>,
  ): Promise<PetResponse[]> {
    const primaryPhotoByPetId =
      await this.attachmentsService.findPrimaryPhotosForPets(
        pets.map((pet) => pet.id),
      );

    return pets.map((pet) => ({
      ...pet,
      primaryPhoto: primaryPhotoByPetId.get(pet.id) ?? null,
    }));
  }

  private async attachPrimaryPhoto(
    pet: Prisma.PetGetPayload<{ select: typeof petSelect }>,
  ): Promise<PetResponse> {
    const primaryPhoto = await this.attachmentsService.findPrimaryPhotoForPet(
      pet.id,
    );

    return {
      ...pet,
      primaryPhoto,
    };
  }
}
