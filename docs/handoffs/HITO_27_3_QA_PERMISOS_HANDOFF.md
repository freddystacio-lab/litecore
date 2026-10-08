# Hito 27.3 - QA integral de permisos

## Que hizo

- Valido el modelo actual `ADMIN/STAFF` contra registry canonico, endpoint read-only, acciones sensibles, acciones operativas, auditoria y UI Equipo.
- Corrigio un bug acotado de UI: `STAFF` ya no renderiza `UsersPage` ni acciones administrativas al entrar directo a `/users`; ahora ve un bloqueo claro de rol mediante `AdminRoute`.
- Agrego cobertura manual de permisos en `docs/VetLite_QA_Test_Cases.xlsx` con casos `H27.3-001` a `H27.3-006`.
- Actualizo documentacion de cierre QA en README, roadmap, modelo de permisos, checklist de seguridad, setup log y handoff global.
- No agrego roles, no modifico Prisma, no creo migraciones, no agrego editor de permisos y no migro controladores desde `@Roles(...)`.

## Archivos modificados

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx`
- `docs/handoffs/HITO_27_3_QA_PERMISOS_HANDOFF.md`
- `frontend/src/App.tsx`
- `frontend/src/components/AdminRoute.tsx`

## Comandos ejecutados

- `npx.cmd prisma validate`
- `npx.cmd prisma migrate status`
- `npm.cmd run lint` en `backend`
- `npm.cmd run build` en `backend`
- `npm.cmd run db:check` en `backend`
- `npm.cmd run test:regression` en `backend`
- `npm.cmd run test:qa` en `backend`
- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- QA HTTP temporal con API en `3130`: login ADMIN/STAFF, `GET /users/role-permissions`, verbos mutantes y auditoria.
- QA navegador temporal con API `3130` y frontend `5180`: `/users` desktop, `390x760` y acceso directo STAFF.
- Verificacion Excel por ZIP/XML: integridad OK, tabla manual extendida a `A1:Q97`, 6 casos `H27.3-*`.
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Prisma validate: OK.
- Prisma migrate status: OK, 26 migraciones al dia.
- Backend lint/build/db:check: OK.
- `test:regression`: OK, `169/169` passed.
- `test:qa`: OK, regression `169/169` y config safety `5/5`.
- Frontend lint/build: OK.
- Warning conocido: Prisma recomienda migrar `package.json#prisma` antes de Prisma 7.
- Warning conocido: Vite mantiene chunk mayor a 500 kB.
- HTTP:
  - `ADMIN` en `GET /users/role-permissions`: `200`.
  - `STAFF` en `GET /users/role-permissions`: `403 AUTH_ROLE_DENIED`.
  - Sin token: `401`.
  - `POST/PATCH/DELETE` no cambian la matriz.
  - Respuesta y `auth.role_denied` sin `passwordHash`, JWT plano, tokens, `.env`, `storageKey` ni secretos.
- Navegador:
  - ADMIN ve tarjetas `ADMIN`/`STAFF`, matriz agrupada por modulo y estados `Incluido`/`Restringido`.
  - No hay boton de editar permisos.
  - Desktop y `390x760` sin errores de consola ni overflow global.
  - STAFF por URL directa a `/users` ve bloqueo claro de `ADMIN` y no renderiza tabla, matriz ni boton `Crear usuario`.

## Problemas o dudas

- La runtime especifica de `@oai/artifact-tool` para spreadsheets no estaba disponible como herramienta cargable; el `.xlsx` se edito de forma acotada con Python estandar sobre ZIP/XML, copiando estilos de filas existentes y verificando integridad.
- El primer intento de QA HTTP tuvo ajustes de script local, sin cambios persistentes ni datos QA remanentes.
- Quedan datos QA historicos previos en la base local, no creados por este hito; no se tocaron por estar fuera de alcance.

## Commit sugerido

`fix(auth): align role permission behavior`
