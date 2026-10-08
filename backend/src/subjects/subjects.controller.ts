import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { CreatePetDto } from '../pets/dto/create-pet.dto';
import { UpdatePetDto } from '../pets/dto/update-pet.dto';
import { PetsService } from '../pets/pets.service';
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { ListSubjectsQueryDto } from './dto/list-subjects-query.dto';
import { SubjectIdParamDto } from './dto/subject-id-param.dto';
import { SubjectResponseDto } from './dto/subject-response.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';

type SubjectOperationContext = SystemEventContext & {
  actorUserId?: string;
};

type SubjectCustomerAliasInput = {
  customerId?: string | null;
  tutorId?: string | null;
};

@ApiTags('subjects')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('subjects')
export class SubjectsController {
  constructor(private readonly petsService: PetsService) {}

  @Get()
  @ApiOperation({
    summary: 'List subjects',
    description:
      'LiteCore alias for pets. The physical model, stored relations, audit actions, and response field tutorId still use Pet/tutorId during the migration.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Busca subjects/mascotas por nombre.',
    example: 'luna',
  })
  @ApiOkResponse({
    description: 'Returns every subject ordered by name.',
    type: SubjectResponseDto,
    isArray: true,
  })
  findAll(@Query() query: ListSubjectsQueryDto) {
    return this.petsService.findAll(query.search);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one subject',
    description:
      'LiteCore alias for a pet record. VetLite still shows this concept as Mascota.',
  })
  @ApiParam({
    name: 'id',
    description: 'Subject id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested subject.',
    type: SubjectResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Subject not found.',
  })
  findOne(@Param() params: SubjectIdParamDto) {
    return this.petsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create subject',
    description:
      'Creates a LiteCore subject using the current Pet persistence and business rules. During migration, customerId is accepted as an alias for tutorId and saved internally as tutorId.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a subject.',
    type: SubjectResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid subject payload, missing customerId/tutorId, or conflicting alias values.',
  })
  @ApiNotFoundResponse({
    description: 'Customer/tutor not found.',
  })
  create(@Body() input: CreateSubjectDto, @Req() request: RequestWithContext) {
    return this.petsService.create(
      this.toPetCreateInput(input),
      this.toEventContext(request),
    );
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update subject',
    description:
      'Updates a LiteCore subject using the current Pet persistence and business rules. customerId remains a temporary request alias for tutorId.',
  })
  @ApiParam({
    name: 'id',
    description: 'Subject id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a subject.',
    type: SubjectResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid subject payload or conflicting customerId/tutorId.',
  })
  @ApiNotFoundResponse({
    description: 'Subject or customer/tutor not found.',
  })
  update(
    @Param() params: SubjectIdParamDto,
    @Body() input: UpdateSubjectDto,
    @Req() request: RequestWithContext,
  ) {
    return this.petsService.update(
      params.id,
      this.toPetUpdateInput(input),
      this.toEventContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete subject',
    description:
      'LiteCore alias for pet deletion. Uses the same physical-delete MVP policy and relationship protections as /pets.',
  })
  @ApiParam({
    name: 'id',
    description: 'Subject id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed subject.',
    type: SubjectResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Subject not found.',
  })
  @ApiConflictResponse({
    description: 'Subject still has related pet records.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete subjects.',
  })
  @Roles(UserRole.ADMIN)
  remove(
    @Param() params: SubjectIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.petsService.remove(params.id, this.toEventContext(request));
  }

  private toPetCreateInput(input: CreateSubjectDto): CreatePetDto {
    const tutorId = this.resolveTutorId(input, true);
    const petInput = { ...input };
    delete petInput.customerId;

    return {
      ...petInput,
      tutorId,
    } as CreatePetDto;
  }

  private toPetUpdateInput(input: UpdateSubjectDto): UpdatePetDto {
    const tutorId = this.resolveTutorId(input, false);
    const petInput = { ...input };
    delete petInput.customerId;
    delete petInput.tutorId;

    if (tutorId !== undefined) {
      petInput.tutorId = tutorId;
    }

    return petInput as UpdatePetDto;
  }

  private resolveTutorId(
    input: SubjectCustomerAliasInput,
    required: true,
  ): string;
  private resolveTutorId(
    input: SubjectCustomerAliasInput,
    required: false,
  ): string | undefined;
  private resolveTutorId(
    input: SubjectCustomerAliasInput,
    required: boolean,
  ): string | undefined {
    const customerId = input.customerId ?? undefined;
    const tutorId = input.tutorId ?? undefined;

    if (customerId && tutorId && customerId !== tutorId) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message:
          'customerId and tutorId must match while subjects are mapped to the Pet.tutorId field.',
      });
    }

    const resolvedTutorId = customerId ?? tutorId;

    if (required && !resolvedTutorId) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message:
          'customerId is required to create a subject. tutorId is accepted temporarily for legacy clients.',
      });
    }

    return resolvedTutorId;
  }

  private toEventContext(request: RequestWithContext): SubjectOperationContext {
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
