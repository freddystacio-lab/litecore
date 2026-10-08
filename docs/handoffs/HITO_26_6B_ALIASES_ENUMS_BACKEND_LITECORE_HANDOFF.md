# Hito 26.6B - Aliases de enums backend LiteCore

## Que hizo
- Agrego aliases LiteCore `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD` a `CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y `DocumentEntityType`, manteniendo valores legacy.
- Creo y aplico migracion Prisma aditiva `20260630212318_add_litecore_enum_aliases`; el SQL solo usa `ALTER TYPE ... ADD VALUE`.
- Actualizo backend para aceptar aliases en custom fields, attachments, activity logs y documents, resolviendo contra `Tutor`, `Pet`, `Appointment` y `ClinicalRecord`.
- Agrego lectura compatible legacy/LiteCore para attachments, activity logs y documents donde aplica.
- Amplio regression con casos `SUBJECT` para custom fields, attachment generico, activity log y documento con `SUBJECT_RECORD`.
- Actualizo README y docs de estado LiteCore/seguridad.
- No cambio frontend funcional, labels visibles, rutas principales, tablas fisicas, snapshots historicos ni acciones historicas; no hizo backfill.

## Archivos modificados
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260630212318_add_litecore_enum_aliases/migration.sql`
- `backend/src/custom-fields/custom-fields.service.ts`
- `backend/src/attachments/attachments.service.ts`
- `backend/src/activity-logs/activity-logs.service.ts`
- `backend/src/documents/documents.service.ts`
- `backend/scripts/regression-suite.ts`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_6B_ALIASES_ENUMS_BACKEND_LITECORE_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `Test-Path backend/prisma/schema.prisma`
- `Test-Path backend/src/custom-fields`
- `Test-Path backend/src/attachments`
- `Test-Path backend/src/activity-logs`
- `Test-Path backend/src/documents`
- `git status --short`
- `npx.cmd prisma format`
- `npx.cmd prisma validate`
- `npm.cmd run prisma:migrate -- --name add_litecore_enum_aliases`
- `docker compose up -d`
- `npm.cmd run prisma:generate`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- Workspace confirmado: `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`.
- `npx.cmd prisma format`: OK.
- `npx.cmd prisma validate`: OK.
- Primer `npm.cmd run prisma:migrate -- --name add_litecore_enum_aliases`: fallo con `Schema engine error` antes de levantar PostgreSQL.
- `docker compose up -d`: OK; PostgreSQL quedo healthy.
- Segundo `npm.cmd run prisma:migrate -- --name add_litecore_enum_aliases`: OK, migracion creada y aplicada.
- `npm.cmd run prisma:generate`: OK.
- Backend `npm.cmd run lint`: OK.
- Backend `npm.cmd run build`: OK.
- Backend `npm.cmd run db:check`: OK.
- `npm.cmd run test:regression`: OK, `138/138`.
- `npm.cmd run test:qa`: OK, regression `138/138` y config safety `5/5`.
- Frontend `npm.cmd run lint`: OK.
- Frontend `npm.cmd run build`: OK, con warning Vite conocido por chunk mayor a 500 kB.
- `git diff --check`: OK, solo warnings CRLF.
- `git status --short`: cambios esperados en codigo/docs/migracion/handoff; el prompt del hito sigue no versionado.

## Problemas o dudas
- El endpoint opcional `/attachments/subjects/:id/main-photo` no se agrego; queda para un bloque posterior de frontend/attachments. El endpoint generico `/attachments/entity/SUBJECT/:id` quedo cubierto.
- El prompt `docs/prompts/HITO_26_6B_ALIASES_ENUMS_BACKEND_LITECORE.md` aparece como no versionado en `git status`; no se modifico.

## Commit sugerido
`feat: add LiteCore enum aliases`
