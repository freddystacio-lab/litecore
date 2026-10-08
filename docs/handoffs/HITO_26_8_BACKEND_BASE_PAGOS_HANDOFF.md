# Hito 26.8 - Backend base de Pagos

## Que hizo
- Se agrego el modelo backend `Payment` asociado a `Sale`, con monto, metodo, referencia opcional, notas opcionales, usuario receptor, fecha de recepcion y anulacion logica.
- Se agrego `PaymentMethod` con `CASH`, `CARD`, `BANK_TRANSFER` y `OTHER`.
- Se implementaron pagos internos sobre ventas existentes con saldo derivado desde pagos activos, sin cambiar inventario al registrar o anular pagos.
- Se agregaron endpoints backend para listar pagos, registrar pagos y anular pagos:
  - `GET /sales/:id/payments`
  - `POST /sales/:id/payments`
  - `POST /payments/:id/void`
- Se agregaron reglas de negocio para evitar sobrepagos, bloquear pagos en ventas `DRAFT`, `CANCELLED` y `VOIDED`, permitir pagos en `PENDING` y `CONFIRMED`, y restringir anulacion a `ADMIN`.
- Se agrego control para que `STAFF` solo registre pagos en ventas propias o vinculadas a una `WorkSession` asignada.
- Se agrego validacion para no aceptar datos de tarjeta completos en referencias de pagos `CARD`.
- Se agrego auditoria segura en `SystemEvent` y `ActivityLog` para `payment.created` y `payment.voided`, sin guardar referencias ni notas completas en metadata.
- Se extendieron respuestas de ventas con `paidCents`, `balanceCents`, `paymentCount` y `hasVoidedPayments`.
- Se actualizo la suite de regresion con casos PAY-001 a PAY-009.
- Se actualizo `docs/VetLite_QA_Test_Cases.xlsx` con casos manuales H26.8-001 a H26.8-008.
- Se actualizaron documentos de estado, roadmap, modelo de dominio, seguridad y arquitectura para reflejar pagos internos implementados y caja diaria como trabajo futuro.

## Archivos modificados
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260701212437_add_payments_backend/migration.sql`
- `backend/src/app.module.ts`
- `backend/src/sales/sales.module.ts`
- `backend/src/sales/sales.controller.ts`
- `backend/src/sales/sales.service.ts`
- `backend/src/sales/dto/sale-response.dto.ts`
- `backend/src/payments/payments.module.ts`
- `backend/src/payments/payments.controller.ts`
- `backend/src/payments/payments.service.ts`
- `backend/src/payments/dto/create-payment.dto.ts`
- `backend/src/payments/dto/payment-id-param.dto.ts`
- `backend/src/payments/dto/payment-response.dto.ts`
- `backend/scripts/regression-suite.ts`
- `docs/VetLite_QA_Test_Cases.xlsx`
- `README.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_8_BACKEND_BASE_PAGOS_HANDOFF.md`

## Comandos ejecutados
- `npx.cmd prisma format`
- `npx.cmd prisma validate`
- `npm.cmd run prisma:migrate -- --name add_payments_backend`
- `npm.cmd run prisma:generate`
- `npx.cmd prisma migrate status`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- QA HTTP minima con API temporal en `PORT=3102`, autenticacion real, venta manual confirmada, pagos parciales, bloqueo de sobrepago, listado de pagos, anulacion y verificacion de saldo derivado.

## Resultados/pruebas
- `prisma format`: OK.
- `prisma validate`: OK.
- `prisma migrate`: OK, migracion `20260701212437_add_payments_backend` aplicada.
- `prisma generate`: OK.
- `prisma migrate status`: OK, base al dia.
- `backend lint`: OK.
- `backend build`: OK.
- `db:check`: OK.
- `test:regression`: OK, `147/147 passed`.
- `test:qa`: OK, incluye frontend lint/build, regresion y config safety.
- `frontend lint`: OK.
- `frontend build`: OK, con warning conocido de Vite por chunk grande.
- QA HTTP minima: OK. Registro de pago parcial y pago restante, sobrepago bloqueado con `PAYMENT_OVERPAYMENT`, listado con 2 pagos, anulacion por `ADMIN`, saldo recalculado y sin movimientos de inventario nuevos.
- Excel QA: hoja `Hito 26 Ventas Pagos Caja` actualizada y verificada sin errores de formulas detectados.

## Problemas o dudas
- No se implemento frontend de pagos/cobro.
- No se implemento caja diaria.
- No se implementaron pasarelas, tarjetas reales, boletas/facturas ni integracion SII.
- `frontend build` mantiene el warning conocido de Vite por chunk mayor a 500 kB.
- El pago con metodo `CARD` solo representa registro interno seguro; no procesa tarjetas ni almacena datos sensibles.

## Commit sugerido
`feat: add payments backend foundation`
