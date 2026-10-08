import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CANONICAL_PERMISSIONS, Permission } from '../../auth/permissions';

export class RoleSummaryDto {
  @ApiProperty({
    enum: UserRole,
    example: UserRole.ADMIN,
  })
  role!: UserRole;

  @ApiProperty({
    example: 'Administrador',
  })
  label!: string;

  @ApiProperty({
    example: 'Administra el sistema, usuarios y acciones sensibles.',
  })
  description!: string;
}

export class PermissionPresentationDto {
  @ApiProperty({
    enum: CANONICAL_PERMISSIONS,
    example: 'users.manage',
  })
  key!: Permission;

  @ApiProperty({
    example: 'Equipo',
  })
  module!: string;

  @ApiProperty({
    example: 'Administrar usuarios',
  })
  label!: string;

  @ApiPropertyOptional({
    example: 'Crea y actualiza usuarios, roles y estado operativo.',
  })
  description?: string;
}

export class RolePermissionsDto {
  @ApiProperty({
    enum: UserRole,
    example: UserRole.ADMIN,
  })
  role!: UserRole;

  @ApiProperty({
    enum: CANONICAL_PERMISSIONS,
    example: ['users.manage', 'settings.manage'],
    isArray: true,
  })
  permissions!: Permission[];
}

export class RolePermissionsResponseDto {
  @ApiProperty({
    type: RoleSummaryDto,
    isArray: true,
  })
  roles!: RoleSummaryDto[];

  @ApiProperty({
    type: PermissionPresentationDto,
    isArray: true,
  })
  permissions!: PermissionPresentationDto[];

  @ApiProperty({
    type: RolePermissionsDto,
    isArray: true,
  })
  rolePermissions!: RolePermissionsDto[];

  @ApiProperty({
    example:
      'Matriz informativa derivada del registry backend. No permite editar permisos.',
  })
  note!: string;
}
