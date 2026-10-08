import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, SystemEventCategory, SystemEventSeverity, UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { SystemEventsService } from '../system-events/system-events.service';
import { SystemEventContext } from '../system-events/system-events.types';
import {
  CANONICAL_PERMISSIONS,
  getPermissionPresentation,
  getRolePermissions,
} from '../auth/permissions';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { RolePermissionsResponseDto } from './dto/role-permissions-response.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

type UserResponse = Prisma.UserGetPayload<{
  select: typeof userSelect;
}>;

type UserOperationContext = SystemEventContext & {
  actorUserId?: string;
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly systemEvents: SystemEventsService,
  ) {}

  findAll(query: ListUsersQueryDto = {}): Promise<UserResponse[]> {
    return this.prisma.user.findMany({
      where: this.buildListWhere(query),
      select: userSelect,
      orderBy: [
        {
          active: 'desc',
        },
        {
          name: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });
  }

  findProfessionals(): Promise<UserResponse[]> {
    return this.prisma.user.findMany({
      where: {
        active: true,
        role: {
          in: [UserRole.ADMIN, UserRole.STAFF],
        },
      },
      select: userSelect,
      orderBy: [
        {
          name: 'asc',
        },
        {
          createdAt: 'desc',
        },
      ],
    });
  }

  getRolePermissionsMatrix(): RolePermissionsResponseDto {
    return {
      roles: [
        {
          role: UserRole.ADMIN,
          label: 'Administrador',
          description:
            'Administra el sistema, usuarios, configuracion y acciones sensibles.',
        },
        {
          role: UserRole.STAFF,
          label: 'Equipo',
          description:
            'Opera el dia a dia con restricciones por rol, autoria o asignacion.',
        },
      ],
      permissions: CANONICAL_PERMISSIONS.map(getPermissionPresentation),
      rolePermissions: [UserRole.ADMIN, UserRole.STAFF].map((role) => ({
        role,
        permissions: [...getRolePermissions(role)],
      })),
      note:
        'Matriz informativa derivada del registry backend. No permite editar permisos.',
    };
  }

  async findOne(id: string): Promise<UserResponse> {
    const user = await this.prisma.user.findUnique({
      where: {
        id,
      },
      select: userSelect,
    });

    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found.',
      });
    }

    return user;
  }

  async create(
    input: CreateUserDto,
    context?: UserOperationContext,
  ): Promise<UserResponse> {
    await this.ensureEmailAvailable(input.email);

    const passwordHash = await argon2.hash(input.temporaryPassword, {
      type: argon2.argon2id,
    });

    const user = await this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        role: input.role,
        active: input.active ?? true,
        passwordHash,
      },
      select: userSelect,
    });

    await this.recordUserMutation('user.created', 'User created.', user, context, {
      role: user.role,
      active: user.active,
      passwordStrategy: 'temporary_password_hashed',
    });

    return user;
  }

  async update(
    id: string,
    input: UpdateUserDto,
    context?: UserOperationContext,
  ): Promise<UserResponse> {
    const data = this.buildUpdateData(input);
    const changedFields = Object.keys(data);

    if (changedFields.length === 0) {
      throw new BadRequestException({
        code: 'USER_UPDATE_EMPTY',
        message: 'Provide at least one user field to update.',
      });
    }

    const { currentUser, user } = await this.prisma.$transaction(async (transaction) => {
      const currentUser = await transaction.user.findUnique({
        where: {
          id,
        },
        select: userSelect,
      });

      if (!currentUser) {
        throw new NotFoundException({
          code: 'USER_NOT_FOUND',
          message: 'User not found.',
        });
      }

      await this.ensureAdministrativeUpdateIsSafe(
        currentUser,
        input,
        changedFields,
        context,
        transaction,
      );

      const user = await transaction.user.update({
        where: {
          id,
        },
        data,
        select: userSelect,
      });

      return { currentUser, user };
    }, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });

    const activationAction = this.getActivationAction(currentUser.active, user.active);
    await this.recordUserMutation(
      activationAction ?? 'user.updated',
      activationAction
        ? user.active
          ? 'User activated.'
          : 'User deactivated.'
        : 'User updated.',
      user,
      context,
      {
        changedFields,
        role: user.role,
        active: user.active,
      },
    );

    return user;
  }

  private buildListWhere(query: ListUsersQueryDto): Prisma.UserWhereInput | undefined {
    const where: Prisma.UserWhereInput = {};

    if (query.search) {
      where.OR = [
        {
          name: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
        {
          email: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
      ];
    }

    if (query.role) {
      where.role = query.role;
    }

    if (query.active !== undefined) {
      where.active = query.active;
    }

    return Object.keys(where).length > 0 ? where : undefined;
  }

  private async ensureEmailAvailable(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
      },
    });

    if (user) {
      throw new ConflictException({
        code: 'USER_EMAIL_ALREADY_EXISTS',
        message: 'Another user already uses this email.',
      });
    }
  }

  private buildUpdateData(input: UpdateUserDto): Prisma.UserUpdateInput {
    const data: Prisma.UserUpdateInput = {};

    if (input.name !== undefined) {
      data.name = input.name;
    }

    if (input.role !== undefined) {
      data.role = input.role;
    }

    if (input.active !== undefined) {
      data.active = input.active;
    }

    return data;
  }

  private async ensureAdministrativeUpdateIsSafe(
    currentUser: UserResponse,
    input: UpdateUserDto,
    changedFields: string[],
    context: UserOperationContext | undefined,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    const actorUserId = context?.actorUserId;
    const isSelfUpdate = Boolean(actorUserId) && actorUserId === currentUser.id;
    const deactivatesActiveAdmin =
      currentUser.role === UserRole.ADMIN &&
      currentUser.active &&
      input.active === false;
    const downgradesActiveAdmin =
      currentUser.role === UserRole.ADMIN &&
      currentUser.active &&
      input.role === UserRole.STAFF;

    if (deactivatesActiveAdmin || downgradesActiveAdmin) {
      const activeAdminCount = await transaction.user.count({
        where: {
          active: true,
          role: UserRole.ADMIN,
        },
      });

      if (activeAdminCount <= 1) {
        await this.blockAdministrativeUpdate(
          'USER_LAST_ACTIVE_ADMIN_REQUIRED',
          'At least one active ADMIN user is required.',
          currentUser,
          changedFields,
          context,
        );
      }
    }

    if (isSelfUpdate && input.active === false && currentUser.active) {
      await this.blockAdministrativeUpdate(
        'USER_SELF_DEACTIVATION_BLOCKED',
        'An admin cannot deactivate their own user from user administration.',
        currentUser,
        changedFields,
        context,
      );
    }

    if (
      isSelfUpdate &&
      input.role !== undefined &&
      input.role !== currentUser.role
    ) {
      await this.blockAdministrativeUpdate(
        'USER_SELF_ROLE_CHANGE_BLOCKED',
        'An admin cannot change their own role from user administration.',
        currentUser,
        changedFields,
        context,
      );
    }
  }

  private async blockAdministrativeUpdate(
    code:
      | 'USER_LAST_ACTIVE_ADMIN_REQUIRED'
      | 'USER_SELF_DEACTIVATION_BLOCKED'
      | 'USER_SELF_ROLE_CHANGE_BLOCKED',
    message: string,
    user: UserResponse,
    changedFields: string[],
    context: UserOperationContext | undefined,
  ): Promise<never> {
    await this.systemEvents.record({
      category: SystemEventCategory.SECURITY,
      severity: SystemEventSeverity.WARNING,
      action: 'user.admin_rule_blocked',
      message,
      actorUserId: context?.actorUserId,
      entityType: 'User',
      entityId: user.id,
      layer: 'service',
      module: 'users',
      context,
      metadata: {
        code,
        changedFields,
        targetRole: user.role,
        targetActive: user.active,
      },
    });

    throw new ConflictException({
      code,
      message,
    });
  }

  private getActivationAction(
    wasActive: boolean,
    isActive: boolean,
  ): 'user.activated' | 'user.deactivated' | undefined {
    if (!wasActive && isActive) {
      return 'user.activated';
    }

    if (wasActive && !isActive) {
      return 'user.deactivated';
    }

    return undefined;
  }

  private async recordUserMutation(
    action: 'user.created' | 'user.updated' | 'user.deactivated' | 'user.activated',
    message: string,
    user: UserResponse,
    context: UserOperationContext | undefined,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    await this.systemEvents.recordAudit({
      action,
      message,
      actorUserId: context?.actorUserId,
      entityType: 'User',
      entityId: user.id,
      layer: 'service',
      module: 'users',
      context,
      metadata,
    });
  }
}
