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
import { CreateReminderDto } from './dto/create-reminder.dto';
import { ReminderIdParamDto } from './dto/reminder-id-param.dto';
import { ReminderResponseDto } from './dto/reminder-response.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';
import { RemindersService } from './reminders.service';

type ReminderOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('reminders')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('reminders')
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Get()
  @ApiOperation({
    summary: 'List reminders',
  })
  @ApiOkResponse({
    description: 'Returns every reminder ordered by due date.',
    type: ReminderResponseDto,
    isArray: true,
  })
  findAll() {
    return this.remindersService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get one reminder',
  })
  @ApiParam({
    name: 'id',
    description: 'Reminder id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested reminder.',
    type: ReminderResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Reminder not found.',
  })
  findOne(@Param() params: ReminderIdParamDto) {
    return this.remindersService.findOne(params.id);
  }

  @Post()
  @ApiOperation({
    summary: 'Create reminder',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns a reminder.',
    type: ReminderResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid reminder payload or relation mismatch.',
  })
  @ApiNotFoundResponse({
    description: 'Pet or appointment not found.',
  })
  create(@Body() input: CreateReminderDto, @Req() request: RequestWithContext) {
    return this.remindersService.create(input, this.toOperationContext(request));
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update reminder',
  })
  @ApiParam({
    name: 'id',
    description: 'Reminder id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a reminder.',
    type: ReminderResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid reminder payload or relation mismatch.',
  })
  @ApiNotFoundResponse({
    description: 'Reminder, pet, or appointment not found.',
  })
  update(
    @Param() params: ReminderIdParamDto,
    @Body() input: UpdateReminderDto,
    @Req() request: RequestWithContext,
  ) {
    return this.remindersService.update(
      params.id,
      input,
      this.toOperationContext(request),
    );
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete reminder',
    description: 'Uses physical delete for the MVP.',
  })
  @ApiParam({
    name: 'id',
    description: 'Reminder id.',
  })
  @ApiOkResponse({
    description: 'Deletes and returns the removed reminder.',
    type: ReminderResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Reminder not found.',
  })
  @ApiForbiddenResponse({
    description: 'ADMIN role is required to delete reminders.',
  })
  @Roles(UserRole.ADMIN)
  remove(
    @Param() params: ReminderIdParamDto,
    @Req() request: RequestWithContext,
  ) {
    return this.remindersService.remove(
      params.id,
      this.toOperationContext(request),
    );
  }

  private toOperationContext(
    request: RequestWithContext,
  ): ReminderOperationContext {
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
