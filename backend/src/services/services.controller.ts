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
import { CreateServiceDto } from './dto/create-service.dto';
import { ServiceIdParamDto } from './dto/service-id-param.dto';
import { ServiceResponseDto } from './dto/service-response.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ServicesService } from './services.service';

type ServiceOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('services')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  @ApiOperation({
    summary: 'List services',
  })
  @ApiOkResponse({
    description: 'Returns every service ordered by active status and name.',
    type: ServiceResponseDto,
    isArray: true,
  })
  findAll() {
    return this.servicesService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one service',
  })
  @ApiParam({
    name: 'id',
    description: 'Service id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested service.',
    type: ServiceResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Service not found.',
  })
  findOne(@Param() params: ServiceIdParamDto) {
    return this.servicesService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create service',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a service.',
    type: ServiceResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid service payload.',
  })
  @ApiConflictResponse({
    description: 'Another service already uses a unique value.',
  })
  create(@Body() input: CreateServiceDto, @Req() request: RequestWithContext) {
    return this.servicesService.create(input, this.toOperationContext(request));
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update service',
  })
  @ApiParam({
    name: 'id',
    description: 'Service id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a service.',
    type: ServiceResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid service payload.',
  })
  @ApiConflictResponse({
    description: 'Another service already uses a unique value.',
  })
  @ApiNotFoundResponse({
    description: 'Service not found.',
  })
  update(
    @Param() params: ServiceIdParamDto,
    @Body() input: UpdateServiceDto,
    @Req() request: RequestWithContext,
  ) {
    return this.servicesService.update(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete service',
    description:
      'Uses physical delete for the MVP. Services with appointments are protected.',
  })
  @ApiParam({
    name: 'id',
    description: 'Service id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed service.',
    type: ServiceResponseDto,
  })
  @ApiConflictResponse({
    description: 'Service still has appointments.',
  })
  @ApiNotFoundResponse({
    description: 'Service not found.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete services.',
  })
  @Roles(UserRole.ADMIN)
  remove(@Param() params: ServiceIdParamDto, @Req() request: RequestWithContext) {
    return this.servicesService.remove(
      params.id,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): ServiceOperationContext {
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
