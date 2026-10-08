# Hito 26.6D - Frontend adjuntos y actividad usando entity types LiteCore

## Que hizo
- `ActivityTimeline` de Tutores, Mascotas, Citas y Fichas clinicas ahora usa
  `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`.
- `AttachmentGallery` de Mascotas ahora usa `SUBJECT`, por lo que los adjuntos
  nuevos del endpoint generico quedan guardados como LiteCore.
- Backend de adjuntos mantiene lectura compatible `PET/SUBJECT` para galeria y
  ahora tambien para `PetResponse.primaryPhoto`.
- Marcar foto principal desmarca primarias del par compatible legacy/LiteCore.
- El bloqueo de borrado de mascota cuenta adjuntos `PET` y `SUBJECT`.
- Se amplio regression `ATT-005` para confirmar upload `SUBJECT`, marcado como
  principal, lectura desde `PetResponse.primaryPhoto` y listado legacy `PET`.
- Se actualizaron docs del hito y se dejo backfill como hito posterior.

## Archivos modificados
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `frontend/src/components/AttachmentGallery.tsx`
- `backend/src/attachments/attachments.service.ts`
- `backend/src/pets/pets.service.ts`
- `backend/scripts/regression-suite.ts`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/handoffs/HITO_26_6D_FRONTEND_ATTACHMENTS_ACTIVITY_LITECORE_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `Test-Path frontend/src/components/ActivityTimeline.tsx`
- `Test-Path frontend/src/components/AttachmentGallery.tsx`
- `Test-Path frontend/src/pages/PetsPage.tsx`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- `npm.cmd run lint` en `backend/`
- `npm.cmd run build` en `backend/`
- `npm.cmd run db:check` en `backend/`
- `npm.cmd run test:regression` en `backend/`
- `npm.cmd run test:qa` en `backend/`
- QA navegador local con API `3000` y frontend `5173`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- Frontend lint OK.
- Frontend build OK, con warning Vite conocido por chunk mayor a 500 kB.
- Backend lint OK.
- Backend build OK.
- `db:check` OK contra PostgreSQL local `127.0.0.1:5433`.
- Regression OK: `138/138`.
- `test:qa` OK: regression `138/138` y config safety `5/5`.
- QA navegador: login ADMIN OK; historial visible abre en Tutores, Mascotas,
  Citas y Fichas clinicas; galeria de Luna muestra adjunto temporal
  `SUBJECT` como principal; `PetResponse.primaryPhoto` devuelve `SUBJECT`;
  viewport `390x760` sin overflow global; consola sin errores.
- Datos temporales de QA eliminados y servidores temporales apagados.
- `git diff --check` OK.

## Problemas o dudas
- El navegador integrado no expone un file picker usable para seleccionar un
  archivo local desde la UI. Para validar el flujo completo se subio un PNG
  temporal por API al mismo endpoint que usa la galeria, se marco principal y
  se verifico el resultado en la UI de Mascotas.
- No se hizo backfill ni retiro de valores legacy.

## Commit sugerido
`feat(frontend): use LiteCore entity types for attachments and activity`
