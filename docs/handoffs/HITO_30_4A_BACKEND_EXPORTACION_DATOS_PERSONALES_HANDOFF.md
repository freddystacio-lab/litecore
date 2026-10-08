# Hito 30.4A - Backend de exportacion de datos personales

## Que hizo

- Implemente `GET /privacy-requests/:id/export` protegido por JWT y rol `ADMIN`.
- El endpoint exige que la solicitud exista y tenga `customerId`; si no tiene cliente vinculado responde `400 PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED`.
- La exportacion devuelve JSON versionado `1.0` con contexto de generacion, solicitud, titular, secciones de datos vinculados y lista `excluded`.
- Se incluyen secciones `customer`, `subjects`, `bookings`, `subjectRecords`, `reminders`, `workSessions`, `quotes`, `sales`, `payments`, `documents`, `attachments` y `privacyRequests`.
- Documentos y adjuntos se exportan solo como metadata, sin archivo binario ni localizadores internos.
- Pagos omiten referencias/notas/motivos libres; valores personalizados quedan excluidos hasta tener clasificacion por campo.
- La auditoria registra `privacy_request.export_generated` con IDs, actor, `requestId` y conteos por seccion, sin datos personales completos.
- Agregue Swagger/OpenAPI para el endpoint con respuestas 200/400/401/403/404.
- No implemente frontend, CSV, Excel, PDF, archivo persistente, email, endpoint publico, bloqueo, supresion ni anonimizacion.

## Archivos modificados

- `README.md`
- `backend/scripts/regression-suite.ts`
- `backend/src/privacy-requests/privacy-requests.controller.ts`
- `backend/src/privacy-requests/privacy-requests.service.ts`
- `backend/src/privacy-requests/dto/privacy-request-export-response.dto.ts`
- `docs/CHAT_HANDOFF.md`
- `docs/PRIVACY_DATA_CATALOG.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_30_4A_BACKEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md`

## Comandos ejecutados

- `npm.cmd run lint` en `backend`
- `npm.cmd run build` en `backend`
- `npm.cmd run db:check` en `backend`
- `npx.cmd prisma validate` en `backend`
- `npx.cmd prisma migrate status` en `backend`
- `npm.cmd run test:regression` en `backend`
- `npm.cmd run test:qa` en `backend`
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Backend lint/build/db:check: OK.
- Prisma validate/migrate status: OK; 29 migraciones aplicadas y schema al dia.
- `test:regression`: OK, `207/207 passed`.
- `test:qa`: OK; incluye frontend lint/build, regression `207/207` y config safety `5/5`.
- Frontend build dentro de `test:qa`: OK con warning conocido de Vite por chunk mayor a 500 kB.
- `git diff --check`: OK, solo warnings LF/CRLF de Windows.
- Regression agrego `PRV-012` a `PRV-016` para exportacion ADMIN, secciones esperadas, ausencia de campos tecnicos prohibidos, solicitud sin cliente, solicitud inexistente y auditoria segura.
- `git status --short` muestra cambios esperados del hito y `frontend.zip` sin seguimiento, que ya estaba fuera del alcance y no se modifico.

## Problemas o dudas

- La entrega formal al titular, plazos, excepciones, alcance de portabilidad/acceso y revision de documentos/adjuntos siguen como `requiere validacion legal`.
- El permiso fino `exports.personal_data` existe en el registry como objetivo futuro, pero este MVP conserva el control real con rol `ADMIN` porque los guards por accion aun no reemplazan `@Roles(...)`.
- Prisma mantiene el warning conocido de deprecacion de `package.json#prisma` para Prisma 7.

## Commit sugerido

`feat(privacy): add personal data export backend`
