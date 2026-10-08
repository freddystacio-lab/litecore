# Hito 26.6C - Frontend custom fields usando entity types LiteCore

## Que hizo
- Actualizo tipos frontend para aceptar aliases LiteCore en entity types transversales.
- Cambio la administracion de campos personalizados para crear nuevas definiciones principales con `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`, manteniendo labels VetLite.
- Implemento lectura dual de valores personalizados para `CUSTOMER/TUTOR`, `SUBJECT/PET`, `BOOKING/APPOINTMENT` y `SUBJECT_RECORD/CLINICAL_RECORD`.
- El editor guarda cada valor segun `definition.entityType`, por lo que campos legacy existentes siguen escribiendo legacy y campos nuevos escriben LiteCore.
- Mantiene `SERVICE` y `REMINDER` sin cambios.

## Archivos modificados
- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/custom-fields-ui.tsx`
- `docs/handoffs/HITO_26_6C_FRONTEND_CUSTOM_FIELDS_ENTITY_TYPES_LITECORE_HANDOFF.md`

## Comandos ejecutados
- `Get-Location; Test-Path ...`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- `npm.cmd run lint` en `backend/`
- `npm.cmd run build` en `backend/`
- `npm.cmd run db:check` en `backend/`
- `npm.cmd run test:regression` en `backend/`
- `npm.cmd run test:qa` en `backend/`
- `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD=local-demo-password`
- QA navegador local con API `3000` y frontend `5173`
- Limpieza de datos QA temporales por API
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- Frontend lint: OK.
- Frontend build: OK, con warning Vite conocido por chunk mayor a 500 kB.
- Backend lint/build/db:check: OK.
- Regression: `138/138` OK.
- `test:qa`: OK, incluye regression `138/138` y config safety `5/5`.
- QA navegador: login ADMIN OK; definicion Mascota guardo `entityType=SUBJECT`; valor en Mascotas persistio tras recargar; prueba corta en Tutores guardo `entityType=CUSTOMER` y valor persistente; labels VetLite conservados; responsive `390x760` sin overflow global; consola sin errores.
- Datos QA temporales eliminados y servidores temporales apagados.

## Problemas o dudas
- No se hizo backfill: la compatibilidad frontend mantiene lectura dual hasta el hito de migracion de datos.
- Documentos, adjuntos y activity timeline quedaron fuera de alcance segun el prompt.
- `git diff --check` reporta warnings de LF/CRLF, no errores de whitespace.

## Commit sugerido
`feat(frontend): use LiteCore entity types for custom fields`
