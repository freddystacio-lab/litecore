# Hito 26.8 - Backend base de Pagos

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa el backend base de pagos internos para
ventas. Este hito NO implementa caja diaria, pasarelas de pago, tarjetas,
boletas/facturas, SII ni frontend de pagos.

El objetivo es que una venta pueda tener pagos/abonos separados, saldo
pendiente calculado y anulacion controlada de pagos, manteniendo auditoria
segura.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Ni:

`C:\Users\jorge\OneDrive\Documentos\LitePage Flutter`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/CHAT_HANDOFF.md
Test-Path docs/SALES_PAYMENTS_CASH_MODEL.md
Test-Path backend/src/sales/sales.service.ts
Test-Path backend/prisma/schema.prisma
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa
ruta. No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/OPERATIONAL_LINKS_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/ROADMAP.md`
- `backend/prisma/schema.prisma`
- `backend/src/sales/sales.controller.ts`
- `backend/src/sales/sales.service.ts`
- `backend/src/sales/dto/sale-response.dto.ts`
- `backend/scripts/regression-suite.ts`
- `backend/src/system-events/system-events.service.ts`
- `backend/src/activity-logs/activity-logs.service.ts`

## Contexto actual

Ya existe:

- Backend de ventas `/sales`.
- Frontend MVP de ventas `/sales`.
- Stock se descuenta al confirmar venta (`SALE_OUT`) y se revierte al anular
  venta (`SALE_VOID`).
- No existen pagos/caja en Prisma ni API.

Este hito debe crear pagos como capa separada de ventas.

## Objetivo funcional

Permitir:

- registrar pago/abono contra una venta;
- listar pagos de una venta;
- ver resumen seguro de pago en la venta;
- anular un pago;
- calcular saldo pagado/pendiente;
- auditar `payment.created` y `payment.voided` sin datos sensibles.

## Decisiones MVP

### Estados de venta

Permitir pagos para ventas:

- `PENDING`
- `CONFIRMED`

Bloquear pagos para:

- `DRAFT`
- `CANCELLED`
- `VOIDED`

Razon: un borrador aun no es una obligacion comercial clara; una venta
cancelada/anulada no debe recibir pagos.

### Sobrepago

No permitir sobrepago.

Si la suma de pagos activos + nuevo pago supera `Sale.totalCents`, responder
con `409 PAYMENT_OVERPAYMENT` o codigo equivalente claro.

### Metodos de pago MVP

Crear enum o valores controlados para:

- `CASH`
- `CARD`
- `BANK_TRANSFER`
- `OTHER`

No guardar datos de tarjeta. Si se necesita referencia, usar campo opcional
`reference` acotado y tratado como dato no sensible, por ejemplo numero de
operacion, pero nunca PAN/tarjeta completa.

### Caja diaria

No implementar `CashSession` todavia.

Dejar `cashSessionId` fuera o nullable/futuro si el diseño lo amerita, pero no
crear flujo de caja en este hito si infla el alcance.

## Modelo Prisma sugerido

Agregar `Payment` con campos aproximados:

- `id`
- `saleId`
- `amountCents`
- `method`
- `reference` opcional
- `notes` opcional
- `receivedAt`
- `receivedById`
- `voidedAt` opcional
- `voidedById` opcional
- `voidReason` opcional
- `createdAt`
- `updatedAt`

Relaciones:

- `Payment.sale -> Sale`
- `Payment.receivedBy -> User`
- `Payment.voidedBy -> User?`

Indices:

- `saleId, receivedAt`
- `receivedById, receivedAt`
- `voidedAt`

Si agregas enum `PaymentMethod`, actualizar seed/regression si aplica.

## API requerida

Implementar endpoints:

```text
GET /sales/:id/payments
POST /sales/:id/payments
POST /payments/:id/void
```

Opcional si queda simple:

```text
GET /payments/:id
```

### Permisos

- `ADMIN`: puede registrar y anular pagos.
- `STAFF`: puede registrar pagos de ventas propias o asociadas a una
  `WorkSession` asignada, siguiendo el patron de ventas.
- Anulacion de pago:
  - recomendado MVP: `ADMIN` solamente.

### DTO de crear pago

Campos:

- `amountCents` obligatorio, entero positivo;
- `method` obligatorio;
- `receivedAt` opcional, fecha valida;
- `reference` opcional, largo acotado;
- `notes` opcional, largo acotado.

### DTO de anular pago

Campos:

- `reason` obligatorio, largo acotado.

### Respuestas

No exponer datos sensibles ni metadata tecnica.

`SaleDetailResponseDto` deberia incluir resumen:

- `paidCents`
- `balanceCents`
- `paymentCount`
- `hasVoidedPayments`

Opcionalmente incluir pagos activos/anulados en detalle si es seguro y simple.
Si no, mantener pagos por endpoint `/sales/:id/payments`.

## Auditoria

Registrar:

- `payment.created`
- `payment.voided`

En `SystemEvent` y/o `ActivityLog` segun patron local.

Metadata segura:

- `saleId`
- `saleNumber`
- `paymentId`
- `amountCents`
- `method`
- `hasReference`
- `hasNotes`
- `previousPaidCents`
- `newPaidCents`
- `balanceCents`

No guardar:

- notas completas;
- referencia completa si puede ser sensible;
- datos de tarjeta;
- snapshots completos;
- password/token/storageKey.

## Reglas de negocio

- Pago activo = `voidedAt IS NULL`.
- `paidCents` suma solo pagos activos.
- Pago anulado no se borra.
- Anular pago recalcula saldo por suma de pagos activos.
- No permitir monto cero o negativo.
- No permitir pago a venta inexistente.
- No permitir pago a venta `DRAFT`, `CANCELLED` o `VOIDED`.
- No permitir sobrepago.
- No tocar stock.
- No cambiar estado de venta automaticamente a otro estado salvo que ya exista
  una regla clara. Para MVP, solo calcular `paidCents`/`balanceCents`.

## Regression suite

Agregar casos `PAY-*` o continuar numeracion existente para cubrir:

- pago exitoso de venta confirmada;
- pago parcial;
- bloqueo de sobrepago;
- bloqueo de pago en DRAFT;
- bloqueo de pago en CANCELLED/VOIDED;
- listado de pagos;
- anulacion de pago por ADMIN;
- bloqueo de anulacion por STAFF;
- pago anulado no suma en `paidCents`;
- auditoria segura sin notas/referencia completa.

Actualizar conteo esperado en docs.

## QA Excel

Actualizar:

- `docs/VetLite_QA_Test_Cases.xlsx`

Agregar casos de Hito 26.8 en la hoja de Ventas/Pagos/Caja:

- registrar pago total;
- registrar abono;
- bloqueo de sobrepago;
- anular pago;
- saldo pendiente;
- pago en venta no permitida;
- permisos ADMIN/STAFF;
- auditoria segura.

Si no puedes renderizar visualmente el Excel, actualizalo estructuralmente y
documenta como lo validaste.

## Verificaciones obligatorias

Prisma:

```powershell
npx.cmd prisma format
npx.cmd prisma validate
npm.cmd run prisma:migrate -- --name add_payments_backend
npm.cmd run prisma:generate
npx.cmd prisma migrate status
```

Backend:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

Frontend:

```powershell
npm.cmd run lint
npm.cmd run build
```

QA HTTP minima:

- crear o reutilizar venta confirmada;
- registrar pago parcial;
- registrar pago restante;
- intentar sobrepago y recibir 409;
- listar pagos;
- anular un pago;
- confirmar que saldo se recalcula;
- confirmar que no se crean movimientos de inventario.

Final:

```powershell
git diff --check
git status --short
```

## Reglas estrictas

- No implementar frontend de pagos.
- No implementar caja diaria.
- No implementar pasarela.
- No guardar datos de tarjeta.
- No implementar SII.
- No modificar `.env`.
- No hacer commit.
- No hacer busquedas amplias fuera del workspace obligatorio.

## Documentacion a actualizar

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Criterios de exito

- Modelo `Payment` y migracion existen.
- Endpoints de pagos funcionan.
- Saldo pagado/pendiente se calcula desde pagos activos.
- Sobrepago bloqueado.
- Anulacion controlada funciona.
- Auditoria segura.
- Regression/test:qa pasan.
- QA Excel actualizado.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_8_BACKEND_BASE_PAGOS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.8 - Backend base de Pagos

## Que hizo
- ...

## Archivos modificados
- ...

## Comandos ejecutados
- ...

## Resultados/pruebas
- ...

## Problemas o dudas
- ...

## Commit sugerido
`feat: add payments backend foundation`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_8_BACKEND_BASE_PAGOS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
