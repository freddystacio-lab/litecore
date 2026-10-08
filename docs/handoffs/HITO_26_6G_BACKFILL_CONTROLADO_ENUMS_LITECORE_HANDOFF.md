# Hito 26.6G - Backfill controlado de enums LiteCore

## Que hizo
- Agregue `backend/scripts/litecore-enum-backfill.ts` con dry-run por defecto y `--apply` obligatorio para mutar.
- El script valida colisiones antes de aplicar y revalida dentro de una transaccion `Serializable`.
- Ejecute el backfill local: `CustomFieldDefinition` 1 fila, `CustomFieldValue` 1 fila y `ActivityLog.entityType` 152 filas migradas a LiteCore.
- `Attachment` y `GeneratedDocument` no tenian filas legacy que actualizar.
- Postflight quedo con 0 legacy en `CustomFieldDefinition`, `CustomFieldValue`, `Attachment`, `GeneratedDocument.entityType`, `GeneratedDocument.relatedEntityType` y `ActivityLog`.
- No se tocaron `GeneratedDocument.snapshot`, `ActivityLog.action`, `ActivityLog.title`, `ActivityLog.description`, `ActivityLog.metadata`, `SystemEvent`, Prisma schema ni migraciones.

## Archivos modificados
- `backend/scripts/litecore-enum-backfill.ts`
- `backend/package.json`
- `README.md`
- `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/handoffs/HITO_26_6G_BACKFILL_CONTROLADO_ENUMS_LITECORE_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`
- `Test-Path backend/scripts/litecore-enum-backfill-preflight.ts`
- `Test-Path backend/package.json`
- `docker compose up -d`
- `npm.cmd run db:check`
- `npx.cmd prisma validate`
- `npm.cmd run preflight:litecore-enum-backfill`
- `npm.cmd run backfill:litecore-enum -- --dry-run`
- `npm.cmd run backfill:litecore-enum -- --apply`
- `npm.cmd run preflight:litecore-enum-backfill`
- `npm.cmd run backfill:litecore-enum -- --apply` segunda vez para idempotencia
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`

## Resultados/pruebas
- Preflight antes del apply: 1 legacy en `CustomFieldDefinition`, 1 en `CustomFieldValue`, 0 en `Attachment`, 0 en `GeneratedDocument.entityType`, 0 en `GeneratedDocument.relatedEntityType` y 152 en `ActivityLog`; sin colisiones bloqueantes.
- Dry-run: no muto datos y mostro conteos antes.
- Apply: actualizo 1 `CustomFieldDefinition`, 1 `CustomFieldValue` y 152 `ActivityLog.entityType`.
- Preflight post-apply: 0 legacy en todas las columnas migradas; las acciones historicas siguen intactas.
- Segunda ejecucion de `--apply`: 0 filas actualizadas.
- Backend lint/build: OK.
- Frontend lint/build: OK; build mantiene warning Vite conocido por chunk mayor a 500 kB.
- `test:regression`: 138/138.
- `test:qa`: OK, regression 138/138 y config safety 5/5.

## Problemas o dudas
- No hice QA navegador porque no hubo cambios de UI ni endpoints funcionales; el alcance fue script/datos locales y quedo cubierto por preflight, lint/build, regression y test:qa.
- Prisma mantiene el warning conocido de `package.json#prisma` deprecado en comandos `prisma`.
- No se hizo commit.

## Commit sugerido
`chore: add controlled LiteCore enum backfill`
