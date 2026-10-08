import {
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
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { SystemEventContext } from '../system-events/system-events.types';
import { ClinicalRecordsService } from './clinical-records.service';
import { ClinicalRecordIdParamDto } from './dto/clinical-record-id-param.dto';
import { ClinicalRecordResponseDto } from './dto/clinical-record-response.dto';
import { CreateClinicalRecordDto } from './dto/create-clinical-record.dto';
import { UpdateClinicalRecordDto } from './dto/update-clinical-record.dto';

type ClinicalRecordOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('clinical-records')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('clinical-records')
export class ClinicalRecordsController {
  constructor(
    private readonly clinicalRecordsService: ClinicalRecordsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List clinical records',
    description: 'Clinical record data is sensitive and requires auth when enabled.',
  })
  @ApiOkResponse({
    description: 'Returns every clinical record ordered by creation date.',
    type: ClinicalRecordResponseDto,
    isArray: true,
  })
  findAll() {
    return this.clinicalRecordsService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one clinical record',
    description: 'Clinical record data is sensitive and requires auth when enabled.',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical record id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested clinical record.',
    type: ClinicalRecordResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Clinical record not found.',
  })
  findOne(@Param() params: ClinicalRecordIdParamDto) {
    return this.clinicalRecordsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create clinical record',
    description: 'Clinical record data is sensitive and requires auth when enabled.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a clinical record.',
    type: ClinicalRecordResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid clinical record payload.',
  })
  @ApiNotFoundResponse({
    description: 'Pet, user or WorkSession not found.',
  })
  @ApiConflictResponse({
    description:
      'The WorkSession is not in progress or already has a principal clinical record.',
  })
  create(
    @Body() input: CreateClinicalRecordDto,
    @Req() request: RequestWithContext,
  ) {
    return this.clinicalRecordsService.create(
      input,
      this.toOperationContext(request),
    );
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update clinical record',
    description: 'Clinical record data is sensitive and requires auth when enabled.',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical record id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a clinical record.',
    type: ClinicalRecordResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid clinical record payload.',
  })
  @ApiNotFoundResponse({
    description: 'Clinical record, pet, user or WorkSession not found.',
  })
  @ApiConflictResponse({
    description:
      'The clinical record is locked or the WorkSession cannot accept it.',
  })
  update(
    @Param() params: ClinicalRecordIdParamDto,
    @Body() input: UpdateClinicalRecordDto,
    @Req() request: RequestWithContext,
  ) {
    return this.clinicalRecordsService.update(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete clinical record',
    description: 'Uses physical delete for the MVP. Clinical data is sensitive.',
  })
  @ApiParam({
    name: 'id',
    description: 'Clinical record id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed clinical record.',
    type: ClinicalRecordResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Clinical record not found.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete clinical records.',
  })
  @ApiConflictResponse({
    description:
      'Clinical records linked to terminal WorkSessions cannot be deleted by normal CRUD.',
  })
  @Roles(UserRole.ADMIN)
  remove(
    @Param() params: ClinicalRecordIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.clinicalRecordsService.remove(
      params.id,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): ClinicalRecordOperationContext {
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
