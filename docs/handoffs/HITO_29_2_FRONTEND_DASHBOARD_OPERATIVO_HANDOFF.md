# Hito 29.2 - Frontend dashboard operativo

## Que hizo

- Conecte el Dashboard principal con `GET /reports/dashboard`.
- Agregue tipos frontend para la respuesta agregada y `getDashboard(date?: string)`.
- Reemplace el resumen anterior por una vista operativa con estado del dia,
  caja, ventas/pagos, inventario, operaciones, notificaciones y sesion.
- Agregue filtro de dia, loading state, error con reintento, estados vacios y
  responsive `390x760`.
- Mantengo `GET /health` y `GET /business-settings` solo para estado tecnico,
  moneda y contexto de sesion.
- La UI no calcula diferencias de caja, no trata ventas pendientes como ingreso
  confirmado y muestra campos enmascarados como `No disponible para tu rol`.
- No agregue endpoints, Prisma, migraciones, exportaciones ni reportes
  detallados.

## Archivos modificados

- `README.md`
- `docs/REPORTS_DASHBOARD_MODEL.md`
- `docs/REPORTING_AND_METRICS.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/DashboardPage.tsx`
- `frontend/src/styles.css`
- `docs/handoffs/HITO_29_2_FRONTEND_DASHBOARD_OPERATIVO_HANDOFF.md`

## Comandos ejecutados

- `Get-Content` del prompt y archivos obligatorios.
- `Get-ChildItem backend/src/reports -Recurse`
- `rg` para referencias de dashboard, frontend pendiente y credenciales demo.
- Frontend: `npm.cmd run lint`
- Frontend: `npm.cmd run build`
- Backend: `npm.cmd run lint`
- Backend: `npm.cmd run build`
- Backend: `npm.cmd run db:check`
- Backend: `npm.cmd run test:regression`
- Backend: `npm.cmd run test:qa`
- QA navegador con API `AUTH_ENABLED=1` y frontend Vite temporal.
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Backend lint: OK.
- Backend build: OK.
- `db:check`: OK contra PostgreSQL local.
- `test:regression`: OK, `188/188`.
- `test:qa`: OK, regression `188/188` y config safety `5/5`.
- Frontend lint: OK.
- Frontend build: OK, con warning Vite conocido de chunk mayor a 500 kB.
- QA navegador:
  - Login ADMIN `admin@vetlite.local`: OK.
  - `/` carga el dashboard operativo con caja, ventas/pagos, inventario,
    operaciones y notificaciones.
  - Desktop sin errores ni warnings de consola y sin overflow horizontal.
  - Responsive `390x760` sin overflow horizontal global.
- `git diff --check`: OK, solo avisos CRLF.
- `git status --short`: muestra los archivos modificados esperados y este
  handoff nuevo.
- Servidores temporales en `3000` y `5173`: apagados al cierre.
- No cree datos QA nuevos, por lo que no hubo limpieza de datos.

## Problemas o dudas

- La primera prueba navegador uso la API temporal con `AUTH_ENABLED=0`; en ese
  modo el login devuelve token, pero `/reports/dashboard` exige actor y responde
  `401 AUTH_TOKEN_REQUIRED`. Reinicie la API temporal con `AUTH_ENABLED=1` y la
  QA navegador paso correctamente.
- El build frontend mantiene el warning Vite historico por chunk mayor a
  500 kB.
- El dashboard usa el rango UTC del backend; zona horaria de negocio sigue como
  mejora futura del contrato.

## Commit sugerido

`feat(frontend): add operational dashboard summary`
