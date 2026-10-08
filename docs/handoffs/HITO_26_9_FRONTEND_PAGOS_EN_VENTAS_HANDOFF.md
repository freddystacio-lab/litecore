# Hito 26.9 - Frontend de Pagos en Ventas

## Que hizo

- Se agrego UI de pagos internos en `/sales` usando el backend de Hito 26.8.
- El listado de ventas muestra saldo pendiente y estado financiero: `Sin pago`, `Pago parcial`, `Pagada` o `Con pagos anulados`.
- El detalle de venta muestra total, pagado, saldo pendiente, cantidad de pagos y listado de pagos activos/anulados.
- Se puede registrar pago total o abono en ventas `PENDING`/`CONFIRMED` con saldo pendiente.
- Se puede anular un pago activo como `ADMIN` con motivo obligatorio.
- La UI advierte que no procesa tarjetas ni emite documento tributario, bloquea numeros largos con apariencia de tarjeta para metodo `CARD` y mantiene caja diaria/pasarelas/SII fuera de alcance.

## Archivos modificados

- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/SalesPage.tsx`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/styles.css`
- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Comandos ejecutados

- `npm.cmd run lint` en `backend`
- `npm.cmd run build` en `backend`
- `npm.cmd run db:check` en `backend`
- `npm.cmd run test:regression` en `backend`
- `npm.cmd run test:qa` en `backend`
- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- QA browser local con backend `AUTH_ENABLED=1`, `PORT=3105` y frontend Vite `127.0.0.1:5176`.
- Revision final con `git diff --stat` y `git status --short`.

## Resultados/pruebas

- Backend lint/build/db:check OK.
- Backend regression OK: `147/147` pruebas pasadas.
- Backend QA OK: regression `147/147` y config safety `5/5`.
- Frontend lint OK.
- Frontend build OK; Vite mantiene la advertencia conocida de chunk mayor a 500 kB.
- Browser QA OK:
  - login ADMIN local;
  - `/sales` carga listado y detalle autenticado;
  - detalle muestra pagos/saldo y advertencia de alcance;
  - registro de abono parcial de `$5.000` actualiza listado y detalle;
  - anulacion ADMIN del pago con motivo obligatorio recalcula saldo a `$12.500`;
  - pago anulado queda visible como `Anulado` y sin accion.
- QA Excel actualizado con casos `H26.9-001` a `H26.9-008`.

## Problemas o dudas

- Sin bloqueos abiertos.
- En QA local, el backend temporal debe levantarse con `AUTH_ENABLED=1`; con el default `AUTH_ENABLED=0`, ventas llega sin actor y el servicio responde `AUTH_TOKEN_REQUIRED`.
- No se tocaron Prisma, migraciones, `.env`, caja diaria, pasarelas, tarjetas reales, boletas/facturas ni SII.

## Commit sugerido

`feat(frontend): add sale payments UI`
