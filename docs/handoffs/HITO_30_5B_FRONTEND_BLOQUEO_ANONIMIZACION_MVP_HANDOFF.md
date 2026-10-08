# Hito 30.5B - Frontend MVP de bloqueo y anonimizacion

## Que hizo

- Agregue en `/privacy-requests` la seccion `Acciones de datos` dentro del detalle de solicitud.
- La UI muestra estado de privacidad del cliente cuando esta disponible: `Activo`, `Bloqueado` o `Anonimizado`, mas fechas de bloqueo/anonimizacion.
- Agregue acciones ADMIN `Bloquear cliente` y `Anonimizar cliente` contra:
  - `POST /privacy-requests/:id/block-customer`
  - `POST /privacy-requests/:id/anonymize-customer`
- Ambas acciones usan confirmacion explicita con `window.confirm`, muestran carga, exito/error y quedan bloqueadas si no hay `customerId`.
- La UI muestra la advertencia requerida: las acciones afectan el registro maestro actual, historicos/snapshots pueden conservarse por trazabilidad y requiere validacion legal.
- Tras terminar, se invalidan queries de solicitudes, detalle, clientes y tutores.
- Tras anonimizar, la cache de clientes se minimiza inmediatamente para evitar mostrar nombre/contacto maestro antiguo mientras llega el refetch.
- Agregue tipos frontend para `privacyStatus`, trazabilidad de privacidad del cliente y funciones API `blockPrivacyRequestCustomer` / `anonymizePrivacyRequestCustomer`.
- Mapie errores UX de bloqueo/anonimizacion:
  - `PRIVACY_REQUEST_CUSTOMER_REQUIRED`
  - `PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED`
  - `PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED`
  - `PRIVACY_REQUEST_CUSTOMER_NOT_FOUND`
  - `PRIVACY_REQUEST_NOT_FOUND`
- Actualice documentacion de README, roadmap, modelo de privacidad, checklist de seguridad, setup log y handoff central.
- No implemente backend, portal publico, emails, borrado fisico, cambios a snapshots historicos, enforcement transversal ni flujo legal definitivo.

## Archivos modificados

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_30_5B_FRONTEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/PrivacyRequestsPage.tsx`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/styles.css`

## Comandos ejecutados

- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- `npm.cmd run lint` en `backend`
- `npm.cmd run build` en `backend`
- `npm.cmd run db:check` en `backend`
- `npm.cmd run test:regression` en `backend`
- `npm.cmd run test:qa` en `backend`
- Servidores temporales:
  - backend `AUTH_ENABLED=1`, `JWT_SECRET=dev-local-privacy-qa-secret`, `RATE_LIMIT_ENABLED=0`, `PORT=3000`
  - frontend Vite en `127.0.0.1:5175`
- QA API manual contra `/auth/login`, `/customers`, `/privacy-requests/:id/block-customer` y `/privacy-requests/:id/anonymize-customer`
- QA navegador integrado parcial sobre `/privacy-requests`
- `rg -n "cumple la ley|dato eliminado legalmente|supresion garantizada" README.md docs frontend/src backend/src`
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Frontend lint: OK.
- Frontend build: OK; mantiene warning conocido de Vite por chunk mayor a 500 kB.
- Backend lint/build/db:check: OK.
- `test:regression`: OK, `216/216 passed`.
- `test:qa`: OK; incluye frontend lint/build, regression `216/216` y config safety `5/5`.
- `git diff --check`: OK, solo advertencias LF/CRLF de Windows.
- Busqueda de textos prohibidos: no aparecen en codigo/docs funcionales; solo estan en prompts historicos como restricciones.
- QA navegador integrado:
  - Login ADMIN OK.
  - `/privacy-requests` carga con solicitudes visibles.
  - Seccion `Acciones de datos` visible.
  - Advertencia requerida visible.
  - Botones `Bloquear cliente` y `Anonimizar cliente` visibles.
  - Responsive especifico `390x760` no se completo por reinicio del navegador integrado durante confirmacion.
- Fallback API real por limitacion del navegador:
  - ADMIN bloqueo cliente QA: `privacyStatus=BLOCKED`, `privacyBlockedAt` definido.
  - ADMIN anonimizo cliente QA: `privacyStatus=ANONYMIZED`, nombre `Cliente Anonimizado`, telefono `Anonimizado`, email/direccion/notas `null`.
  - Doble bloqueo devuelve `400 PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED`.
  - Doble anonimizacion devuelve `400 PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED`.

## Problemas o dudas

- El navegador integrado fallo al aceptar la confirmacion de `window.confirm` y reinicio la sesion de automatizacion. Por eso las acciones sensibles se validaron por API real, como permite el prompt si el navegador falla.
- No se agregaron casos manuales nuevos al Excel QA en este hito; la cobertura nueva quedo documentada en este handoff y en la QA API/browser parcial.
- El enforcement transversal de clientes `BLOCKED` sigue fuera de alcance.
- Historicos y snapshots pueden conservarse por trazabilidad; requiere validacion legal.

## Commit sugerido

`feat(privacy): add customer data actions frontend`
