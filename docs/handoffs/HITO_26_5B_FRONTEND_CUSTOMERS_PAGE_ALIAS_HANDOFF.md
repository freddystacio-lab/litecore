# Hito 26.5B - Frontend Tutores usando customersApi

## Que hizo
- Migre `TutorsPage.tsx` para usar internamente `customersApi` y tipos `Customer`/`CustomerInput`.
- Las operaciones de listar, crear, editar y eliminar tutores ahora consumen `/customers`.
- Se mantuvieron la ruta visible `/tutors`, labels VetLite, formularios, validaciones, custom fields, historial visible y query keys `['tutors']`.
- No se modifico backend, Prisma, migraciones, rutas visibles ni estilos.

## Archivos modificados
- `frontend/src/pages/TutorsPage.tsx`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_5B_FRONTEND_CUSTOMERS_PAGE_ALIAS_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path frontend/src/pages/TutorsPage.tsx`
- `Test-Path frontend/src/api/vetlite-api.ts`
- `Test-Path docs/LITECORE_MIGRATION_PLAN.md`
- `npm.cmd run lint`
- `npm.cmd run build`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK; Vite mantuvo la advertencia conocida de chunk mayor a 500 kB.
- `git diff --check`: OK; solo advertencias LF/CRLF de Windows.
- `git status --short`: revisado. Quedan modificados los archivos del hito y existe `docs/prompts/HITO_26_5B_FRONTEND_CUSTOMERS_PAGE_ALIAS.md` como archivo untracked previo del prompt.
- No se levanto backend/frontend para QA navegador runtime; no fue bloqueante porque el hito solo cambia la capa de llamadas internas de la pantalla y no altera UI visible ni backend.

## Problemas o dudas
- Sin problemas funcionales detectados.
- Quedan pendientes otras pantallas para bloques separados: Mascotas, Citas y Fichas clinicas.

## Commit sugerido
`feat(frontend): route tutors page through customers API`
