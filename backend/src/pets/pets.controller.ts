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
import { CreatePetDto } from './dto/create-pet.dto';
import { ListPetsQueryDto } from './dto/list-pets-query.dto';
import { PetIdParamDto } from './dto/pet-id-param.dto';
import { PetResponseDto } from './dto/pet-response.dto';
import { UpdatePetDto } from './dto/update-pet.dto';
import { PetsService } from './pets.service';

type PetOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('pets')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('pets')
export class PetsController {
  constructor(private readonly petsService: PetsService) {}

  @Get()
  @ApiOperation({
    summary: 'List pets',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Busca mascotas por nombre.',
    example: 'luna',
  })
  @ApiOkResponse({
    description: 'Returns every pet ordered by name.',
    type: PetResponseDto,
    isArray: true,
  })
  findAll(@Query() query: ListPetsQueryDto) {
    return this.petsService.findAll(query.search);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one pet',
  })
  @ApiParam({
    name: 'id',
    description: 'Pet id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested pet.',
    type: PetResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Pet not found.',
  })
  findOne(@Param() params: PetIdParamDto) {
    return this.petsService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create pet',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a pet.',
    type: PetResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid pet payload.',
  })
  @ApiNotFoundResponse({
    description: 'Tutor not found.',
  })
  create(@Body() input: CreatePetDto, @Req() request: RequestWithContext) {
    return this.petsService.create(input, this.toEventContext(request));
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update pet',
  })
  @ApiParam({
    name: 'id',
    description: 'Pet id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a pet.',
    type: PetResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid pet payload.',
  })
  @ApiNotFoundResponse({
    description: 'Pet or tutor not found.',
  })
  update(
    @Param() params: PetIdParamDto,
    @Body() input: UpdatePetDto,
    @Req() request: RequestWithContext,
  ) {
    return this.petsService.update(
      params.id,
      input,
      this.toEventContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete pet',
    description:
      'Uses physical delete for the MVP. Pets with appointments, clinical records, or reminders are protected.',
  })
  @ApiParam({
    name: 'id',
    description: 'Pet id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed pet.',
    type: PetResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Pet not found.',
  })
  @ApiConflictResponse({
    description: 'Pet still has related records.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete pets.',
  })
  @Roles(UserRole.ADMIN)
  remove(@Param() params: PetIdParamDto, @Req() request: RequestWithContext) {
    return this.petsService.remove(params.id, this.toEventContext(request));
  }

  private toEventContext(request: RequestWithContext): PetOperationContext {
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
