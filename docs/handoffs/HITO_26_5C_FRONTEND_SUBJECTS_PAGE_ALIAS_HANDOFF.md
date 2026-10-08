# Hito 26.5C - Frontend Mascotas usando subjectsApi

## Que hizo
- `PetsPage.tsx` ahora usa `subjectsApi.list`, `subjectsApi.create`, `subjectsApi.update` y `subjectsApi.delete` para consumir `/subjects`.
- Se mantuvo la experiencia VetLite visible: ruta `/pets`, labels de Mascotas, formularios, selector de tutores, custom fields, adjuntos, historial y query keys `['pets']`.
- El formulario conserva `tutorId` mediante `SubjectLegacyInput`, compatible con el alias backend.
- Se actualizo la documentacion requerida para registrar el avance de Hito 26.5C.

## Archivos modificados
- `frontend/src/pages/PetsPage.tsx`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_5C_FRONTEND_SUBJECTS_PAGE_ALIAS_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path frontend/src/pages/PetsPage.tsx`
- `Test-Path frontend/src/api/vetlite-api.ts`
- `Test-Path docs/LITECORE_MIGRATION_PLAN.md`
- `npm.cmd run lint`
- `npm.cmd run build`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK, con advertencia Vite conocida por chunk mayor a 500 kB.
- `git diff --check`: OK; solo advertencias de line endings LF/CRLF.
- `git status --short`: muestra los archivos modificados del hito y `?? docs/prompts/HITO_26_5C_FRONTEND_SUBJECTS_PAGE_ALIAS.md`, que corresponde al prompt de entrada y no fue modificado por este hito.
- No se hizo QA navegador/runtime porque el hito no levanto backend ni servidor frontend.

## Problemas o dudas
- Sin bloqueos.
- Quedan pendientes `AppointmentsPage.tsx` y `ClinicalRecordsPage.tsx` para migraciones graduales similares.

## Commit sugerido
`feat(frontend): route pets page through subjects API`
