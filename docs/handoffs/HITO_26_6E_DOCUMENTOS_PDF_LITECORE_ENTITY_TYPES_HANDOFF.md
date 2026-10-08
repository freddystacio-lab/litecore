# Hito 26.6E - Documentos/PDF usando entity types LiteCore

## Que hizo
- Actualizo el flujo frontend de recetas para listar documentos por `SUBJECT`, generar nuevas recetas con `entityType=SUBJECT` y relacionar fichas clinicas con `relatedEntityType=SUBJECT_RECORD`.
- Amplio el tipo `GeneratePrescriptionInput` para mantener compatibilidad `PET/SUBJECT` y `CLINICAL_RECORD/SUBJECT_RECORD`.
- Reviso backend documents: `DocumentsService` ya mantenia lectura compatible `PET/SUBJECT`, generacion legacy y activity logs LiteCore para input LiteCore.
- Actualizo Swagger/DTOs para documentar `SUBJECT/SUBJECT_RECORD` como preferidos y legacy como aceptado.
- Reforzo regression `DOC-005` para validar generacion LiteCore, listado dual con documento legacy `PET`, actividad `SUBJECT/SUBJECT_RECORD` y respuestas sin `snapshot`, `storageKey` ni contenido de receta.
- Actualizo documentacion del hito sin cambiar labels visibles VetLite ni reescribir snapshots historicos.

## Archivos modificados
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/DocumentsPage.tsx`
- `backend/src/documents/documents.controller.ts`
- `backend/src/documents/dto/generate-document.dto.ts`
- `backend/src/documents/dto/document-entity-param.dto.ts`
- `backend/scripts/regression-suite.ts`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SECURITY_CHECKLIST.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `Test-Path frontend/src/pages/DocumentsPage.tsx`
- `Test-Path backend/src/documents/documents.service.ts`
- `Test-Path backend/src/documents/dto/generate-document.dto.ts`
- `npm.cmd run lint` en `backend/`
- `npm.cmd run build` en `backend/`
- `npm.cmd run db:check` en `backend/`
- `npm.cmd run test:regression` en `backend/`
- `npm.cmd run test:qa` en `backend/`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- QA HTTP autenticada: login admin, generar receta `SUBJECT/SUBJECT_RECORD`, listar por `SUBJECT` y descargar PDF con `curl.exe`.
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- Backend lint: OK.
- Backend build: OK.
- `db:check`: OK contra PostgreSQL local `127.0.0.1:5433`.
- `test:regression`: `138/138` OK.
- `test:qa`: OK, incluye `138/138` regression y config safety `5/5`.
- Frontend lint: OK.
- Frontend build: OK, con warning Vite conocido por chunk mayor a 500 kB.
- QA HTTP autenticada: documento generado con `entityType=SUBJECT`, `relatedEntityType=SUBJECT_RECORD`, listado por `SUBJECT`, descarga `200`, PDF inicia con `%PDF-` y respuesta publica no expone `snapshot`, `storageKey` ni contenido de receta.
- `git diff --check`: OK, solo warnings de LF/CRLF.

## Problemas o dudas
- QA navegador visual no se completo: el navegador integrado quedo bloqueado tras un dialogo de cambios sin guardar durante el primer intento. Se cubrio el flujo funcional con QA HTTP autenticada.
- El primer intento contra API temporal sin `AUTH_ENABLED=1` reprodujo `DOCUMENT_CREATOR_REQUIRED`; se reinicio la API temporal con auth activa para la QA HTTP.
- La QA HTTP genero un documento real en la base local de demo; no existe endpoint publico de borrado de documentos generados.

## Commit sugerido
`feat(documents): use LiteCore entity types for prescriptions`
