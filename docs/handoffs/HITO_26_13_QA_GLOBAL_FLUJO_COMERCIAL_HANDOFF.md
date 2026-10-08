# Hito 26.13 - QA global del flujo comercial

## Que hizo

- Lei el prompt del hito y la documentacion obligatoria del workspace correcto.
- Valide Docker/PostgreSQL, seed demo con password temporal solo en variable de entorno del proceso y puertos QA.
- Ejecute la bateria base de backend y frontend.
- Ejecute QA HTTP integrado sobre API temporal con Auth activa para inventario, cotizaciones, PDF, ventas, pagos, caja diaria, atenciones con productos, permisos y auditoria visible.
- Ejecute QA navegador en Dashboard, `/products`, `/quotes`, `/sales`, `/cash-register` y `/work-sessions` en desktop y viewport `390x760`.
- Revise `docs/VetLite_QA_Test_Cases.xlsx`; la cobertura comercial existe en `Casos Manuales` y `Hito 26 Ventas Pagos Caja`, incluyendo inventario, cotizaciones, ventas, pagos, caja diaria, flujo integrado y caja frontend.
- Corregi un bug acotado de build backend: `tsconfig.build.json` ahora desactiva `incremental` para evitar que un `tsconfig.build.tsbuildinfo` viejo haga que `npm.cmd run build` reporte OK sin regenerar `dist` tras limpiar output.

## Archivos modificados

- `backend/tsconfig.build.json`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_13_QA_GLOBAL_FLUJO_COMERCIAL_HANDOFF.md`

## Comandos ejecutados

- `Get-Content ... docs/prompts/HITO_26_13_QA_GLOBAL_FLUJO_COMERCIAL.md`
- Lectura de `README.md`, `docs/CHAT_HANDOFF.md`, `docs/ROADMAP.md`, `docs/SALES_PAYMENTS_CASH_MODEL.md`, `docs/CASH_REGISTER_MODEL.md`, `docs/INVENTORY_MODEL.md`, `docs/OPERATIONAL_LINKS_MODEL.md`, `docs/handoffs/HITO_26_11_BACKEND_CAJA_DIARIA_HANDOFF.md` y `docs/handoffs/HITO_26_12_FRONTEND_CAJA_DIARIA_HANDOFF.md`.
- `Get-Location`, `Test-Path backend/src`, `Test-Path docs/LITECORE_STRATEGY.md`, `git status --short`
- `docker compose ps`
- Revision de puertos QA con `Get-NetTCPConnection`.
- `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal local.
- `npx.cmd prisma validate`
- `npx.cmd prisma migrate status`
- `npm.cmd run lint` en backend.
- `npm.cmd run build` en backend.
- `npm.cmd run db:check`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- `npm.cmd run lint` en frontend.
- `npm.cmd run build` en frontend.
- Limpieza controlada de `backend/dist` para reproducir/verificar el bug de build.
- `npm.cmd run start`, `npm.cmd run start:prod` para validar runtime backend temporal.
- QA HTTP temporal con API en `127.0.0.1:3133`, `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=0`, `SWAGGER_ENABLED=1` y CORS acotado para `127.0.0.1:5177`.
- `npm.cmd run dev -- --host 127.0.0.1 --port 5177` en frontend con `VITE_API_BASE_URL=http://127.0.0.1:3133`.
- QA navegador integrado en desktop y viewport `390x760`.
- Inspeccion de `docs/VetLite_QA_Test_Cases.xlsx` con runtime de spreadsheets.

## Resultados/pruebas

- Docker/PostgreSQL: contenedores arriba y PostgreSQL saludable.
- Seed demo: OK sin escribir secretos en `.env`.
- Prisma validate: OK.
- Prisma migrate status: 26 migraciones aplicadas, schema al dia.
- Backend lint: OK.
- Backend build: OK.
- `db:check`: OK.
- `test:regression`: `162/162` passed.
- `test:qa`: regression `162/162` passed y config safety `5/5` passed.
- Frontend lint: OK.
- Frontend build: OK; mantiene warning conocido de Vite por chunk mayor a 500 kB.
- QA HTTP integrado:
  - Producto con control de stock creado; `PATCH /products/:id` rechaza `currentStock`.
  - `stock-in` y ajuste generan movimientos con `stockBefore`, `quantityDelta` y `stockAfter`.
  - Cotizacion con `PRODUCT` y cotizacion mixta `PRODUCT`/`SERVICE`/`MANUAL` no mueven stock.
  - PDF/listado de documentos de cotizacion no expone `storageKey`, `passwordHash`, JWT ni snapshot.
  - Venta `PENDING` no mueve stock; confirmacion crea `SALE_OUT` y descuenta stock.
  - Pago queda asociado a caja abierta y saldo se deriva correctamente.
  - Caja diaria abre como `ADMIN`, bloquea apertura/mutacion por `STAFF`, reporta pagos/movimientos, exige nota si hay diferencia y bloquea movimientos/anulacion de pago despues del cierre.
  - Producto usado en atencion crea `WORK_SESSION_USE`; atencion terminal bloquea nuevas lineas; venta desde atencion conserva `ALREADY_MOVED` y no descuenta dos veces.
  - Auditoria visible revisada sin secretos, `storageKey`, referencia completa de pago ni contenido clinico QA.
- QA navegador:
  - Login ADMIN OK.
  - Dashboard, Productos, Cotizaciones, Ventas, Caja y Atenciones cargan con API real.
  - Desktop sin alertas, errores/warnings de consola ni overflow horizontal global.
  - Viewport `390x760` sin alertas, errores/warnings de consola ni overflow horizontal global.
- Excel QA:
  - Revisado. No se agregaron casos H26.13 porque ya existe cobertura comercial amplia en `Hito 26 Ventas Pagos Caja` y caja backend en `Casos Manuales`.

## Problemas o dudas

- Se detecto y corrigio bug de build backend: con `incremental=true` heredado desde `tsconfig.json`, un `tsconfig.build.tsbuildinfo` viejo podia impedir regenerar `dist` tras limpiar la carpeta, aunque `npm.cmd run build` terminara OK.
- Para QA navegador en puerto `5177`, fue necesario levantar backend temporal con `CORS_ORIGINS=http://127.0.0.1:5177,http://localhost:5177`; sin ese origen, el frontend mostraba API no disponible.
- La base local conserva datos historicos de QA, incluyendo cajas cerradas y registros H26.13; no se borraron porque ventas, pagos y cajas son historicos/terminales.
- Frontend build mantiene el warning conocido de chunk Vite mayor a 500 kB.

## Commit sugerido

`fix: stabilize commercial flow integration`
