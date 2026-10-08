import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CircleSlash, Loader2, Pencil, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  createUser,
  getRolePermissions,
  listUsers,
  updateUser,
  type InternalUser,
  type PermissionPresentation,
  type RolePermissionsMatrix,
  type UserInput,
  type UserRole,
  type UserUpdateInput,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import {
  ResourceDialog,
  useDialogPresence,
} from '../components/ResourceDialog';
import { useUnsavedChanges } from '../components/UnsavedChangesProvider';
import {
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingState,
  formatDateTime,
  useRedirectOnUnauthorized,
} from './resource-utils';

const userRoleLabels: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  STAFF: 'Equipo',
};

const userSchema = z
  .object({
    active: z.boolean(),
    email: z.string().trim().email('Ingresa un email valido.'),
    name: z
      .string()
      .trim()
      .min(1, 'Ingresa el nombre.')
      .max(120, 'Maximo 120 caracteres.'),
    role: z.enum(['ADMIN', 'STAFF']),
    temporaryPassword: z.string(),
  })
  .superRefine((values, context) => {
    if (
      values.temporaryPassword !== '' &&
      (values.temporaryPassword.length < 12 ||
        values.temporaryPassword.length > 128)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La clave temporal debe tener entre 12 y 128 caracteres.',
        path: ['temporaryPassword'],
      });
    }
  });

type UserFormValues = z.infer<typeof userSchema>;

type UserDialogState =
  | {
      mode: 'create';
    }
  | {
      mode: 'edit';
      user: InternalUser;
    };

export function UsersPage() {
  const auth = useAuth();
  const token = auth.session?.accessToken;
  const queryClient = useQueryClient();
  const dialog = useDialogPresence<UserDialogState>();
  const dialogState = dialog.value;
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>(
    'ALL',
  );

  const userFilter = useMemo(
    () => ({
      active:
        activeFilter === 'ALL' ? undefined : activeFilter === 'ACTIVE',
      role: roleFilter === 'ALL' ? undefined : roleFilter,
      search: search.trim() || undefined,
    }),
    [activeFilter, roleFilter, search],
  );

  const usersQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listUsers(token!, userFilter),
    queryKey: ['users', userFilter],
  });

  const rolePermissionsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => getRolePermissions(token!),
    queryKey: ['users', 'role-permissions'],
  });

  const saveMutation = useMutation({
    mutationFn: (input: UserInput | UserUpdateInput) => {
      if (dialogState?.mode === 'edit') {
        return updateUser(token!, dialogState.user.id, input as UserUpdateInput);
      }

      return createUser(token!, input as UserInput);
    },
    onSuccess: async () => {
      dialog.close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['users', 'professionals'] }),
      ]);
    },
  });

  useRedirectOnUnauthorized(usersQuery.error);
  useRedirectOnUnauthorized(rolePermissionsQuery.error);
  useRedirectOnUnauthorized(saveMutation.error);

  const users = usersQuery.data ?? [];

  return (
    <div className="resource-page users-page">
      <section className="page-heading">
        <div>
          <p>Administracion</p>
          <h1>Equipo</h1>
        </div>
        <button
          className="button button--primary"
          type="button"
          onClick={() => {
            saveMutation.reset();
            dialog.open({ mode: 'create' });
          }}
        >
          <Plus size={17} aria-hidden="true" />
          Crear usuario
        </button>
      </section>

      <section className="resource-panel">
        <div className="resource-toolbar">
          <div className="toolbar-summary">
            <strong>{users.length}</strong>
            <span>usuarios visibles</span>
          </div>

          <label className="toolbar-search">
            Buscar
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nombre o email"
            />
          </label>

          <label className="toolbar-select">
            Rol
            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as UserRole | 'ALL')
              }
            >
              <option value="ALL">Todos</option>
              <option value="ADMIN">ADMIN</option>
              <option value="STAFF">STAFF</option>
            </select>
          </label>

          <label className="toolbar-select">
            Estado
            <select
              value={activeFilter}
              onChange={(event) =>
                setActiveFilter(
                  event.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE',
                )
              }
            >
              <option value="ALL">Todos</option>
              <option value="ACTIVE">Activos</option>
              <option value="INACTIVE">Inactivos</option>
            </select>
          </label>

          <button
            className="button button--secondary resource-toolbar__refresh"
            type="button"
            onClick={() => void usersQuery.refetch()}
          >
            {usersQuery.isFetching ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <RefreshCw size={17} aria-hidden="true" />
            )}
            Refrescar
          </button>
        </div>

        {usersQuery.isLoading ? (
          <LoadingState label="Cargando usuarios" />
        ) : usersQuery.isError ? (
          <ErrorState
            error={usersQuery.error}
            fallback="No se pudieron cargar los usuarios."
            onRetry={() => void usersQuery.refetch()}
          />
        ) : users.length === 0 ? (
          <EmptyState title="No hay usuarios para estos filtros">
            Ajusta la busqueda o crea un nuevo usuario interno.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Ultimo acceso</th>
                  <th>Actualizado</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name}</strong>
                      <small>Creado {formatDateTime(user.createdAt)}</small>
                    </td>
                    <td>{user.email}</td>
                    <td>{userRoleLabels[user.role]}</td>
                    <td>
                      <span
                        className={`status-chip ${
                          user.active
                            ? 'status-chip--active'
                            : 'status-chip--inactive'
                        }`}
                      >
                        {user.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      {user.lastLoginAt
                        ? formatDateTime(user.lastLoginAt)
                        : 'No informado'}
                    </td>
                    <td>{formatDateTime(user.updatedAt)}</td>
                    <td>
                      <div className="row-actions">
                        <button
                          className="icon-button"
                          type="button"
                          title="Editar usuario"
                          aria-label="Editar usuario"
                          onClick={() => {
                            saveMutation.reset();
                            dialog.open({ mode: 'edit', user });
                          }}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="resource-panel role-permissions-panel">
        <div className="resource-section-heading">
          <div>
            <p>Roles y permisos</p>
            <h2>Capacidades actuales</h2>
          </div>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => void rolePermissionsQuery.refetch()}
          >
            {rolePermissionsQuery.isFetching ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <RefreshCw size={17} aria-hidden="true" />
            )}
            Refrescar
          </button>
        </div>

        {rolePermissionsQuery.isLoading ? (
          <LoadingState label="Cargando roles y permisos" />
        ) : rolePermissionsQuery.isError ? (
          <ErrorState
            error={rolePermissionsQuery.error}
            fallback="No se pudo cargar la matriz de permisos."
            onRetry={() => void rolePermissionsQuery.refetch()}
          />
        ) : rolePermissionsQuery.data ? (
          <RolePermissionsReadOnlyMatrix matrix={rolePermissionsQuery.data} />
        ) : null}
      </section>

      {dialogState ? (
        <ResourceDialog
          title={
            dialogState.mode === 'edit' ? 'Editar usuario' : 'Crear usuario'
          }
          subtitle="Datos basicos de acceso interno y estado operacional."
          isClosing={dialog.isClosing}
          onClose={dialog.close}
        >
          <UserForm
            currentUserId={auth.session?.user.id}
            error={saveMutation.error}
            initialUser={
              dialogState.mode === 'edit' ? dialogState.user : undefined
            }
            isSaving={saveMutation.isPending}
            mode={dialogState.mode}
            onCancel={dialog.close}
            onSubmit={(input) => saveMutation.mutate(input)}
          />
        </ResourceDialog>
      ) : null}
    </div>
  );
}

function RolePermissionsReadOnlyMatrix({
  matrix,
}: {
  matrix: RolePermissionsMatrix;
}) {
  const rolePermissionSets = useMemo(() => {
    return new Map(
      matrix.rolePermissions.map((item) => [
        item.role,
        new Set(item.permissions),
      ]),
    );
  }, [matrix.rolePermissions]);

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, PermissionPresentation[]>();

    for (const permission of matrix.permissions) {
      const group = groups.get(permission.module) ?? [];
      group.push(permission);
      groups.set(permission.module, group);
    }

    return Array.from(groups.entries()).map(([module, permissions]) => ({
      module,
      permissions,
    }));
  }, [matrix.permissions]);

  return (
    <div className="role-permissions">
      <div className="role-summary-grid">
        {matrix.roles.map((role) => (
          <article className="role-summary-card" key={role.role}>
            <div>
              <span className="status-chip status-chip--active">
                {role.role}
              </span>
              <h3>{role.label}</h3>
            </div>
            <p>{role.description}</p>
            <strong>
              {rolePermissionSets.get(role.role)?.size ?? 0} permisos activos
            </strong>
          </article>
        ))}
      </div>

      <p className="form-note role-permissions__note">
        {matrix.note} La edicion fina de permisos queda planificada para un
        hito posterior.
      </p>

      <div className="table-wrap role-permissions__table">
        <table className="data-table permissions-table">
          <thead>
            <tr>
              <th>Permiso</th>
              {matrix.roles.map((role) => (
                <th key={role.role}>{role.role}</th>
              ))}
            </tr>
          </thead>
          {groupedPermissions.map((group) => (
            <tbody key={group.module}>
              <tr className="permissions-table__group">
                <td colSpan={matrix.roles.length + 1}>{group.module}</td>
              </tr>
              {group.permissions.map((permission) => (
                <tr key={permission.key}>
                  <td>
                    <strong>{permission.label}</strong>
                    <small>{permission.key}</small>
                    {permission.description ? (
                      <small>{permission.description}</small>
                    ) : null}
                  </td>
                  {matrix.roles.map((role) => {
                    const hasPermission =
                      rolePermissionSets.get(role.role)?.has(permission.key) ??
                      false;

                    return (
                      <td key={`${role.role}-${permission.key}`}>
                        <span
                          className={`permission-state ${
                            hasPermission
                              ? 'permission-state--allowed'
                              : 'permission-state--blocked'
                          }`}
                        >
                          {hasPermission ? (
                            <CheckCircle2 size={16} aria-hidden="true" />
                          ) : (
                            <CircleSlash size={16} aria-hidden="true" />
                          )}
                          {hasPermission ? 'Incluido' : 'Restringido'}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}

function UserForm({
  currentUserId,
  error,
  initialUser,
  isSaving,
  mode,
  onCancel,
  onSubmit,
}: {
  currentUserId?: string;
  error: unknown;
  initialUser?: InternalUser;
  isSaving: boolean;
  mode: 'create' | 'edit';
  onCancel: () => void;
  onSubmit: (input: UserInput | UserUpdateInput) => void;
}) {
  const form = useForm<UserFormValues>({
    defaultValues: getUserFormDefaults(initialUser),
    resolver: zodResolver(userSchema),
  });
  const { formState, handleSubmit, register, reset } = form;
  const { confirmDiscard } = useUnsavedChanges(formState.isDirty);
  const isEditingSelf = mode === 'edit' && initialUser?.id === currentUserId;

  useEffect(() => {
    reset(getUserFormDefaults(initialUser));
  }, [initialUser, reset]);

  function submit(values: UserFormValues) {
    if (mode === 'edit') {
      onSubmit({
        active: isEditingSelf ? initialUser?.active : values.active,
        name: values.name.trim(),
        role: isEditingSelf ? initialUser?.role : values.role,
      });
      return;
    }

    onSubmit({
      active: values.active,
      email: values.email.trim().toLowerCase(),
      name: values.name.trim(),
      role: values.role,
      temporaryPassword: values.temporaryPassword,
    });
  }

  return (
    <form className="resource-form" onSubmit={handleSubmit(submit)}>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="user-name">Nombre</label>
          <input id="user-name" {...register('name')} />
          {formState.errors.name ? (
            <p className="field-error">{formState.errors.name.message}</p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="user-email">Email</label>
          <input
            id="user-email"
            disabled={mode === 'edit'}
            type="email"
            {...register('email')}
          />
          {formState.errors.email ? (
            <p className="field-error">{formState.errors.email.message}</p>
          ) : null}
        </div>
      </div>

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="user-role">Rol</label>
          <select id="user-role" disabled={isEditingSelf} {...register('role')}>
            <option value="STAFF">STAFF</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          {isEditingSelf ? (
            <p className="field-hint">
              Tu propio rol no se cambia desde esta pantalla.
            </p>
          ) : null}
        </div>

        <label className="toggle-field toggle-field--inline">
          <input
            type="checkbox"
            disabled={isEditingSelf}
            {...register('active')}
          />
          <span aria-hidden="true" />
          <strong>Usuario activo</strong>
        </label>
      </div>

      {isEditingSelf ? (
        <p className="form-note">
          Puedes actualizar tu nombre. Para cambiar tu rol o desactivar tu
          cuenta debe intervenir otro ADMIN.
        </p>
      ) : null}

      {mode === 'create' ? (
        <div className="field">
          <label htmlFor="user-temporary-password">Clave temporal</label>
          <input
            id="user-temporary-password"
            autoComplete="new-password"
            type="password"
            {...register('temporaryPassword')}
          />
          {formState.errors.temporaryPassword ? (
            <p className="field-error">
              {formState.errors.temporaryPassword.message}
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <FormAlert error={error} fallback="No se pudo guardar el usuario." />
      ) : null}

      <div className="form-actions">
        <button
          className="button button--secondary"
          type="button"
          onClick={() => {
            if (confirmDiscard()) {
              onCancel();
            }
          }}
        >
          Cancelar
        </button>
        <button className="button button--primary" type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : null}
          Guardar
        </button>
      </div>
    </form>
  );
}

function getUserFormDefaults(user?: InternalUser): UserFormValues {
  return {
    active: user?.active ?? true,
    email: user?.email ?? '',
    name: user?.name ?? '',
    role: user?.role ?? 'STAFF',
    temporaryPassword: '',
  };
}
