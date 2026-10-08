# Hito 30.6 - QA integral de privacidad

## Que hizo

- Ejecute QA integral del bloque MVP de privacidad sin agregar features nuevas.
- Valide Prisma, backend, frontend, busquedas de seguridad, API real con Auth y UI `/privacy-requests`.
- Confirme que `GET /business-settings` incluye `privacySettings` y que `PATCH /business-settings` queda reservado a `ADMIN`.
- Valide solicitudes de titulares por API real: creacion con `customerId`, listado, detalle, bloqueo `STAFF`, exportacion JSON, error claro sin `customerId`, bloqueo operativo y anonimizacion.
- Confirme que la exportacion JSON no contiene `passwordHash`, `tokenHash`, `jtiHash`, `storageKey`, `JWT` ni `base64`.
- Confirme que bloqueo marca `BLOCKED`, anonimizacion marca `ANONYMIZED`, limpia el registro maestro actual del cliente y preserva sujeto, cita y ficha vinculados.
- Valide UI ADMIN: login, carga de `/privacy-requests`, seccion de acciones de datos, creacion de solicitud desde UI, responsive `390x760` y consola sin errores.
- Valide UI STAFF: no ve navegacion `Privacidad` y por URL directa recibe bloqueo visual de rol `ADMIN`.
- Actualice documentacion y matriz QA. En Excel agregue casos `H30.5A-001` a `H30.6-007`.
- Desactive usuarios `STAFF` temporales de QA `h306-*`. Solicitudes/clientes QA quedaron en la base local porque no existe endpoint de borrado.

## Archivos modificados

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/PRIVACY_DATA_CATALOG.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx`
- `docs/handoffs/HITO_30_6_QA_INTEGRAL_PRIVACIDAD_HANDOFF.md`

## Comandos ejecutados

- Lectura de prompt y contexto obligatorio con `Get-Content`.
- Busquedas:
  - `rg -n "passwordHash|tokenHash|jtiHash|storageKey|JWT|base64" README.md docs backend/src frontend/src`
  - `rg -n "cumple la ley|dato eliminado legalmente|supresion garantizada|cumplimiento automatico" README.md docs backend/src frontend/src`
- Prisma/backend/frontend:
  - `npx.cmd prisma validate`
  - `npx.cmd prisma migrate status`
  - `npm.cmd run lint` en `backend`
  - `npm.cmd run build` en `backend`
  - `npm.cmd run db:check` en `backend`
  - `npm.cmd run test:regression` en `backend`
  - `npm.cmd run test:qa` en `backend`
  - `npm.cmd run lint` en `frontend`
  - `npm.cmd run build` en `frontend`
- QA runtime:
  - `DEMO_ADMIN_PASSWORD=local-demo-password npm.cmd run db:seed`
  - Backend temporal `AUTH_ENABLED=1`, `JWT_SECRET=dev-local-privacy-qa-secret`, `RATE_LIMIT_ENABLED=0`, `PORT=3108`
  - Frontend temporal Vite `127.0.0.1:5176` con `VITE_API_BASE_URL=http://127.0.0.1:3108`
  - QA API PowerShell contra `/auth/login`, `/business-settings`, `/customers`, `/subjects`, `/bookings`, `/subject-records` y `/privacy-requests`
  - QA navegador integrado sobre `/login` y `/privacy-requests`
  - Actualizacion de `docs/VetLite_QA_Test_Cases.xlsx` via XML del `.xlsx`
  - Desactivacion de usuarios QA `STAFF` por Prisma/Node

## Resultados/pruebas

- Prisma validate: OK.
- Prisma migrate status: OK; 30 migraciones aplicadas y schema al dia.
- Backend lint/build/db:check: OK.
- `test:regression`: OK, `216/216 passed`.
- `test:qa`: OK; regression `216/216` y config safety `5/5`.
- Frontend lint/build: OK; persiste warning conocido de Vite por chunk mayor a 500 kB.
- Busqueda de campos tecnicos: sin fuga obvia; coincidencias esperadas en docs/prompts/Swagger o uso interno de adjuntos.
- Busqueda de frases legales prohibidas: coincidencias solo como restricciones o negaciones documentales.
- QA API real: OK. Run final `h306-20260705050305`, exportacion `4745` bytes, cliente final `ANONYMIZED`.
- QA UI ADMIN: OK; `/privacy-requests` carga, permite crear solicitud, muestra acciones de datos, sin errores de consola.
- QA UI STAFF: OK; URL directa muestra `Privacidad requiere rol ADMIN` y no muestra `Crear solicitud`.
- Responsive `390x760`: OK; sin overflow horizontal global ni errores de consola.
- Excel QA: ZIP valido, hoja `Hito 30 Privacidad` llega a fila 40 y resumen estatico de casos manuales queda en 114.

## Problemas o dudas

- La entrega formal al titular, plazos, causales, retencion y tratamiento de snapshots/documentos/adjuntos siguen como `requiere validacion legal`.
- Backlog no bloqueante: enforcement transversal de clientes bloqueados, revision legal formal, exportaciones Excel/PDF, portal publico de solicitudes, notificaciones/email, clasificacion de campos personalizados por sensibilidad y anonimizacion mas profunda por preset/rubro.
- El navegador integrado fallo al usar `domSnapshot()` con un error interno; la QA UI se completo usando lectura DOM por `evaluate`, localizadores por label/rol y logs de consola.
- Para Excel no estaban disponibles `@oai/artifact-tool`, `openpyxl`, `xlsx`, `ImportExcel` ni COM de Excel; la actualizacion se hizo editando el XML del `.xlsx` y verificando integridad ZIP/filas.
- Warnings conocidos no bloqueantes: Vite chunk mayor a 500 kB y Prisma `package.json#prisma` deprecado para Prisma 7.

## Commit sugerido

`docs(privacy): close privacy qa milestone`
