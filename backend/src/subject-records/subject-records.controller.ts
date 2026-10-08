import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { ClinicalRecordsService } from '../clinical-records/clinical-records.service';
import { CreateClinicalRecordDto } from '../clinical-records/dto/create-clinical-record.dto';
import { UpdateClinicalRecordDto } from '../clinical-records/dto/update-clinical-record.dto';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateSubjectRecordDto } from './dto/create-subject-record.dto';
import { SubjectRecordIdParamDto } from './dto/subject-record-id-param.dto';
import { SubjectRecordResponseDto } from './dto/subject-record-response.dto';
import { UpdateSubjectRecordDto } from './dto/update-subject-record.dto';

type SubjectRecordOperationContext = SystemEventContext & {
  actorUserId?: string;
};

type SubjectRecordSubjectAliasInput = {
  subjectId?: string | null;
  petId?: string | null;
};

@ApiTags('subject-records')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('subject-records')
export class SubjectRecordsController {
  constructor(
    private readonly clinicalRecordsService: ClinicalRecordsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List subject records',
    description:
      'LiteCore alias for clinical records. The physical model, stored relations, audit actions, and response field petId still use ClinicalRecord/petId during the migration.',
  })
  @ApiOkResponse({
    description: 'Returns every subject record ordered by creation date.',
    type: SubjectRecordResponseDto,
    isArray: true,
  })
  findAll() {
    return this.clinicalRecordsService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one subject record',
    description:
      'LiteCore alias for a clinical record. VetLite still shows this concept as Ficha clinica and the underlying Prisma model remains ClinicalRecord.',
  })
  @ApiParam({
    name: 'id',
    description: 'Subject record id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested subject record.',
    type: SubjectRecordResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Subject record not found.',
  })
  findOne(@Param() params: SubjectRecordIdParamDto) {
    return this.clinicalRecordsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create subject record',
    description:
      'Creates a LiteCore subject record using the current ClinicalRecord persistence and sensitive-data protections. During migration, subjectId is accepted as an alias for petId and saved internally as petId.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a subject record.',
    type: SubjectRecordResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid subject record payload, missing subjectId/petId, or conflicting alias values.',
  })
  @ApiNotFoundResponse({
    description: 'Subject/pet, user or WorkSession not found.',
  })
  @ApiConflictResponse({
    description:
      'The WorkSession is not in progress or already has a principal clinical record.',
  })
  create(
    @Body() input: CreateSubjectRecordDto,
    @Req() request: RequestWithContext,
  ) {
    return this.clinicalRecordsService.create(
      this.toClinicalRecordCreateInput(input),
      this.toOperationContext(request),
    );
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update subject record',
    description:
      'Updates a LiteCore subject record using the current ClinicalRecord persistence and sensitive-data protections. subjectId remains a temporary request alias for petId.',
  })
  @ApiParam({
    name: 'id',
    description: 'Subject record id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a subject record.',
    type: SubjectRecordResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid subject record payload or conflicting subjectId/petId.',
  })
  @ApiNotFoundResponse({
    description: 'Subject record, subject/pet, user or WorkSession not found.',
  })
  @ApiConflictResponse({
    description:
      'The subject record is locked or the WorkSession cannot accept it.',
  })
  update(
    @Param() params: SubjectRecordIdParamDto,
    @Body() input: UpdateSubjectRecordDto,
    @Req() request: RequestWithContext,
  ) {
    return this.clinicalRecordsService.update(
      params.id,
      this.toClinicalRecordUpdateInput(input),
      this.toOperationContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete subject record',
    description:
      'LiteCore alias for clinical record deletion. Uses the same physical-delete MVP policy and terminal WorkSession protections as /clinical-records.',
  })
  @ApiParam({
    name: 'id',
    description: 'Subject record id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed subject record.',
    type: SubjectRecordResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Subject record not found.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete subject records.',
  })
  @ApiConflictResponse({
    description:
      'Subject records linked to terminal WorkSessions cannot be deleted by normal CRUD.',
  })
  @Roles(UserRole.ADMIN)
  remove(
    @Param() params: SubjectRecordIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.clinicalRecordsService.remove(
      params.id,
      this.toOperationContext(request),
    );
  }

  private toClinicalRecordCreateInput(
    input: CreateSubjectRecordDto,
  ): CreateClinicalRecordDto {
    const petId = this.resolvePetId(input, true);
    const clinicalRecordInput = { ...input };
    delete clinicalRecordInput.subjectId;
    delete clinicalRecordInput.petId;

    return {
      ...clinicalRecordInput,
      petId,
    } as CreateClinicalRecordDto;
  }

  private toClinicalRecordUpdateInput(
    input: UpdateSubjectRecordDto,
  ): UpdateClinicalRecordDto {
    const petId = this.resolvePetId(input, false);
    const clinicalRecordInput = { ...input };
    delete clinicalRecordInput.subjectId;
    delete clinicalRecordInput.petId;

    if (petId !== undefined) {
      clinicalRecordInput.petId = petId;
    }

    return clinicalRecordInput as UpdateClinicalRecordDto;
  }

  private resolvePetId(
    input: SubjectRecordSubjectAliasInput,
    required: true,
  ): string;
  private resolvePetId(
    input: SubjectRecordSubjectAliasInput,
    required: false,
  ): string | undefined;
  private resolvePetId(
    input: SubjectRecordSubjectAliasInput,
    required: boolean,
  ): string | undefined {
    const subjectId = input.subjectId ?? undefined;
    const petId = input.petId ?? undefined;

    if (subjectId && petId && subjectId !== petId) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message:
          'subjectId and petId must match while subject records are mapped to the ClinicalRecord.petId field.',
      });
    }

    const resolvedPetId = subjectId ?? petId;

    if (required && !resolvedPetId) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message:
          'subjectId is required to create a subject record. petId is accepted temporarily for legacy clients.',
      });
    }

    return resolvedPetId;
  }

  private toOperationContext(
    request: RequestWithContext,
  ): SubjectRecordOperationContext {
    return {
      requestId: getRequestId(request),
      ipAddress: request.ip,
      userAgent: this.getHeader(request, 'user-agent'),
      actorUserId: request.user?.id,
    };
  }

  private getHeader(
    request: RequestWithContext,
    name: string,
  ): string | undefined {
    const value = request.headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  }
}
