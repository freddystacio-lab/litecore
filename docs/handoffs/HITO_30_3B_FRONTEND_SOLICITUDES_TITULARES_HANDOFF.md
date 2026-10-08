# Hito 30.3B - Frontend de solicitudes de titulares

## Que hizo

- Implemente la pantalla ADMIN `/privacy-requests` para listar, filtrar, crear, ver detalle y actualizar solicitudes de titulares contra los endpoints de Hito 30.3A.
- Agregue navegacion visible solo para ADMIN y bloqueo de ruta para STAFF mediante `AdminRoute`.
- Agregue los contratos y funciones API frontend para `GET /privacy-requests`, `GET /privacy-requests/:id`, `POST /privacy-requests` y `PATCH /privacy-requests/:id`.
- La UI muestra el aviso exacto `Gestion operativa. Plazos y resoluciones requieren validacion legal.`
- La UI evita adjuntos/documentos, exportaciones, bloqueo/supresion/anonimizacion y emails; solo registra datos operativos acotados.
- La UI exige `resolutionSummary` para `COMPLETED` y `REJECTED`, y bloquea cambios visuales cuando la solicitud queda terminal (`CANCELLED`, `COMPLETED`, `REJECTED`).
- Actualice documentacion operativa y casos QA del Excel para cubrir el hito frontend.

## Archivos modificados

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx`
- `frontend/src/App.tsx`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/components/AdminRoute.tsx`
- `frontend/src/config/navigation-registry.ts`
- `frontend/src/pages/PrivacyRequestsPage.tsx`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/styles.css`
- `docs/handoffs/HITO_30_3B_FRONTEND_SOLICITUDES_TITULARES_HANDOFF.md`

## Comandos ejecutados

- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- `npm.cmd run lint` en `backend`
- `npm.cmd run build` en `backend`
- `npm.cmd run db:check` en `backend`
- `npm.cmd run test:regression` en `backend`
- `npm.cmd run test:qa` en `backend`
- `DEMO_ADMIN_PASSWORD=local-demo-password npm.cmd run db:seed` en `backend`
- Backend local: `AUTH_ENABLED=1 JWT_SECRET=dev-local-privacy-qa-secret RATE_LIMIT_ENABLED=0 npm.cmd run start`
- Frontend local: `npm.cmd run dev -- --host 127.0.0.1 --port 5173`
- QA HTTP con PowerShell contra `/auth/login`, `/customers`, `/privacy-requests` y `/users`
- QA visual con navegador integrado sobre `/privacy-requests`

## Resultados/pruebas

- Frontend lint: OK.
- Frontend build: OK, con advertencia conocida de chunk de Vite mayor a 500 kB.
- Backend lint/build/db:check: OK.
- Regresion backend: OK, `202/202 passed`.
- `test:qa`: OK; incluye lint, db:check, Prisma validate/migrate status, frontend lint/build, regresion y config safety.
- QA HTTP ADMIN:
  - Creo solicitud `cmr5f956w0004017wa6306ke6`.
  - Filtros por estado, tipo, busqueda y cliente devolvieron la solicitud.
  - Detalle `GET /privacy-requests/:id` OK.
  - `PATCH` a `IN_REVIEW` OK.
  - `PATCH` a `COMPLETED` sin `resolutionSummary` devolvio `400 PRIVACY_REQUEST_RESOLUTION_REQUIRED`.
  - `PATCH` a `COMPLETED` con resumen OK.
  - Reabrir solicitud terminal devolvio `400 PRIVACY_REQUEST_TERMINAL_STATUS`.
- QA HTTP STAFF: usuario temporal `cmr5fcnn2000x017wnth015i1` recibio `403 AUTH_ROLE_DENIED` al listar solicitudes y fue desactivado al cierre.
- QA visual ADMIN:
  - Login ADMIN, navegacion a `/privacy-requests`, nav `Privacidad` visible y aviso legal exacto visible.
  - Creacion UI de solicitud `cmr5fhbli0016017wegb241om` (`Hito 30.3B UI 12968265`) sin documentos ni adjuntos.
  - Filtros de busqueda, estado y tipo OK.
  - Cambio a `IN_REVIEW` OK.
  - Cierre sin resumen mostro validacion clara: `Agrega un resumen de resolucion para completar o rechazar.`
  - Cierre con resumen dejo estado `COMPLETED` y selector de estado deshabilitado.
  - Pasada responsive con override 390x760: sin scroll horizontal global y aviso visible.
- QA Excel: se agregaron casos `H30.3B-001` a `H30.3B-009` en la hoja `Hito 30 Privacidad`; render visual verificado y columnas corregidas.

## Problemas o dudas

- El navegador integrado se reinicio dos veces al intentar completar la subprueba visual STAFF; por eso la restriccion STAFF quedo validada por API (`403`), por wiring de ruta/nav en codigo y por usuario temporal desactivado, pero no se pudo completar esa subprueba visual en la misma sesion.
- Un intento de Playwright headless con el runtime empaquetado fallo porque el paquete `playwright` no encontraba `playwright-core`; no se instalaron dependencias nuevas.
- Las solicitudes QA creadas quedan en base local porque no existe endpoint de borrado para solicitudes de titulares.

## Commit sugerido

`feat(frontend): add privacy requests admin screen`
