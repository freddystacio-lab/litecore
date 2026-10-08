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
  ApiBadRequestResponse,
  ApiBearerAuth,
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
import { AppointmentsService } from '../appointments/appointments.service';
import { CreateAppointmentDto } from '../appointments/dto/create-appointment.dto';
import { UpdateAppointmentDto } from '../appointments/dto/update-appointment.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { RequiresBusinessModule } from '../business-settings/business-module.decorator';
import {
  RequestWithContext,
  getRequestId,
} from '../common/http/request-context.types';
import { SystemEventContext } from '../system-events/system-events.types';
import { BookingIdParamDto } from './dto/booking-id-param.dto';
import { BookingResponseDto } from './dto/booking-response.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';

type BookingOperationContext = SystemEventContext & {
  actorUserId?: string;
};

type BookingSubjectAliasInput = {
  subjectId?: string | null;
  petId?: string | null;
};

@ApiTags('bookings')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@ApiConflictResponse({
  description: 'The agenda business module is disabled.',
})
@Controller('bookings')
@RequiresBusinessModule('agenda')
export class BookingsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get()
  @ApiOperation({
    summary: 'List bookings',
    description:
      'LiteCore alias for appointments. The physical model, stored relations, audit actions, and response field petId still use Appointment/petId during the migration.',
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
      'Returns bookings ordered by start date. When from/to are provided, returns bookings that overlap that range.',
    type: BookingResponseDto,
    isArray: true,
  })
  findAll(@Query() query: ListBookingsQueryDto) {
    return this.appointmentsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one booking',
    description:
      'LiteCore alias for an appointment record. VetLite still shows this concept as Cita.',
  })
  @ApiParam({
    name: 'id',
    description: 'Booking id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested booking.',
    type: BookingResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Booking not found.',
  })
  findOne(@Param() params: BookingIdParamDto) {
    return this.appointmentsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create booking',
    description:
      'Creates a LiteCore booking using the current Appointment persistence and business rules. During migration, subjectId is accepted as an alias for petId and saved internally as petId.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a booking.',
    type: BookingResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      'Invalid booking payload, missing subjectId/petId, invalid time range, or conflicting alias values.',
  })
  @ApiConflictResponse({
    description: 'Subject/pet already has a booking in this time range.',
  })
  @ApiNotFoundResponse({
    description: 'Subject/pet, service, or user not found.',
  })
  create(@Body() input: CreateBookingDto, @Req() request: RequestWithContext) {
    return this.appointmentsService.create(
      this.toAppointmentCreateInput(input),
      this.toEventContext(request),
    );
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update booking',
    description:
      'Updates a LiteCore booking using the current Appointment persistence and business rules. subjectId remains a temporary request alias for petId.',
  })
  @ApiParam({
    name: 'id',
    description: 'Booking id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a booking.',
    type: BookingResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid booking payload, invalid time range, or conflicting subjectId/petId.',
  })
  @ApiConflictResponse({
    description: 'Subject/pet already has a booking in this time range.',
  })
  @ApiNotFoundResponse({
    description: 'Booking, subject/pet, service, or user not found.',
  })
  update(
    @Param() params: BookingIdParamDto,
    @Body() input: UpdateBookingDto,
    @Req() request: RequestWithContext,
  ) {
    return this.appointmentsService.update(
      params.id,
      this.toAppointmentUpdateInput(input),
      this.toEventContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete booking',
    description:
      'LiteCore alias for appointment deletion. Uses the same physical-delete MVP policy and reminder protections as /appointments.',
  })
  @ApiParam({
    name: 'id',
    description: 'Booking id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed booking.',
    type: BookingResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Booking not found.',
  })
  @ApiConflictResponse({
    description: 'Booking still has reminders.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete bookings.',
  })
  @Roles(UserRole.ADMIN)
  remove(
    @Param() params: BookingIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.appointmentsService.remove(
      params.id,
      this.toEventContext(request),
    );
  }

  private toAppointmentCreateInput(
    input: CreateBookingDto,
  ): CreateAppointmentDto {
    const petId = this.resolvePetId(input, true);
    const appointmentInput = { ...input };
    delete appointmentInput.subjectId;
    delete appointmentInput.petId;

    return {
      ...appointmentInput,
      petId,
    } as CreateAppointmentDto;
  }

  private toAppointmentUpdateInput(
    input: UpdateBookingDto,
  ): UpdateAppointmentDto {
    const petId = this.resolvePetId(input, false);
    const appointmentInput = { ...input };
    delete appointmentInput.subjectId;
    delete appointmentInput.petId;

    if (petId !== undefined) {
      appointmentInput.petId = petId;
    }

    return appointmentInput as UpdateAppointmentDto;
  }

  private resolvePetId(input: BookingSubjectAliasInput, required: true): string;
  private resolvePetId(
    input: BookingSubjectAliasInput,
    required: false,
  ): string | undefined;
  private resolvePetId(
    input: BookingSubjectAliasInput,
    required: boolean,
  ): string | undefined {
    const subjectId = input.subjectId ?? undefined;
    const petId = input.petId ?? undefined;

    if (subjectId && petId && subjectId !== petId) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message:
          'subjectId and petId must match while bookings are mapped to the Appointment.petId field.',
      });
    }

    const resolvedPetId = subjectId ?? petId;

    if (required && !resolvedPetId) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message:
          'subjectId is required to create a booking. petId is accepted temporarily for legacy clients.',
      });
    }

    return resolvedPetId;
  }

  private toEventContext(request: RequestWithContext): BookingOperationContext {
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
