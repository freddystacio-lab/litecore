# Hito 26.5A - Frontend API LiteCore aliases

## Que hizo
- Agrego una capa frontend de API/types LiteCore en `frontend/src/api/vetlite-api.ts`.
- Expuso tipos alias compatibles `Customer`, `Subject`, `Booking` y `SubjectRecord`.
- Agrego funciones neutrales `list/create/update/delete` para customers, subjects, bookings y subject records usando `/customers`, `/subjects`, `/bookings` y `/subject-records`.
- Agrego objetos agrupados `customersApi`, `subjectsApi`, `bookingsApi` y `subjectRecordsApi`.
- Mantuvo funciones legacy existentes para tutores, mascotas, citas y fichas clinicas.
- No cambio paginas, rutas visibles, labels VetLite, backend, Prisma, migraciones ni `.env`.

## Archivos modificados
- `frontend/src/api/vetlite-api.ts`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_5A_FRONTEND_LITECORE_API_ALIASES_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path frontend/src/api/vetlite-api.ts`
- `Test-Path frontend/src/config/navigation-registry.ts`
- `Test-Path docs/LITECORE_MIGRATION_PLAN.md`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK.
- Vite mostro advertencia conocida de chunk mayor a 500 kB.
- `git diff --check`: OK, solo avisos LF/CRLF normales de Windows.
- No hubo QA runtime con backend vivo ni navegador porque el hito no cambio pantallas ni backend.
- `git status --short` muestra los archivos modificados del hito y el prompt untracked `docs/prompts/HITO_26_5A_FRONTEND_LITECORE_API_ALIASES.md`.

## Problemas o dudas
- Las paginas actuales siguen usando wrappers legacy y query keys legacy a proposito para reducir riesgo.
- La migracion interna de pantallas a los aliases nuevos queda para un bloque posterior con QA dirigido.

## Commit sugerido
`feat(frontend): add LiteCore API aliases`
