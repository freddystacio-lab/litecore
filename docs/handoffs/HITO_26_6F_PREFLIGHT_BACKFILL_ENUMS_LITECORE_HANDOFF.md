# Hito 26.6F - Preflight de backfill de enums LiteCore

## Que hizo
- Creo el preflight tecnico de backfill sin modificar datos existentes.
- Agrego el documento `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md` con conteos locales, riesgos, consultas SQL, estrategia futura y criterios pre/post backfill.
- Agrego el script read-only `backend/scripts/litecore-enum-backfill-preflight.ts`.
- Agrego el comando reusable `npm.cmd run preflight:litecore-enum-backfill`.
- Resultado local del preflight: `CustomFieldDefinition` 1 legacy, `CustomFieldValue` 1 legacy, `Attachment` 0 legacy, `GeneratedDocument` 0 legacy y `ActivityLog` 152 legacy.
- No hizo backfill, no creo migraciones, no modifico Prisma schema, no reescribio snapshots, no toco `ActivityLog.action` ni `SystemEvent`.

## Archivos modificados
- `README.md`
- `backend/package.json`
- `backend/scripts/litecore-enum-backfill-preflight.ts`
- `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_6F_PREFLIGHT_BACKFILL_ENUMS_LITECORE_HANDOFF.md`

## Comandos ejecutados
- `Get-Location; Test-Path docs/LITECORE_ENUM_MIGRATION_AUDIT.md; Test-Path backend/prisma/schema.prisma; Test-Path backend/package.json`
- `Get-Content` de la lectura minima requerida del prompt.
- `docker compose up -d`
- `npm.cmd run preflight:litecore-enum-backfill`
- `npm.cmd run db:check`
- `npx.cmd prisma validate`
- `npm.cmd run lint` en `backend/`
- `npm.cmd run build` en `backend/`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- Workspace confirmado en `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`.
- Docker/PostgreSQL disponible; `vetlite-postgres` healthy.
- `db:check`: OK.
- `prisma validate`: OK, con warning conocido de `package.json#prisma` deprecado.
- Backend lint/build: OK.
- Frontend lint/build: OK, con warning Vite conocido de chunk mayor a 500 kB.
- `git diff --check`: OK, solo avisos CRLF.
- No se corrio `test:regression` porque este hito es documental/read-only y esa suite crea datos temporales; el prompt lo dejaba como evaluacion, no obligacion.

## Problemas o dudas
- `ActivityLog` mantiene 152 filas legacy en `entityType`; migrarlas es una decision opcional de consulta, pero `action` debe quedar historica.
- El backfill futuro de custom fields debe volver a correr el preflight justo antes de mutar. Hoy no hay colisiones bloqueantes para la fila legacy local `PET`.

## Commit sugerido
`docs: add LiteCore enum backfill preflight`
