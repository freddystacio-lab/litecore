# Hito 26.12 - Frontend de Caja diaria

## Que hizo
- Implemente la pantalla `Caja` en frontend con ruta protegida `/cash-register` para el modulo `sales`.
- Agregue el item de navegacion `Caja` en Gestion de ventas.
- Integre endpoints de caja diaria en `vetlite-api`: caja actual, listado/historial, detalle, reporte, apertura, cierre, movimientos, anulacion de movimientos y tipos asociados.
- La pantalla muestra estado sin caja abierta, apertura para ADMIN, resumen de caja abierta, pagos asociados, movimientos, reporte de cierre, historial reciente y cierre con validacion de nota cuando hay diferencia.
- STAFF queda en modo lectura: puede ver estado/historial, pero no puede abrir, cerrar, crear movimientos ni anular.
- Actualice mensajes de errores de API para reglas de caja diaria.
- Documente el MVP frontend en README, SETUP_LOG, SECURITY_CHECKLIST, CASH_REGISTER_MODEL, SALES_PAYMENTS_CASH_MODEL, ROADMAP y CHAT_HANDOFF.
- Actualice `docs/VetLite_QA_Test_Cases.xlsx` con casos H26.12-001 a H26.12-009.

## Archivos modificados
- `frontend/src/pages/CashRegisterPage.tsx`
- `frontend/src/App.tsx`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/config/navigation-registry.ts`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/styles.css`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/ROADMAP.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Comandos ejecutados
- `Get-Location`
- `Test-Path docs/CHAT_HANDOFF.md`
- `Test-Path docs/handoffs/HITO_26_11_BACKEND_CAJA_DIARIA_HANDOFF.md`
- `Test-Path frontend/src/pages/SalesPage.tsx`
- `Test-Path frontend/src/api/vetlite-api.ts`
- `npm.cmd run lint` en `backend`
- `npm.cmd run build` en `backend`
- `npm.cmd run db:check` en `backend`
- `npm.cmd run test:regression` en `backend`
- `npm.cmd run test:qa` en `backend`
- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- Servidor QA backend temporal en `PORT=3126` con `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=0`
- Servidor QA frontend temporal en `http://127.0.0.1:5176`
- Flujo QA API temporal para abrir caja, crear movimientos, validar permiso STAFF, validar nota obligatoria por diferencia y cerrar caja.
- QA visual en navegador integrado sobre `/cash-register`.
- `git diff --check`
- `git status --short`
- `git diff --stat`

## Resultados/pruebas
- Backend lint: OK.
- Backend build: OK.
- `db:check`: OK.
- `test:regression`: OK, 162/162 pruebas pasaron.
- `test:qa`: OK, regresion 162/162 y config safety 5/5.
- Frontend lint: OK.
- Frontend build: OK.
- QA visual admin: login, item `Caja`, estado sin caja abierta, reporte cerrado, totales por medio de pago, movimientos, pagos e historial visibles.
- QA funcional API: apertura de caja, movimientos ADMIN, rechazo STAFF 403 (`AUTH_ROLE_DENIED`), cierre con diferencia bloqueado por `CASH_SESSION_CLOSING_NOTE_REQUIRED`, cierre exitoso con nota.
- QA responsive: viewport movil 390px sin overflow horizontal y sin errores de consola detectados.
- `git diff --check`: OK sin errores de whitespace; solo avisos de normalizacion CRLF.

## Problemas o dudas
- El navegador integrado tuvo timeouts/reinicios al intentar accionar formularios modales; por eso las mutaciones de apertura/movimientos/cierre se validaron via API temporal y el navegador se uso para login, navegacion, render visual y responsive.
- La base local conserva una caja cerrada de QA con movimientos de prueba, incluido un movimiento administrativo `noop` creado durante una verificacion inicial. No se borro porque las cajas cerradas son historicas/terminales.
- `npm.cmd run build` de frontend mantiene el warning conocido de chunk grande de Vite.

## Commit sugerido
`feat(frontend): add cash register screen`
