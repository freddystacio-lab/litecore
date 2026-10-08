# Hito 26.7 - Frontend MVP de Ventas

## Que hizo
- Se agrego la pantalla `/sales` para listar ventas, filtrar por estado/origen/busqueda, ver detalle, crear venta directa y ejecutar acciones de confirmar, cancelar y anular segun estado/rol.
- Se incorporaron funciones tipadas del cliente frontend para `/sales`, incluyendo creacion directa, creacion desde cotizacion, creacion desde atencion, confirmacion, cancelacion y anulacion.
- Se agrego Ventas al menu y a las rutas protegidas por modulo `sales`.
- Se agregaron accesos "Crear venta" en cotizaciones `ACCEPTED` y atenciones `COMPLETED`.
- Se muestran mensajes claros de venta interna MVP: pagos, caja, comprobantes tributarios y SII quedan para hitos posteriores; el stock solo lo mueve el backend al confirmar/anular.
- Se actualizaron mensajes de error frontend para stock insuficiente, conflictos de estado y restricciones de origen.
- Se actualizaron README, roadmap, modelos operacionales/ventas, checklist de seguridad, setup log, chat handoff y QA Excel.

## Archivos modificados
- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/OPERATIONAL_LINKS_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx`
- `frontend/src/App.tsx`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/config/navigation-registry.ts`
- `frontend/src/pages/QuotesPage.tsx`
- `frontend/src/pages/SalesPage.tsx`
- `frontend/src/pages/WorkSessionsPage.tsx`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/styles.css`

## Comandos ejecutados
- `Get-Location`
- `Test-Path docs/CHAT_HANDOFF.md`
- `Test-Path backend/src/sales/sales.controller.ts`
- `Test-Path frontend/src/api/vetlite-api.ts`
- `Test-Path frontend/src/App.tsx`
- `npm.cmd run lint` en `backend`
- `npm.cmd run build` en `backend`
- `npm.cmd run db:check` en `backend`
- `npm.cmd run test:regression` en `backend`
- `npm.cmd run test:qa` en `backend`
- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- QA Excel con runtime local de spreadsheets: inspeccion de `docs/VetLite_QA_Test_Cases.xlsx`, render de la hoja `Hito 26 Ventas Pagos Caja`, validacion de formulas y vista visual.
- Backend temporal: `PORT=3107`, `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=0`, `SWAGGER_ENABLED=0`, `CORS_ORIGINS=http://127.0.0.1:5177`, `npm.cmd run start:prod`
- Frontend temporal: `VITE_API_BASE_URL=http://127.0.0.1:3107`, `npm.cmd run dev -- --host 127.0.0.1 --port 5177`
- QA navegador en app: login ADMIN, navegacion a `/sales`, creacion de venta directa, confirmacion, responsive `390x760`, consola.
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- Prechecks apuntaron al workspace obligatorio y confirmaron existencia de archivos base.
- Backend lint/build/db:check pasaron.
- `npm.cmd run test:regression` paso con 138/138 pruebas.
- `npm.cmd run test:qa` paso; incluyo lint/build backend, DB/Prisma/migrate status, lint/build frontend, regression y config safety.
- Frontend lint y build pasaron. Vite mantiene el warning conocido de chunk mayor a 500 kB.
- QA navegador ADMIN paso:
  - login con `admin@vetlite.local`;
  - `/sales` cargo con menu, resumen y filtros;
  - se creo venta directa manual `QA Venta Hito 26.7`;
  - se confirmo y el estado visual cambio de `Borrador` a `Confirmada`;
  - contador `Confirmada` quedo en 1 y el boton `Confirmar` desaparecio;
  - accion `Anular` quedo visible para ADMIN en venta confirmada;
  - responsive `390x760` sin overflow horizontal (`scrollWidth` igual a `clientWidth`);
  - consola sin `warn` ni `error`.
- QA Excel actualizado con casos `H26.7-001` a `H26.7-012` en la hoja `Hito 26 Ventas Pagos Caja`; inspeccion de formulas sin errores.
- Permisos STAFF y stock insuficiente quedaron cubiertos por regression/backend y mensajes frontend. No se forzo stock insuficiente desde navegador para evitar preparar fixtures adicionales en la demo local.
- `git diff --check` paso; solo aviso conversion LF/CRLF propia de Git en Windows.

## Problemas o dudas
- Sin bloqueadores.
- La primera ejecucion de navegador detecto CORS faltante en el backend temporal; se reinicio el backend con `CORS_ORIGINS=http://127.0.0.1:5177` y la QA quedo limpia.
- No se implementaron pagos, caja, documentos tributarios, SII, Prisma ni migraciones.

## Commit sugerido
`feat(frontend): add sales MVP screen`
