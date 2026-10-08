# Hito 31.1 - Documento final de alcance y backlog priorizado

## Que hizo

- Cree `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md` como documento final de alcance,
  demo, QA manual, fuera de alcance, backlog priorizado, riesgos y criterio de
  cierre del MVP base.
- Actualice referencias de cierre en `README.md`, `docs/ROADMAP.md`,
  `docs/CHAT_HANDOFF.md` y `docs/SETUP_LOG.md`.
- Mantengo el alcance documental: no se modifico codigo funcional, Prisma,
  migraciones, dependencias ni suites.

## Archivos modificados

- `README.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`
- `docs/ROADMAP.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_31_1_DOCUMENTO_FINAL_ALCANCE_BACKLOG_HANDOFF.md`

## Comandos ejecutados

- `Get-Content -Raw` sobre el prompt Hito 31.1.
- `Get-Content -Raw` sobre `docs/CHAT_HANDOFF.md`.
- `Get-Content -Raw` sobre `docs/ROADMAP.md`.
- `Get-Content -Raw` sobre
  `docs/handoffs/HITO_31_0_QA_GLOBAL_CIERRE_MVP_HANDOFF.md`.
- `Get-Content -Raw` sobre `README.md`.
- `Get-Content -Raw` sobre `docs/LITECORE_STRATEGY.md`.
- `Get-Content -Raw` sobre `docs/LITECORE_MIGRATION_PLAN.md`.
- `Get-Content -Raw` sobre `docs/DOMAIN_MODEL.md`.
- `Get-Content -Raw` sobre `docs/OPERATIONAL_ARCHITECTURE.md`.
- `Get-Content -Raw` sobre `docs/PRIVACY_DATA_PROTECTION_MODEL.md`.
- Lectura de hojas de `docs/VetLite_QA_Test_Cases.xlsx` mediante Open XML.
- `Get-Content -Raw docs/SETUP_LOG.md`.
- `rg -n "Hito 31|MVP base|MVP_FINAL_SCOPE|Proximo foco|Backlog" README.md docs\ROADMAP.md docs\CHAT_HANDOFF.md docs\SETUP_LOG.md`
- `rg --files docs`
- `rg -n "MVP_FINAL_SCOPE_AND_BACKLOG|Hito 31.1|MVP base" README.md docs`
- `rg -n "[^\x00-\x7F]" docs\MVP_FINAL_SCOPE_AND_BACKLOG.md`
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- `rg --files docs`: OK; el documento nuevo aparece en `docs`.
- Busqueda de `MVP_FINAL_SCOPE_AND_BACKLOG|Hito 31.1|MVP base`: OK; las
  referencias aparecen en README, roadmap, chat handoff, setup log, prompt y
  documento nuevo.
- Busqueda de caracteres no ASCII en `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`:
  sin resultados.
- `git diff --check`: OK; solo warnings conocidos de CRLF en Markdown.
- `git status --short`: cambios esperados en README, CHAT_HANDOFF, ROADMAP,
  SETUP_LOG, documento nuevo y handoff H31.1.

## Problemas o dudas

- No hubo problemas bloqueantes.
- Se mantuvieron como riesgos/backlog no bloqueante los warnings conocidos de
  Vite bundle grande, Prisma `package.json#prisma` deprecado, vulnerabilidades
  transitivas npm a revisar antes de produccion, storage local, JWT en
  `localStorage`, validacion legal pendiente, snapshots historicos, permisos
  finos no transversales y enforcement pendiente de clientes bloqueados.

## Commit sugerido

`docs: add final mvp scope and backlog`
