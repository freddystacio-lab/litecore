# Hito 26.5E - Frontend Fichas clinicas usando subjectRecordsApi

## Que hizo
- Migro `ClinicalRecordsPage.tsx` para consumir `subjectRecordsApi` en listar, crear, editar y eliminar fichas clinicas.
- Mantuvo la ruta visible `/clinical-records`, labels VetLite, formularios, selector de mascotas, `petId` compatible, custom fields, historial visible y query keys `['clinical-records']`.
- Actualizo la documentacion del hito sin agregar exposiciones nuevas de notas, diagnostico ni tratamiento.

## Archivos modificados
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_5E_FRONTEND_SUBJECT_RECORDS_PAGE_ALIAS_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path frontend/src/pages/ClinicalRecordsPage.tsx`
- `Test-Path frontend/src/api/vetlite-api.ts`
- `Test-Path docs/LITECORE_MIGRATION_PLAN.md`
- `npm.cmd run lint` desde `frontend/`
- `npm.cmd run build` desde `frontend/`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK. Vite mostro la advertencia conocida de chunk mayor a 500 kB.
- `git diff --check`: OK, solo avisos LF/CRLF de Windows.
- `git status --short`: revisado. Hay cambios de este hito, el handoff nuevo aparece sin trackear y el prompt `docs/prompts/HITO_26_5E_FRONTEND_SUBJECT_RECORDS_PAGE_ALIAS.md` tambien aparece sin trackear.
- No se ejecuto QA navegador/runtime porque este hito no cambia backend ni experiencia visible y no se levanto API.

## Problemas o dudas
- Ningun bloqueo funcional.
- El prompt del hito aparece como archivo sin trackear y se dejo intacto.

## Commit sugerido
`feat(frontend): route clinical records page through subject-records API`
