# Hito 26.4C - API alias Subject para Mascotas

## Que hizo
- Agrego `/subjects` como alias backend LiteCore de `/pets` sin renombrar Prisma ni tablas fisicas.
- Creo `SubjectsModule`, `SubjectsController` y DTOs alias en `backend/src/subjects/`.
- Reutilizo `PetsService` desde `SubjectsModule`; `PetsModule` ahora exporta `PetsService`.
- Registro `SubjectsModule` en `AppModule`.
- Implemento `customerId -> tutorId` como capa temporal de migracion para `POST /subjects` y `PATCH /subjects/:id`.
- Mantiene compatibilidad con `tutorId` heredado.
- Si `customerId` y `tutorId` vienen juntos y son distintos, responde `400 VALIDATION_ERROR`.
- Mantiene `/pets`, modelo Prisma `Pet`, columna `tutorId`, auditoria `pet.*`, ActivityLog `PET`, seeds y frontend sin cambios.
- Agrego regresion `CRUD-004B` para crear, buscar, consultar cruzado, editar, rechazar conflicto y borrar por `/subjects`.
- Actualizo documentacion LiteCore y VetLite del hito.

## Archivos modificados
- `backend/src/subjects/subjects.module.ts`
- `backend/src/subjects/subjects.controller.ts`
- `backend/src/subjects/dto/create-subject.dto.ts`
- `backend/src/subjects/dto/update-subject.dto.ts`
- `backend/src/subjects/dto/list-subjects-query.dto.ts`
- `backend/src/subjects/dto/subject-id-param.dto.ts`
- `backend/src/subjects/dto/subject-response.dto.ts`
- `backend/src/pets/pets.module.ts`
- `backend/src/app.module.ts`
- `backend/scripts/regression-suite.ts`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/DOMAIN_MODEL.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_4C_SUBJECT_ALIAS_HANDOFF.md`

## Comandos ejecutados
- `Get-Location; Test-Path backend/src/pets; Test-Path backend/src/customers; Test-Path docs/LITECORE_MIGRATION_PLAN.md`
- `git status --short`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `docker compose ps`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- Workspace confirmado: `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`.
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK.
- `npm.cmd run db:check`: fallo porque PostgreSQL no esta disponible en `127.0.0.1:5433`.
- `docker compose ps`: fallo porque Docker Desktop/daemon no esta levantado (`dockerDesktopLinuxEngine` no existe).
- `npm.cmd run test:regression` y `npm.cmd run test:qa`: no ejecutados porque requieren PostgreSQL/Docker disponible y `db:check` ya confirmo que no hay DB local accesible.
- `git diff --check`: OK, sin errores de whitespace; solo warnings LF/CRLF de Git en Windows.
- `git status --short`: muestra cambios del hito y tambien carpetas no trackeadas previas `docs/handoffs/` y `docs/prompts/`.
- No se modifico `backend/prisma/schema.prisma`.
- No se crearon migraciones.

## Problemas o dudas
- Queda pendiente ejecutar runtime QA (`db:check`, `test:regression`, `test:qa`) cuando Docker Desktop/PostgreSQL local esten disponibles.
- La respuesta de `/subjects` conserva el campo heredado `tutorId`; `customerId` es solo alias de entrada temporal hasta una migracion posterior mas amplia.

## Commit sugerido
`feat(api): add subjects alias for pets`
