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
import { TutorsService } from '../tutors/tutors.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { CustomerIdParamDto } from './dto/customer-id-param.dto';
import { CustomerResponseDto } from './dto/customer-response.dto';
import { ListCustomersQueryDto } from './dto/list-customers-query.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

type CustomerOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('customers')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('customers')
export class CustomersController {
  constructor(private readonly tutorsService: TutorsService) {}

  @Get()
  @ApiOperation({
    summary: 'List customers',
    description:
      'LiteCore alias for tutors. The physical model and stored activity still use Tutor during the migration.',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Busca customers/clientes por nombre o apellido.',
    example: 'camila',
  })
  @ApiOkResponse({
    description: 'Returns every customer ordered by name.',
    type: CustomerResponseDto,
    isArray: true,
  })
  findAll(@Query() query: ListCustomersQueryDto) {
    return this.tutorsService.findAll(query.search);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one customer',
    description:
      'LiteCore alias for a tutor record. Response fields remain stable during the migration.',
  })
  @ApiParam({
    name: 'id',
    description: 'Customer id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested customer.',
    type: CustomerResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Customer not found.',
  })
  findOne(@Param() params: CustomerIdParamDto) {
    return this.tutorsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create customer',
    description:
      'Creates a LiteCore customer using the current Tutor persistence and business rules.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a customer.',
    type: CustomerResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid customer payload.',
  })
  @ApiConflictResponse({
    description: 'Another customer already uses a unique value.',
  })
  create(@Body() input: CreateCustomerDto, @Req() request: RequestWithContext) {
    return this.tutorsService.create(input, this.toEventContext(request));
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update customer',
    description:
      'Updates a LiteCore customer using the current Tutor persistence and business rules.',
  })
  @ApiParam({
    name: 'id',
    description: 'Customer id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a customer.',
    type: CustomerResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid customer payload.',
  })
  @ApiNotFoundResponse({
    description: 'Customer not found.',
  })
  @ApiConflictResponse({
    description: 'Another customer already uses a unique value.',
  })
  update(
    @Param() params: CustomerIdParamDto,
    @Body() input: UpdateCustomerDto,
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
    summary: 'Delete customer',
    description:
      'LiteCore alias for tutor deletion. Uses the same physical-delete MVP policy and relationship protections as /tutors.',
  })
  @ApiParam({
    name: 'id',
    description: 'Customer id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed customer.',
    type: CustomerResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Customer not found.',
  })
  @ApiConflictResponse({
    description: 'Customer still has related subjects/pets.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete customers.',
  })
  @Roles(UserRole.ADMIN)
  remove(
    @Param() params: CustomerIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.tutorsService.remove(params.id, this.toEventContext(request));
  }

  private toEventContext(request: RequestWithContext): CustomerOperationContext {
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
