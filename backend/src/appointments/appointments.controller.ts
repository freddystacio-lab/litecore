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
import { RequiresBusinessModule } from '../business-settings/business-module.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { SystemEventContext } from '../system-events/system-events.types';
import { AppointmentIdParamDto } from './dto/appointment-id-param.dto';
import { AppointmentResponseDto } from './dto/appointment-response.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { ListAppointmentsQueryDto } from './dto/list-appointments-query.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { AppointmentsService } from './appointments.service';

type AppointmentOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('appointments')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@ApiConflictResponse({
  description: 'The agenda business module is disabled.',
})
@Controller('appointments')
@RequiresBusinessModule('agenda')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get()
  @ApiOperation({
    summary: 'List appointments',
  })
  @ApiQuery({
    name: 'from',
    required: false,
    type: String,
    description: 'Inicio del rango visible de agenda.',
    example: '2026-06-01T00:00:00.000Z',
  })
  @ApiQuery({
    name: 'to',
    required: false,
    type: String,
    description: 'Termino del rango visible de agenda.',
    example: '2026-07-01T00:00:00.000Z',
  })
  @ApiOkResponse({
    description:
      'Returns appointments ordered by start date. When from/to are provided, returns appointments that overlap that range.',
    type: AppointmentResponseDto,
    isArray: true,
  })
  findAll(@Query() query: ListAppointmentsQueryDto) {
    return this.appointmentsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one appointment',
  })
  @ApiParam({
    name: 'id',
    description: 'Appointment id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested appointment.',
    type: AppointmentResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Appointment not found.',
  })
  findOne(@Param() params: AppointmentIdParamDto) {
    return this.appointmentsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create appointment',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns an appointment.',
    type: AppointmentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid appointment payload or time range.',
  })
  @ApiConflictResponse({
    description: 'Pet already has an appointment in this time range.',
  })
  @ApiNotFoundResponse({
    description: 'Pet, service, or user not found.',
  })
  create(
    @Body() input: CreateAppointmentDto,
    @Req() request: RequestWithContext,
  ) {
    return this.appointmentsService.create(
      input,
      this.toEventContext(request),
    );
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update appointment',
  })
  @ApiParam({
    name: 'id',
    description: 'Appointment id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns an appointment.',
    type: AppointmentResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid appointment payload or time range.',
  })
  @ApiConflictResponse({
    description: 'Pet already has an appointment in this time range.',
  })
  @ApiNotFoundResponse({
    description: 'Appointment, pet, service, or user not found.',
  })
  update(
    @Param() params: AppointmentIdParamDto,
    @Body() input: UpdateAppointmentDto,
    @Req() request: RequestWithContext,
  ) {
    return this.appointmentsService.update(
      params.id,
      input,
      this.toEventContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete appointment',
    description:
      'Uses physical delete for the MVP. Appointments with reminders are protected.',
  })
  @ApiParam({
    name: 'id',
    description: 'Appointment id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed appointment.',
    type: AppointmentResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Appointment not found.',
  })
  @ApiConflictResponse({
    description: 'Appointment still has reminders.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete appointments.',
  })
  @Roles(UserRole.ADMIN)
  remove(
    @Param() params: AppointmentIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.appointmentsService.remove(
      params.id,
      this.toEventContext(request),
    );
  }

  private toEventContext(
    request: RequestWithContext,
  ): AppointmentOperationContext {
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
