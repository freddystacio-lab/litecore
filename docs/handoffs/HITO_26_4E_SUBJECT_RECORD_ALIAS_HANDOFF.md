# Hito 26.4E - API alias SubjectRecord para Fichas clinicas

## Que hizo
- Agrego `/subject-records` como alias backend conservador de `/clinical-records`.
- Creo `SubjectRecordsModule`, `SubjectRecordsController` y DTOs alias que aceptan `subjectId` como alias temporal de `petId`.
- Mantiene compatibilidad con `petId`; si `subjectId` y `petId` vienen juntos y son distintos, responde `400 VALIDATION_ERROR`.
- Reutiliza `ClinicalRecordsService`, por lo que conserva validaciones, permisos JWT/RBAC, auditoria segura, ActivityLog, protecciones de WorkSession terminal y persistencia en `ClinicalRecord.petId`.
- Mantiene `/clinical-records`, Prisma, migraciones, seeds y frontend sin cambios.

## Archivos modificados
- `backend/src/subject-records/subject-records.module.ts`
- `backend/src/subject-records/subject-records.controller.ts`
- `backend/src/subject-records/dto/create-subject-record.dto.ts`
- `backend/src/subject-records/dto/update-subject-record.dto.ts`
- `backend/src/subject-records/dto/subject-record-id-param.dto.ts`
- `backend/src/subject-records/dto/subject-record-response.dto.ts`
- `backend/src/clinical-records/clinical-records.module.ts`
- `backend/src/app.module.ts`
- `backend/scripts/regression-suite.ts`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_4E_SUBJECT_RECORD_ALIAS_HANDOFF.md`

## Comandos ejecutados
- `Get-Location; Test-Path backend/src/clinical-records; Test-Path backend/src/subjects; Test-Path docs/LITECORE_MIGRATION_PLAN.md`
- `git status --short`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `docker compose ps`
- `git diff --check`
- `git diff --name-only`

## Resultados/pruebas
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK.
- `npm.cmd run db:check`: fallo porque PostgreSQL no estaba disponible en `127.0.0.1:5433`.
- `docker compose ps`: fallo porque Docker Desktop/daemon no estaba disponible.
- `npm.cmd run test:regression`: no ejecutado; depende de PostgreSQL/Docker disponibles.
- `npm.cmd run test:qa`: no ejecutado; depende de PostgreSQL/Docker disponibles.
- `git diff --check`: OK, solo advertencias LF/CRLF de Windows.
- No se modifico `backend/prisma/schema.prisma` ni se crearon migraciones.

## Problemas o dudas
- Docker/PostgreSQL no estaban disponibles en este entorno, por lo que faltan pruebas runtime completas.
- `docs/prompts/HITO_26_4E_SUBJECT_RECORD_ALIAS.md` aparece como archivo untracked previo y se dejo intacto.

## Commit sugerido
`feat(api): add subject-records alias for clinical records`
