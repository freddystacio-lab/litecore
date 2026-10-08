import { UserRole } from '@prisma/client';
import {
  CANONICAL_PERMISSIONS,
  PERMISSIONS,
  Permission,
} from './permission.registry';

const adminPermissions = CANONICAL_PERMISSIONS;

const staffPermissions = [
  PERMISSIONS.customersRead,
  PERMISSIONS.customersWrite,
  PERMISSIONS.subjectsRead,
  PERMISSIONS.subjectsWrite,
  PERMISSIONS.subjectRecordsRead,
  PERMISSIONS.subjectRecordsWrite,
  PERMISSIONS.bookingsRead,
  PERMISSIONS.bookingsWrite,
  PERMISSIONS.servicesRead,
  PERMISSIONS.servicesWrite,
  PERMISSIONS.workSessionsRead,
  PERMISSIONS.workSessionsManage,
  PERMISSIONS.productsRead,
  PERMISSIONS.inventoryRead,
  PERMISSIONS.quotesRead,
  PERMISSIONS.quotesManage,
  PERMISSIONS.salesRead,
  PERMISSIONS.salesCreate,
  PERMISSIONS.salesConfirm,
  PERMISSIONS.salesCancel,
  PERMISSIONS.paymentsRead,
  PERMISSIONS.paymentsCreate,
  PERMISSIONS.cashRead,
  PERMISSIONS.documentsGenerate,
  PERMISSIONS.documentsRead,
  PERMISSIONS.attachmentsManage,
] as const satisfies readonly Permission[];

export const ROLE_PERMISSIONS = Object.freeze({
  [UserRole.ADMIN]: adminPermissions,
  [UserRole.STAFF]: staffPermissions,
}) satisfies Readonly<Record<UserRole, readonly Permission[]>>;

export class RolePermissionError extends Error {
  readonly code = 'AUTH_PERMISSION_DENIED';

  constructor(role: UserRole, permission: Permission) {
    super(`Role ${role} does not include permission ${permission}.`);
    this.name = 'RolePermissionError';
  }
}

export function getRolePermissions(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function roleHasPermission(
  role: UserRole,
  permission: Permission,
): boolean {
  return getRolePermissions(role).includes(permission);
}

export function assertRolePermission(
  role: UserRole,
  permission: Permission,
): void {
  if (!roleHasPermission(role, permission)) {
    throw new RolePermissionError(role, permission);
  }
}

export function rolePermissionsAreCanonical(role: UserRole): boolean {
  const canonical = new Set<Permission>(CANONICAL_PERMISSIONS);
  return getRolePermissions(role).every((permission) =>
    canonical.has(permission),
  );
}
