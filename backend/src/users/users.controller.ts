import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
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
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { RolePermissionsResponseDto } from './dto/role-permissions-response.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserIdParamDto } from './dto/user-id-param.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersService } from './users.service';

type UserOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@ApiTags('users')
@ApiBearerAuth('jwt')
@ApiUnauthorizedResponse({
  description: 'JWT bearer token is required when AUTH_ENABLED=1.',
})
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('professionals')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({
    summary: 'List active professionals',
    description:
      'Returns active internal users selectable for operational assignments.',
  })
  @ApiOkResponse({
    description: 'Returns active users that can be selected as professionals.',
    isArray: true,
    type: UserResponseDto,
  })
  findProfessionals() {
    return this.usersService.findProfessionals();
  }

  @Get('role-permissions')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get read-only role permissions matrix',
    description:
      'Returns the current ADMIN/STAFF role capabilities derived from the backend permission registry. This endpoint does not accept payloads or edit permissions.',
  })
  @ApiOkResponse({
    description: 'Returns read-only role summaries and canonical permissions.',
    type: RolePermissionsResponseDto,
  })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  getRolePermissions() {
    return this.usersService.getRolePermissionsMatrix();
  }

  @Get()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'List users',
  })
  @ApiOkResponse({
    description: 'Returns internal users without passwordHash.',
    isArray: true,
    type: UserResponseDto,
  })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  findAll(@Query() query: ListUsersQueryDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get one user',
  })
  @ApiParam({
    name: 'id',
    description: 'User id.',
  })
  @ApiOkResponse({
    description: 'Returns the requested user without passwordHash.',
    type: UserResponseDto,
  })
  @ApiNotFoundResponse({ description: 'User not found.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  findOne(@Param() params: UserIdParamDto) {
    return this.usersService.findOne(params.id);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Create user',
    description:
      'Uses a mandatory temporary password for MVP creation, hashes it with Argon2id and does not return or audit it.',
  })
  @ApiCreatedResponse({
    description: 'Creates and returns an internal user without passwordHash.',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid or unexpected payload.' })
  @ApiConflictResponse({ description: 'Email already exists.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  create(@Body() input: CreateUserDto, @Req() request: RequestWithContext) {
    return this.usersService.create(input, this.toEventContext(request));
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Update user',
    description:
      'Updates basic operational fields only. Password changes continue through reset flow.',
  })
  @ApiParam({
    name: 'id',
    description: 'User id.',
  })
  @ApiOkResponse({
    description: 'Updates and returns a user without passwordHash.',
    type: UserResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid payload or empty update.' })
  @ApiNotFoundResponse({ description: 'User not found.' })
  @ApiForbiddenResponse({ description: 'ADMIN role is required.' })
  update(
    @Param() params: UserIdParamDto,
    @Body() input: UpdateUserDto,
    @Req() request: RequestWithContext,
  ) {
    return this.usersService.update(
      params.id,
      input,
      this.toEventContext(request),
    );
  }

  private toEventContext(request: RequestWithContext): UserOperationContext {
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
