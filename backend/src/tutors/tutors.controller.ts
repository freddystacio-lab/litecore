import {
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
import { SystemEventContext } from '../system-events/system-events.types';
import { CreateTutorDto } from './dto/create-tutor.dto';
import { ListTutorsQueryDto } from './dto/list-tutors-query.dto';
import { TutorIdParamDto } from './dto/tutor-id-param.dto';
import { TutorResponseDto } from './dto/tutor-response.dto';
import { UpdateTutorDto } from './dto/update-tutor.dto';
import { TutorsService } from './tutors.service';

type TutorOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('tutors')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('tutors')
export class TutorsController {
  constructor(private readonly tutorsService: TutorsService) {}

  @Get()
  @ApiOperation({
    summary: 'List tutors',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Busca tutores por nombre o apellido.',
    example: 'camila',
  })
  @ApiOkResponse({
    description: 'Returns every tutor ordered by name.',
    type: TutorResponseDto,
    isArray: true,
  })
  findAll(@Query() query: ListTutorsQueryDto) {
    return this.tutorsService.findAll(query.search);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one tutor',
  })
  @ApiParam({
    name: 'id',
    description: 'Tutor id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested tutor.',
    type: TutorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Tutor not found.',
  })
  findOne(@Param() params: TutorIdParamDto) {
    return this.tutorsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create tutor',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a tutor.',
    type: TutorResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid tutor payload.',
  })
  @ApiConflictResponse({
    description: 'Another tutor already uses a unique value.',
  })
  create(@Body() input: CreateTutorDto, @Req() request: RequestWithContext) {
    return this.tutorsService.create(input, this.toEventContext(request));
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update tutor',
  })
  @ApiParam({
    name: 'id',
    description: 'Tutor id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a tutor.',
    type: TutorResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid tutor payload.',
  })
  @ApiNotFoundResponse({
    description: 'Tutor not found.',
  })
  @ApiConflictResponse({
    description: 'Another tutor already uses a unique value.',
  })
  update(
    @Param() params: TutorIdParamDto,
    @Body() input: UpdateTutorDto,
    @Req() request: RequestWithContext,
  ) {
    return this.tutorsService.update(
      params.id,
      input,
      this.toEventContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete tutor',
    description:
      'Uses physical delete for the MVP. Tutors with pets are protected until a soft-delete policy is defined.',
  })
  @ApiParam({
    name: 'id',
    description: 'Tutor id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed tutor.',
    type: TutorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Tutor not found.',
  })
  @ApiConflictResponse({
    description: 'Tutor still has pets.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete tutors.',
  })
  @Roles(UserRole.ADMIN)
  remove(@Param() params: TutorIdParamDto, @Req() request: RequestWithContext) {
    return this.tutorsService.remove(params.id, this.toEventContext(request));
  }

  private toEventContext(request: RequestWithContext): TutorOperationContext {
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
