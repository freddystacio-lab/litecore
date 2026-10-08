# Hito 30.3A - Backend base de solicitudes de titulares

## Que hizo

- Agrego `PrivacyRequest` con enums cerrados para tipos y estados de solicitudes de titulares.
- Creo el modulo backend `backend/src/privacy-requests/` con `GET /privacy-requests`, `GET /privacy-requests/:id`, `POST /privacy-requests` y `PATCH /privacy-requests/:id`.
- Restringio el MVP a `ADMIN`; `STAFF` recibe `403 AUTH_ROLE_DENIED`.
- Implemento filtros por `status`, `type`, `customerId` y `search`.
- Derivo en backend `createdById`, `resolvedAt` y `resolvedById`.
- Exigio `resolutionSummary` para `COMPLETED` y `REJECTED`.
- Bloqueo cambios de estado desde solicitudes terminales.
- Valido `customerId` existente y `dueAt >= receivedAt`.
- Registro auditoria segura `privacy_request.created`, `privacy_request.updated` y `privacy_request.status_changed` sin textos/contactos completos.
- Actualizo documentacion de privacidad, dominio, roadmap, seguridad, README, setup log y handoff global.
- No implemento exportacion real, bloqueo real, supresion, anonimizacion, portal publico, adjuntos/documentos de identidad ni emails.

## Archivos modificados

- `README.md`
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260703202923_add_privacy_requests/migration.sql`
- `backend/scripts/regression-suite.ts`
- `backend/src/app.module.ts`
- `backend/src/privacy-requests/`
- `docs/CHAT_HANDOFF.md`
- `docs/DOMAIN_MODEL.md`
- `docs/PRIVACY_DATA_CATALOG.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_30_3A_BACKEND_SOLICITUDES_TITULARES_HANDOFF.md`

## Comandos ejecutados

- `npx.cmd prisma format`
- `npx.cmd prisma validate`
- `npm.cmd run prisma:migrate -- --name add_privacy_requests`
- `npm.cmd run prisma:generate`
- `npx.cmd prisma migrate status`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Prisma format/validate/generate/migrate status: OK.
- Migracion aplicada: `20260703202923_add_privacy_requests`.
- Backend lint/build/db:check: OK.
- `test:regression`: `202/202 passed`, incluidos `PRV-001` a `PRV-011`.
- `test:qa`: OK, regression `202/202` y config safety `5/5`.
- Frontend lint/build: OK. Se mantiene warning conocido de Vite por chunk mayor a 500 kB.
- `git diff --check`: OK, solo avisos LF/CRLF de Windows.
- `git status --short`: muestra cambios esperados y archivos nuevos del modulo/migracion/handoff.

## Problemas o dudas

- Los plazos, causales, verificacion de identidad y comunicaciones formales siguen como `requiere validacion legal`.
- Prisma mostro el warning existente de deprecacion de `package.json#prisma` para Prisma 7.

## Commit sugerido

`feat(privacy): add privacy request backend`
