# Hito 30.5A - Backend MVP de bloqueo y anonimizacion

## Que hizo

- Agregue `TutorPrivacyStatus` (`ACTIVE`, `BLOCKED`, `ANONYMIZED`) y campos de trazabilidad de privacidad en `Tutor`.
- Implemente endpoints ADMIN-only:
  - `POST /privacy-requests/:id/block-customer`
  - `POST /privacy-requests/:id/anonymize-customer`
- Ambos endpoints exigen JWT, rol `ADMIN`, solicitud existente y `customerId`, actuan en transaccion y derivan actor desde JWT.
- El bloqueo operativo marca el registro maestro del cliente como `BLOCKED` sin modificar nombre, email, telefono, direccion ni notas.
- La anonimizacion MVP del registro maestro marca `ANONYMIZED`, deja `Cliente Anonimizado`, limpia email/direccion/notas y usa telefono obligatorio neutro `Anonimizado`.
- Las respuestas de `tutors/customers` exponen `privacyStatus` y trazabilidad de accion de forma controlada.
- La auditoria registra `privacy_request.customer_blocked` y `privacy_request.customer_anonymized` con metadata minima, sin PII completa, contenido clinico, snapshots, hashes, tokens ni `storageKey`.
- Se preservan ventas, pagos, caja, cotizaciones, atenciones, documentos, adjuntos, auditoria, relaciones y snapshots. Historicos y snapshots pueden conservarse por trazabilidad; requiere validacion legal.
- No se implemento frontend, portal publico, emails, borrado fisico, anonimizacion de sujetos/mascotas ni reescritura de snapshots.

## Archivos modificados

- `README.md`
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260704163817_add_customer_privacy_actions/migration.sql`
- `backend/scripts/regression-suite.ts`
- `backend/src/privacy-requests/privacy-requests.controller.ts`
- `backend/src/privacy-requests/privacy-requests.service.ts`
- `backend/src/tutors/dto/tutor-response.dto.ts`
- `backend/src/tutors/tutors.service.ts`
- `docs/CHAT_HANDOFF.md`
- `docs/PRIVACY_DATA_CATALOG.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_30_5A_BACKEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md`

## Comandos ejecutados

- `npx.cmd prisma format`
- `npx.cmd prisma validate`
- `npm.cmd run prisma:migrate -- --name add_customer_privacy_actions`
- `npm.cmd run prisma:generate`
- `npx.cmd prisma migrate status`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- Consultas puntuales con Prisma/Node para verificar que no quedaran cajas QA `OPEN`.
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Prisma format/validate: OK.
- Migracion aplicada: `20260704163817_add_customer_privacy_actions`.
- Prisma migrate status: OK, 30 migraciones al dia.
- Backend lint/build/db:check: OK.
- `test:regression`: OK final, `216/216 passed`.
- `test:qa`: OK; incluye backend lint/db/Prisma, frontend lint/build, regression `216/216` y config safety `5/5`.
- Frontend build mantiene warning conocido de Vite por chunk mayor a 500 kB.
- `git diff --check`: OK, solo warnings LF/CRLF de Windows.
- `git status --short`: muestra cambios esperados del hito y la nueva migracion/handoff sin seguimiento.
- Regresion nueva `PRV-017` a `PRV-025` cubre solicitudes `BLOCKING`/`ERASURE`, bloqueo `STAFF`, solicitud sin cliente, solicitud inexistente, bloqueo, anonimizacion, doble accion incompatible, preservacion de historicos y auditoria segura.
- Durante iteracion hubo fallos intermedios en `test:regression` por asserts de status tocados accidentalmente y por fixtures de caja/cotizacion; quedaron corregidos y la suite final paso completa.

## Problemas o dudas

- `Tutor.phone` es obligatorio en el modelo actual; la anonimizacion usa el valor neutro `Anonimizado` en vez de `null`.
- No hay enforcement transversal/frontend para ocultar o impedir usos operativos de clientes `BLOCKED`; queda documentado como alcance futuro.
- Historicos y snapshots pueden conservarse por trazabilidad operacional, contable o legal; requiere validacion legal.
- Prisma mantiene warning conocido de `package.json#prisma` deprecado para Prisma 7.

## Commit sugerido

`feat(privacy): add customer blocking and anonymization backend`
