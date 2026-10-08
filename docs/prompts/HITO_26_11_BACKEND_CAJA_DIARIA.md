# Hito 26.11 - Backend de Caja diaria

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa el backend MVP de caja diaria segun
`docs/CASH_REGISTER_MODEL.md`.

Este hito SI puede modificar Prisma, crear migracion y ajustar `PaymentsService`
para exigir caja abierta al registrar pagos. No implementes frontend de caja,
pasarelas, SII, documentos tributarios ni multi-caja.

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
Test-Path docs/CASH_REGISTER_MODEL.md
Test-Path backend/src/payments/payments.service.ts
Test-Path backend/prisma/schema.prisma
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa
ruta. No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/DOMAIN_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/ROADMAP.md`
- `backend/prisma/schema.prisma`
- `backend/src/payments/payments.service.ts`
- `backend/src/payments/dto/payment-response.dto.ts`
- `backend/src/sales/sales.service.ts`
- `backend/scripts/regression-suite.ts`

## Contexto actual

Ya existe:

- `Sale` y `SaleItem`.
- `Payment` con metodos `CASH`, `CARD`, `BANK_TRANSFER`, `OTHER`.
- Frontend de ventas/pagos.
- Caja diaria solo esta diseñada en `docs/CASH_REGISTER_MODEL.md`.

Este hito implementa backend de caja diaria MVP:

- una sola caja abierta por negocio;
- pagos requieren caja abierta;
- pagos quedan asociados a caja vigente;
- `CASH` afecta efectivo esperado;
- otros metodos se reportan, pero no suman efectivo fisico;
- cierre terminal con diferencia calculada.

## Modelo Prisma requerido

Agregar enums:

```text
CashSessionStatus: OPEN, CLOSED
CashMovementType: ADMIN_IN, ADMIN_OUT, PETTY_CASH_EXPENSE, ADMIN_CORRECTION_IN, ADMIN_CORRECTION_OUT
```

Usar tipos separados `ADMIN_CORRECTION_IN` y `ADMIN_CORRECTION_OUT` para evitar
ambiguedad de direccion.

Agregar modelo `CashSession`:

- `id`
- `status`
- `openingFloatCents`
- `openedAt`
- `openedById`
- `openingNote?`
- `closedAt?`
- `closedById?`
- `closingNote?`
- `expectedCashCents?`
- `countedCashCents?`
- `differenceCents?`
- `createdAt`
- `updatedAt`

Agregar modelo `CashMovement`:

- `id`
- `cashSessionId`
- `type`
- `amountCents`
- `reason`
- `notes?`
- `occurredAt`
- `createdById`
- `voidedAt?`
- `voidedById?`
- `voidReason?`
- `createdAt`
- `updatedAt`

Agregar a `Payment`:

- `cashSessionId?`
- relacion opcional a `CashSession`
- indice `[cashSessionId, receivedAt]`

Relaciones con `User`:

- `openedBy`
- `closedBy?`
- `createdBy` en movimiento
- `voidedBy?` en movimiento

## Restriccion de una caja abierta

Implementar una proteccion real a nivel DB o transaccional.

Preferencia:

- indice unico parcial PostgreSQL sobre `CashSession(status)` donde
  `status='OPEN'`, o equivalente seguro en migracion SQL manual;
- y ademas transaccion `Serializable` en apertura.

Documentar la decision si Prisma no expresa el indice parcial directamente.

## API requerida

Crear modulo backend `cash-sessions`.

Endpoints:

```text
GET /cash-sessions/current
GET /cash-sessions
GET /cash-sessions/:id
POST /cash-sessions/open
POST /cash-sessions/:id/close
POST /cash-sessions/:id/movements
POST /cash-movements/:id/void
GET /cash-sessions/:id/report
```

Si necesitas separar `cash-movements` en modulo pequeño, hazlo, pero no
sobrediseñes.

## Reglas de permisos

- `ADMIN`:
  - abrir caja;
  - cerrar caja;
  - crear movimientos administrativos;
  - anular movimientos administrativos;
  - listar/ver/reportar cajas.
- `STAFF`:
  - puede consultar caja actual;
  - puede listar/ver caja si es necesario para operar;
  - no puede abrir/cerrar/anular movimientos en MVP.

No crear rol nuevo `CASHIER`.

## Reglas de negocio

### Abrir caja

- Requiere actor autenticado.
- Solo `ADMIN`.
- `openingFloatCents` entero no negativo.
- `openingNote` opcional acotada.
- Bloquear si ya existe caja `OPEN`.
- Derivar `openedById` y `openedAt` en backend.
- Registrar auditoria segura `cash_session.opened`.

### Pago con caja

Ajustar `PaymentsService.createForSale`:

- buscar caja `OPEN` dentro de la misma transaccion;
- si no existe, bloquear con codigo claro, por ejemplo
  `CASH_SESSION_REQUIRED`;
- asociar `Payment.cashSessionId` a la caja abierta;
- para todos los metodos se guarda `cashSessionId`;
- solo `CASH` cuenta para efectivo esperado;
- registrar evento seguro `payment.linked_to_cash_session` o incluir ese dato
  en `payment.created`, segun patron local, sin duplicar ruido excesivo.

Importante: pagos ya existentes antes de este hito pueden tener
`cashSessionId=null`; no hacer backfill en este hito salvo que sea necesario
para tests. Documentar compatibilidad historica.

### Crear movimiento administrativo

- Solo `ADMIN`.
- Caja debe estar `OPEN`.
- `amountCents` entero positivo.
- `reason` obligatorio acotado.
- `notes` opcional acotado.
- Derivar usuario y fecha por backend.
- Registrar `cash_movement.created`.

### Anular movimiento

- Solo `ADMIN`.
- Movimiento debe existir.
- Caja debe estar `OPEN`.
- Movimiento no debe estar anulado.
- Motivo obligatorio acotado.
- No borrar movimiento.
- Registrar `cash_movement.voided`.

### Cerrar caja

- Solo `ADMIN`.
- Caja debe estar `OPEN`.
- `countedCashCents` entero no negativo.
- Calcular:

```text
expectedCashCents =
openingFloatCents
+ pagos CASH activos vinculados a la caja
+ movimientos activos que suman
- movimientos activos que restan
```

- `CARD`, `BANK_TRANSFER` y `OTHER` deben aparecer en reportes por metodo, pero
  no suman efectivo esperado.
- `differenceCents = countedCashCents - expectedCashCents`.
- Si diferencia distinta de cero, exigir `closingNote`.
- Guardar `closedAt`, `closedById`, `expectedCashCents`, `countedCashCents`,
  `differenceCents`, `status=CLOSED`.
- Registrar `cash_session.closed`.

### Caja cerrada

- No aceptar pagos nuevos contra una caja cerrada.
- No aceptar movimientos nuevos.
- No aceptar anulacion de movimientos.
- Bloquear anulacion de pagos vinculados a caja cerrada para preservar cierre
  historico, con codigo claro `PAYMENT_CASH_SESSION_CLOSED` o equivalente.

## Respuestas esperadas

Crear DTOs seguros:

- `CashSessionSummaryResponseDto`
- `CashSessionDetailResponseDto`
- `CashMovementResponseDto`
- `CashSessionReportResponseDto`

No exponer notas completas en listados si no hace falta. En detalle/report puede
exponerse observacion interna si ya esta protegida por auth/roles, pero auditoria
no debe copiar texto completo.

Report debe incluir:

- totals by payment method;
- active/voided movement totals;
- expected/count/difference;
- pagos asociados de forma resumida;
- movimientos asociados.

## Auditoria segura

Registrar en `SystemEvent` y `ActivityLog` cuando aplique:

- `cash_session.opened`
- `cash_session.closed`
- `cash_movement.created`
- `cash_movement.voided`
- `payment.linked_to_cash_session` si se implementa separado.

Metadata permitida:

- IDs;
- montos;
- status;
- metodo;
- tipo de movimiento;
- flags `hasOpeningNote`, `hasClosingNote`, `hasReason`, `hasNotes`;
- diferencia.

No guardar:

- notas completas;
- referencias completas de pago;
- datos de tarjeta;
- tokens/secretos/passwordHash/storageKey.

## Regression suite

Agregar casos `CASH-*` para cubrir:

- abrir caja OK;
- bloquear segunda caja abierta;
- caja actual;
- pago sin caja abierta bloqueado;
- pago con caja abierta asociado a `cashSessionId`;
- pago `CASH` suma efectivo esperado;
- pago `CARD`/`BANK_TRANSFER` no suma efectivo esperado, pero aparece en reporte;
- movimiento administrativo que suma;
- movimiento administrativo que resta;
- anular movimiento;
- cerrar caja con diferencia cero;
- exigir nota si hay diferencia;
- caja cerrada bloquea nuevos movimientos;
- caja cerrada bloquea anulacion de movimientos;
- caja cerrada bloquea anulacion de pago vinculado;
- permisos STAFF bloqueados para abrir/cerrar/movimientos;
- auditoria segura.

Actualizar conteo esperado de regression y docs.

## QA Excel

Actualizar:

- `docs/VetLite_QA_Test_Cases.xlsx`

Agregar casos H26.11:

- abrir caja;
- bloquear doble apertura;
- registrar pago efectivo con caja abierta;
- registrar transferencia con caja abierta;
- crear ingreso administrativo;
- crear egreso administrativo;
- cerrar caja;
- diferencia con nota obligatoria;
- bloquear pago sin caja;
- bloquear anulacion posterior a cierre.

## Verificaciones obligatorias

Prisma:

```powershell
npx.cmd prisma format
npx.cmd prisma validate
npm.cmd run prisma:migrate -- --name add_cash_register_backend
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

- abrir caja;
- crear venta confirmada;
- registrar pago `CASH`;
- registrar pago `BANK_TRANSFER`;
- crear movimiento `ADMIN_IN`;
- crear movimiento `PETTY_CASH_EXPENSE`;
- ver reporte;
- cerrar caja;
- comprobar diferencia;
- intentar pago nuevo sin caja abierta y recibir error claro;
- intentar anular pago vinculado a caja cerrada y recibir error claro.

Final:

```powershell
git diff --check
git status --short
```

## Reglas estrictas

- No implementar frontend de caja.
- No implementar pasarelas.
- No guardar datos de tarjeta.
- No implementar SII.
- No emitir boleta/factura.
- No tocar `.env`.
- No hacer commit.
- No hacer busquedas amplias fuera del workspace obligatorio.

## Documentacion a actualizar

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

## Criterios de exito

- Modelos y migracion de caja existen.
- Endpoints de caja funcionan.
- Pagos exigen caja abierta y se asocian.
- Reporte calcula efectivo esperado correctamente.
- Cierre terminal funciona.
- Permisos y auditoria segura.
- Regression/test:qa pasan.
- QA Excel actualizado.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_11_BACKEND_CAJA_DIARIA_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.11 - Backend de Caja diaria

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
`feat: add cash register backend foundation`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_11_BACKEND_CAJA_DIARIA_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
