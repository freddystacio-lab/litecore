# Hito 26.5D - Frontend Citas usando bookingsApi

## Que hizo
- Migro `AppointmentsPage.tsx` para consumir internamente `bookingsApi` contra `/bookings`.
- Mantiene ruta visible `/appointments`, labels VetLite, calendario FullCalendar, formularios, custom fields, historial visible e inicio de atencion desde cita.
- Mantiene payload compatible con `petId`, query keys `['appointments']`, drag/drop y resize con reversion visual ante errores.
- No modifico backend, Prisma, migraciones, rutas visibles ni estilos.

## Archivos modificados
- `frontend/src/pages/AppointmentsPage.tsx`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_5D_FRONTEND_BOOKINGS_PAGE_ALIAS_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path frontend/src/pages/AppointmentsPage.tsx`
- `Test-Path frontend/src/api/vetlite-api.ts`
- `Test-Path docs/LITECORE_MIGRATION_PLAN.md`
- `npm.cmd run lint`
- `npm.cmd run build`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK; Vite mostro la advertencia conocida de chunk mayor a 500 kB.
- `git diff --check`: OK; solo advertencias de CRLF en archivos tocados.
- `git status --short`: muestra cambios en los archivos del hito y un prompt sin seguimiento en `docs/prompts/HITO_26_5D_FRONTEND_BOOKINGS_PAGE_ALIAS.md`.
- No se hizo QA navegador/runtime porque no se levanto backend ni frontend; no era bloqueante para este hito de alias frontend.

## Problemas o dudas
- Ningun bloqueo tecnico.
- Queda pendiente migrar `ClinicalRecordsPage.tsx` a `subjectRecordsApi` en un hito separado.

## Commit sugerido
`feat(frontend): route appointments page through bookings API`
