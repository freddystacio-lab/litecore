import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ActivityLogEntityType,
  Prisma,
  WorkSessionStatus,
} from '@prisma/client';
import { ActivityLogsService } from '../activity-logs/activity-logs.service';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateClinicalRecordDto } from './dto/create-clinical-record.dto';
import { UpdateClinicalRecordDto } from './dto/update-clinical-record.dto';

const clinicalRecordSelect = {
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
} satisfies Prisma.ClinicalRecordSelect;

type ClinicalRecordResponse = Prisma.ClinicalRecordGetPayload<{
  select: typeof clinicalRecordSelect;
}>;

type ClinicalRecordOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@Injectable()
export class ClinicalRecordsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
    private readonly activityLogs: ActivityLogsService,
  ) {}

  findAll(): Promise<ClinicalRecordResponse[]> {
    return this.prisma.clinicalRecord.findMany({
      select: clinicalRecordSelect,
      orderBy: [
        {
          createdAt: 'desc',
        },
        {
          updatedAt: 'desc',
        },
      ],
    });
  }

  async findOne(id: string): Promise<ClinicalRecordResponse> {
    return this.getExistingClinicalRecord(id);
  }

  async create(
    input: CreateClinicalRecordDto,
    context?: ClinicalRecordOperationContext,
  ): Promise<ClinicalRecordResponse> {
    const createdById = input.createdById ?? context?.actorUserId ?? null;
    const workSessionId = input.workSessionId ?? null;

    await this.ensurePetExists(input.petId);
    await this.ensureUserExists(createdById);
    await this.ensureWorkSessionAcceptsClinicalRecord(
      workSessionId,
      input.petId,
    );

    let clinicalRecord: ClinicalRecordResponse;
    try {
      clinicalRecord = await this.prisma.clinicalRecord.create({
        data: {
          title: input.title,
          notes: input.notes,
          diagnosis: input.diagnosis ?? null,
          treatment: input.treatment ?? null,
          petId: input.petId,
          createdById,
          workSessionId,
        },
        select: clinicalRecordSelect,
      });
    } catch (error) {
      this.handleUniqueWorkSessionConflict(error, workSessionId);
      throw error;
    }

    await this.systemEvents.recordAudit({
      action: 'clinical_record.created',
      message: 'Clinical record created.',
      actorUserId: context?.actorUserId,
      entityType: 'ClinicalRecord',
      entityId: clinicalRecord.id,
      layer: 'service',
      module: 'clinical-records',
      context,
      metadata: {
        petId: clinicalRecord.petId,
        hasDiagnosis: Boolean(clinicalRecord.diagnosis),
        hasTreatment: Boolean(clinicalRecord.treatment),
        hasCreatedBy: Boolean(clinicalRecord.createdById),
        hasWorkSession: Boolean(clinicalRecord.workSessionId),
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CLINICAL_RECORD,
      entityId: clinicalRecord.id,
      actorUserId: context?.actorUserId,
      action: 'clinical_record.created',
      title: 'Se agrego una ficha clinica.',
      metadata: {
        petId: clinicalRecord.petId,
        hasDiagnosis: Boolean(clinicalRecord.diagnosis),
        hasTreatment: Boolean(clinicalRecord.treatment),
        hasCreatedBy: Boolean(clinicalRecord.createdById),
        hasWorkSession: Boolean(clinicalRecord.workSessionId),
      },
    });

    return clinicalRecord;
  }

  async update(
    id: string,
    input: UpdateClinicalRecordDto,
    context?: ClinicalRecordOperationContext,
  ): Promise<ClinicalRecordResponse> {
    const data = this.buildUpdateData(input);
    const changedFields = Object.keys(data);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'CLINICAL_RECORD_UPDATE_EMPTY',
        message: 'Provide at least one clinical record field to update.',
      });
    }

    const currentClinicalRecord = await this.getExistingClinicalRecord(id);
    await this.ensureClinicalRecordEditable(currentClinicalRecord);

    const candidatePetId = input.petId ?? currentClinicalRecord.petId;
    const candidateWorkSessionId =
      input.workSessionId !== undefined
        ? input.workSessionId
        : currentClinicalRecord.workSessionId;

    if (input.petId !== undefined) {
      await this.ensurePetExists(input.petId);
    }

    if (input.createdById !== undefined) {
      await this.ensureUserExists(input.createdById);
    }

    await this.ensureWorkSessionAcceptsClinicalRecord(
      candidateWorkSessionId,
      candidatePetId,
      id,
    );

    let clinicalRecord: ClinicalRecordResponse;
    try {
      clinicalRecord = await this.prisma.clinicalRecord.update({
        where: {
          id,
        },
        data,
        select: clinicalRecordSelect,
      });
    } catch (error) {
      this.handleUniqueWorkSessionConflict(error, candidateWorkSessionId);
      throw error;
    }

    await this.systemEvents.recordAudit({
      action: 'clinical_record.updated',
      message: 'Clinical record updated.',
      actorUserId: context?.actorUserId,
      entityType: 'ClinicalRecord',
      entityId: clinicalRecord.id,
      layer: 'service',
      module: 'clinical-records',
      context,
      metadata: {
        changedFields,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CLINICAL_RECORD,
      entityId: clinicalRecord.id,
      actorUserId: context?.actorUserId,
      action: 'clinical_record.updated',
      title: 'Se actualizo una ficha clinica.',
      metadata: {
        changedFields,
      },
    });

    return clinicalRecord;
  }

  async remove(
    id: string,
    context?: ClinicalRecordOperationContext,
  ): Promise<ClinicalRecordResponse> {
    const currentClinicalRecord = await this.getExistingClinicalRecord(id);
    await this.ensureClinicalRecordEditable(currentClinicalRecord);

    const clinicalRecord = await this.prisma.clinicalRecord.delete({
      where: {
        id,
      },
      select: clinicalRecordSelect,
    });

    await this.systemEvents.recordAudit({
      action: 'clinical_record.deleted',
      message: 'Clinical record deleted.',
      actorUserId: context?.actorUserId,
      entityType: 'ClinicalRecord',
      entityId: clinicalRecord.id,
      layer: 'service',
      module: 'clinical-records',
      context,
      metadata: {
        deleteMode: 'physical',
        petId: clinicalRecord.petId,
      },
    });

    await this.activityLogs.record({
      entityType: ActivityLogEntityType.CLINICAL_RECORD,
      entityId: clinicalRecord.id,
      actorUserId: context?.actorUserId,
      action: 'clinical_record.deleted',
      title: 'Se elimino una ficha clinica.',
      metadata: {
        deleteMode: 'physical',
        petId: clinicalRecord.petId,
      },
    });

    return clinicalRecord;
  }

  private async getExistingClinicalRecord(
    id: string,
  ): Promise<ClinicalRecordResponse> {
    const clinicalRecord = await this.prisma.clinicalRecord.findUnique({
      where: {
        id,
      },
      select: clinicalRecordSelect,
    });

    if (!clinicalRecord) {
      throw new NotFoundException({
        code: 'CLINICAL_RECORD_NOT_FOUND',
        message: 'Clinical record not found.',
      });
    }

    return clinicalRecord;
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
        message: 'Pet not found for this clinical record.',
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
        message: 'User not found for this clinical record.',
      });
    }
  }

  private async ensureWorkSessionAcceptsClinicalRecord(
    workSessionId: string | null | undefined,
    petId: string,
    currentClinicalRecordId?: string,
  ): Promise<void> {
    if (!workSessionId) {
      return;
    }

    const workSession = await this.prisma.workSession.findUnique({
      where: {
        id: workSessionId,
      },
      select: {
        id: true,
        petId: true,
        status: true,
      },
    });

    if (!workSession) {
      throw new NotFoundException({
        code: 'WORK_SESSION_NOT_FOUND',
        message: 'WorkSession not found for this clinical record.',
      });
    }

    if (workSession.petId !== petId) {
      throw new BadRequestException({
        code: 'CLINICAL_RECORD_WORK_SESSION_PET_MISMATCH',
        message: 'Clinical record and WorkSession must belong to the same pet.',
        details: {
          workSessionId,
          clinicalRecordPetId: petId,
          workSessionPetId: workSession.petId,
        },
      });
    }

    if (workSession.status !== WorkSessionStatus.IN_PROGRESS) {
      throw new ConflictException({
        code: 'CLINICAL_RECORD_WORK_SESSION_NOT_IN_PROGRESS',
        message:
          'Clinical records can only be attached while the WorkSession is IN_PROGRESS.',
        details: {
          workSessionId,
          status: workSession.status,
        },
      });
    }

    const existingLinkedRecord = await this.prisma.clinicalRecord.findFirst({
      where: {
        workSessionId,
        ...(currentClinicalRecordId
          ? {
              id: {
                not: currentClinicalRecordId,
              },
            }
          : {}),
      },
      select: {
        id: true,
      },
    });

    if (existingLinkedRecord) {
      this.throwWorkSessionAlreadyLinked(workSessionId);
    }
  }

  private async ensureClinicalRecordEditable(
    clinicalRecord: ClinicalRecordResponse,
  ): Promise<void> {
    if (!clinicalRecord.workSessionId) {
      return;
    }

    const workSession = await this.prisma.workSession.findUnique({
      where: {
        id: clinicalRecord.workSessionId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (
      workSession?.status === WorkSessionStatus.COMPLETED ||
      workSession?.status === WorkSessionStatus.CANCELLED
    ) {
      throw new ConflictException({
        code: 'CLINICAL_RECORD_WORK_SESSION_LOCKED',
        message:
          'Clinical records linked to terminal WorkSessions cannot be changed by normal CRUD.',
        details: {
          workSessionId: workSession.id,
          status: workSession.status,
        },
      });
    }
  }

  private handleUniqueWorkSessionConflict(
    error: unknown,
    workSessionId: string | null | undefined,
  ): void {
    if (
      workSessionId &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      this.throwWorkSessionAlreadyLinked(workSessionId);
    }
  }

  private throwWorkSessionAlreadyLinked(workSessionId: string): never {
    throw new ConflictException({
      code: 'CLINICAL_RECORD_WORK_SESSION_ALREADY_LINKED',
      message: 'This WorkSession already has a principal clinical record.',
      details: {
        workSessionId,
      },
    });
  }

  private buildUpdateData(
    input: UpdateClinicalRecordDto,
  ): Prisma.ClinicalRecordUncheckedUpdateInput {
    const data: Prisma.ClinicalRecordUncheckedUpdateInput = {};

    if (input.title !== undefined) {
      data.title = input.title;
    }

    if (input.notes !== undefined) {
      data.notes = input.notes;
    }

    if (input.diagnosis !== undefined) {
      data.diagnosis = input.diagnosis;
    }

    if (input.treatment !== undefined) {
      data.treatment = input.treatment;
    }

    if (input.petId !== undefined) {
      data.petId = input.petId;
    }

    if (input.createdById !== undefined) {
      data.createdById = input.createdById;
    }

    if (input.workSessionId !== undefined) {
      data.workSessionId = input.workSessionId;
    }

    return data;
  }
}
