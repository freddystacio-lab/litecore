# Hito 27.2 - Matriz read-only de roles y permisos en Equipo

## Que hizo

- Agrego `GET /users/role-permissions` protegido por `ADMIN`.
- La respuesta deriva permisos desde `getRolePermissions` y expone solo roles reales `ADMIN` y `STAFF`.
- Agrego metadata segura de presentacion por permiso canonico: modulo, label y descripcion breve.
- Agrego cliente API frontend y seccion read-only en `Equipo` con tarjetas `ADMIN`/`STAFF` y matriz agrupada por modulo.
- La UI indica que la matriz es informativa y que la edicion fina queda planificada.
- Amplio la regresion con cobertura de endpoint, bloqueo `STAFF`, permisos canonicos y ausencia de secretos.
- No modifico Prisma, migraciones, `.env`, `UserRole`, permisos reales de endpoints ni guards globales.

## Archivos modificados

- `README.md`
- `backend/scripts/regression-suite.ts`
- `backend/src/auth/permissions/index.ts`
- `backend/src/auth/permissions/permission.presentation.ts`
- `backend/src/users/dto/role-permissions-response.dto.ts`
- `backend/src/users/users.controller.ts`
- `backend/src/users/users.service.ts`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_27_2_EQUIPO_MATRIZ_PERMISOS_READONLY_HANDOFF.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/UsersPage.tsx`
- `frontend/src/styles.css`

## Comandos ejecutados

- `npm.cmd run lint` en `backend`
- `npm.cmd run build` en `backend`
- `npm.cmd run db:check` en `backend`
- `npm.cmd run test:regression` en `backend`
- `npm.cmd run test:qa` en `backend`
- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal de proceso para QA navegador
- API temporal: `node dist/main.js` con `AUTH_ENABLED=1` en puerto `3110`
- Frontend temporal: `npm.cmd run dev -- --host 127.0.0.1 --port 5178`
- QA navegador en `/users` desktop y `390x760`
- Cierre de procesos temporales y verificacion de puertos `3110`/`5178`
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Backend lint: OK.
- Backend build: OK.
- `db:check`: OK contra PostgreSQL local `127.0.0.1:5433`.
- `test:regression`: OK, `169/169` passed.
- `test:qa`: OK, regression `169/169` y config safety `5/5`.
- Frontend lint: OK.
- Frontend build: OK, con warning Vite conocido de chunk mayor a 500 kB.
- Prisma validate/migrate status dentro de `test:qa`: schema valido y 26 migraciones al dia.
- QA navegador ADMIN:
  - Login demo OK.
  - `/users` carga la seccion `Roles y permisos`.
  - Se ven tarjetas `ADMIN` y `STAFF`.
  - Matriz visible con estados `Incluido` y `Restringido`.
- Desktop sin overflow horizontal global y consola sin errores.
- Viewport `390x760` sin overflow horizontal global; la tabla mantiene scroll interno y consola sin errores.
- API y frontend temporales cerrados; puertos `3110` y `5178` sin estado `Listen`.
- `git diff --check`: OK; solo warnings de normalizacion LF/CRLF de Git en Windows.
- `git status --short`: muestra cambios esperados del hito y archivos nuevos de metadata/DTO/handoff.

## Problemas o dudas

- Se reejecuto seed con `DEMO_ADMIN_PASSWORD` temporal para estabilizar el login demo de QA navegador; no se modifico `.env`.
- `test:qa` mantiene warnings conocidos: Prisma recomienda migrar configuracion `package.json#prisma` antes de Prisma 7 y Vite avisa chunk mayor a 500 kB.
- Queda fuera de alcance un editor de permisos, roles dinamicos, persistencia de permisos y migrar `@Roles(...)` a permisos por accion.

## Commit sugerido

`feat(users): show read-only role permissions`
