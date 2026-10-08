# Hito 27.1 - Backend registry de permisos finos

## Que hizo

- Agrego un registry canonico y tipado de permisos en `backend/src/auth/permissions/`.
- Mapeo `ADMIN` a todos los permisos canonicos y `STAFF` a permisos operativos limitados en codigo.
- Agrego helpers reutilizables: `getRolePermissions`, `roleHasPermission`, `assertRolePermission` y `rolePermissionsAreCanonical`.
- Amplio la regression suite con casos `PERM-001` a `PERM-004`.
- Documento que `@Roles(...)` y `RolesGuard` siguen siendo la autorizacion vigente.
- No modifico Prisma, migraciones, roles persistidos, frontend funcional ni `.env`.

## Archivos modificados

- `README.md`
- `backend/scripts/regression-suite.ts`
- `backend/src/auth/permissions/index.ts`
- `backend/src/auth/permissions/permission.registry.ts`
- `backend/src/auth/permissions/role-permissions.ts`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_27_1_BACKEND_REGISTRY_PERMISOS_HANDOFF.md`

## Comandos ejecutados

- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK.
- `npm.cmd run db:check`: OK, PostgreSQL local disponible en `127.0.0.1:5433`.
- `npm.cmd run test:regression`: OK, `166/166` passed.
- `npm.cmd run test:qa`: OK, regression `166/166` y config safety `5/5`.
- Frontend lint/build incluido en `test:qa`: OK, con warning Vite conocido de chunk mayor a 500 kB.
- Prisma validate/migrate status incluido en `test:qa`: schema valido y 26 migraciones al dia.
- `git diff --check`: OK; solo warnings de normalizacion LF/CRLF de Git en Windows.
- `git status --short`: muestra cambios esperados del hito y archivos nuevos en `backend/src/auth/permissions/` y este handoff.

## Problemas o dudas

- No hubo bloqueo por Docker/PostgreSQL.
- Queda fuera de alcance migrar controladores desde `@Roles(...)` a permisos por accion; eso debe ser un hito posterior con guard/decorador propio.
- `documents.templates.manage` se deja como permiso canonico aunque aun no se usa para enforcement, porque representa la administracion actual de plantillas protegida por `ADMIN`.

## Commit sugerido

`feat(auth): add canonical permission registry`
