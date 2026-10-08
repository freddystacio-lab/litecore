# Hito 26.11 - Backend de Caja diaria

## Que hizo
- Implemento backend MVP de caja diaria con `CashSession` y `CashMovement`.
- Agrego `Payment.cashSessionId?` y ajusto pagos para exigir caja `OPEN`.
- Agrego endpoints de caja actual, listado, detalle, apertura, cierre,
  movimientos, anulacion de movimientos y reporte.
- Implemento cierre terminal con `expectedCashCents`, `countedCashCents` y
  `differenceCents`.
- Bloquea movimientos/anulaciones sobre caja cerrada y anulacion de pagos
  vinculados a caja cerrada.
- Agrego auditoria segura para caja, movimientos y asociacion de pagos.
- Amplio regression suite con casos `CASH-*`.
- Actualizo documentacion y QA Excel con casos `H26.11-001` a `H26.11-010`.

## Archivos modificados
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260701232708_add_cash_register_backend/migration.sql`
- `backend/prisma/migrations/20260701232709_add_cash_session_open_unique/migration.sql`
- `backend/src/app.module.ts`
- `backend/src/cash-sessions/*`
- `backend/src/payments/payments.service.ts`
- `backend/src/payments/dto/payment-response.dto.ts`
- `backend/scripts/regression-suite.ts`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/DOMAIN_MODEL.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Comandos ejecutados
- `Get-Location`
- `Test-Path docs/CHAT_HANDOFF.md`
- `Test-Path docs/CASH_REGISTER_MODEL.md`
- `Test-Path backend/src/payments/payments.service.ts`
- `Test-Path backend/prisma/schema.prisma`
- `npx.cmd prisma format`
- `npx.cmd prisma validate`
- `npm.cmd run prisma:migrate -- --name add_cash_register_backend`
- `npx.cmd prisma migrate dev`
- `npm.cmd run prisma:generate`
- `npx.cmd prisma migrate status`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- `npm.cmd run lint` en `frontend`
- `npm.cmd run build` en `frontend`
- QA HTTP temporal con API en `127.0.0.1:3102`

## Resultados/pruebas
- Prisma format OK.
- Prisma validate OK.
- Migraciones aplicadas y `migrate status` OK.
- Backend lint OK.
- Backend build OK.
- `db:check` OK.
- `test:regression`: `162/162` passed.
- `test:qa`: regression `162/162` passed y config safety `5/5` passed.
- Frontend lint OK.
- Frontend build OK; mantiene warning conocido de chunk Vite mayor a 500 kB.
- QA HTTP minima OK: apertura, venta confirmada, pago `CASH`, pago
  `BANK_TRANSFER`, movimientos `ADMIN_IN` y `PETTY_CASH_EXPENSE`, reporte,
  cierre, bloqueo de pago sin caja abierta y bloqueo de anulacion de pago
  vinculado a caja cerrada.

## Problemas o dudas
- Prisma no expresa indices unicos parciales; por eso se agrego migracion SQL
  manual `20260701232709_add_cash_session_open_unique`.
- Pagos historicos anteriores a Hito 26.11 pueden conservar
  `cashSessionId=null`; no se hizo backfill.
- No se implemento frontend de caja, pasarelas, documentos tributarios, SII,
  multi-caja ni rol `CASHIER`.

## Commit sugerido
`feat: add cash register backend foundation`
