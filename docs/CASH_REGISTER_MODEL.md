# Cash Register Model

## Objetivo

Este documento define el diseno tecnico de caja diaria. Desde Hito 26.11 el
backend MVP ya esta implementado en Prisma y NestJS. Desde Hito 26.12 existe
frontend MVP en `/cash-register`. Pasarelas, SII, documentos tributarios y
multi-caja siguen fuera de alcance.

Desde Hito 26.13, caja diaria quedo validada dentro del flujo comercial global:
apertura como `ADMIN`, asociacion de pagos a caja abierta, reporte por metodo,
movimientos administrativos, cierre con nota obligatoria ante diferencia,
bloqueos de caja cerrada, permisos `STAFF` y frontend responsive.

La caja diaria no reemplaza ventas ni pagos. Su responsabilidad es agrupar la
operacion financiera de un turno: pagos recibidos, movimientos administrativos,
apertura, cierre, conteo real y diferencia.

## Principios

- `Sale` registra el cargo comercial interno.
- `Payment` registra dinero recibido contra una venta.
- `CashSession` agrupa pagos y movimientos de un turno de caja.
- `CashMovement` registra ingresos o egresos administrativos no asociados a una
  venta.
- Caja no modifica inventario, no confirma ventas y no emite documentos
  tributarios.
- Ventas, pagos, sesiones de caja y movimientos no se borran; se anulan o
  cierran con actor, fecha y motivo cuando corresponde.
- La auditoria guarda IDs, estados, montos, metodos y flags seguros, sin notas
  completas ni datos sensibles de medios de pago.

## Conceptos

| Concepto | Definicion |
| --- | --- |
| `CashSession` / Caja diaria | Turno de caja abierto y cerrado por usuarios internos. Agrupa pagos y movimientos administrativos de un periodo operativo. |
| `CashMovement` / Movimiento administrativo | Ingreso o egreso manual dentro de una caja abierta, como retiro, gasto menor o correccion administrativa. |
| Relacion con `Payment` | `Payment.cashSessionId?` existe desde Hito 26.11. Los pagos del turno quedan asociados a la caja vigente al momento de registrarse. |
| Usuario que abre | `openedById`, derivado desde el JWT; nunca viene del cliente. |
| Usuario que cierra | `closedById`, derivado desde el JWT al cerrar. |
| Monto inicial | `openingFloatCents`; efectivo fisico inicial declarado al abrir. |
| Monto esperado | `expectedCashCents`; calculado por backend al cierre. |
| Monto contado | `countedCashCents`; efectivo real ingresado por el usuario al cierre. |
| Diferencia | `differenceCents = countedCashCents - expectedCashCents`. |
| Estado | `OPEN` o `CLOSED` en MVP. |

## Estados

```text
OPEN
CLOSED
```

`CANCELLED` queda descartado para el primer MVP. Si una apertura fue errada, el
flujo recomendado es cerrar con observacion y diferencia documentada, o agregar
una anulacion administrativa en un hito posterior con permisos y auditoria
propios.

Reglas:

- MVP usa una sola caja abierta por negocio.
- No se implementa multi-local, multi-caja ni caja por usuario en este hito.
- La restriccion practica debe ser: no puede existir mas de una `CashSession`
  con `status=OPEN`. Hito 26.11 la implementa con transaccion `Serializable`
  al abrir y un indice unico parcial PostgreSQL en migracion SQL manual,
  porque Prisma no expresa indices parciales en el schema.
- La decision reduce ambiguedad para pagos actuales, dashboard y cierre diario.
- Una caja cerrada es terminal: no recibe pagos, movimientos ni ediciones.

## Pagos y caja

Decision MVP:

- `CASH` requiere caja abierta y queda asociado a `cashSessionId`.
- `CARD`, `BANK_TRANSFER` y `OTHER` tambien se asocian a la caja abierta si
  existe para permitir reporte diario por metodo.
- Solo `CASH` afecta el efectivo fisico esperado.
- `CARD`, `BANK_TRANSFER` y `OTHER` aparecen en el resumen y reporte, pero no
  aumentan `expectedCashCents`.
- Si no hay caja abierta, bloquear todos los pagos en MVP con mensaje claro.

Razon:

- Bloquear todos los pagos mantiene un cierre simple y trazable.
- Evita pagos huerfanos que despues deban reasignarse manualmente.
- Permite que el dashboard diario cuadre ventas, pagos y caja sin conciliacion
  parcial desde el primer hito.

Cambio futuro necesario en `Payment`:

```prisma
cashSessionId String?
cashSession   CashSession? @relation(fields: [cashSessionId], references: [id], onDelete: Restrict)

@@index([cashSessionId, receivedAt])
```

`Payment` sigue siendo la fuente del pago recibido. `CashSession` solo lo
agrupa para cierre y reporte.

## Movimientos administrativos

Tipos MVP:

```text
ADMIN_IN
ADMIN_OUT
PETTY_CASH_EXPENSE
ADMIN_CORRECTION_IN
ADMIN_CORRECTION_OUT
```

Campos recomendados:

| Campo | Regla |
| --- | --- |
| `amountCents` | Entero positivo. El signo se deriva del tipo. |
| `type` | Enum cerrado. |
| `reason` | Motivo corto obligatorio o codigo controlado. |
| `notes` | Observacion opcional acotada; no copiar a auditoria completa. |
| `createdById` | Usuario autenticado. |
| `occurredAt` | Fecha/hora del movimiento; por defecto `now()`. |
| `voidedAt` / `voidedById` / `voidReason` | Anulacion logica del movimiento, solo `ADMIN`. |

Impacto en efectivo esperado:

- `ADMIN_IN` suma.
- `ADMIN_OUT` resta.
- `PETTY_CASH_EXPENSE` resta.
- `ADMIN_CORRECTION_IN` suma.
- `ADMIN_CORRECTION_OUT` resta.
- Hito 26.11 usa tipos separados para evitar ambiguedad de direccion.

## Calculo de cierre

El backend calcula al momento de cierre:

```text
openingFloatCents
+ active CASH payments linked to session
+ active administrative cash movements that sum
- active administrative cash movements that subtract
= expectedCashCents

countedCashCents - expectedCashCents = differenceCents
```

Reglas:

- Pagos anulados antes del cierre no cuentan.
- Movimientos administrativos anulados antes del cierre no cuentan.
- `CARD`, `BANK_TRANSFER` y `OTHER` se reportan por metodo, pero no alteran
  `expectedCashCents`.
- Cierre exige `countedCashCents` entero no negativo.
- Si `differenceCents != 0`, exigir `closingNote` corta.
- Cerrar una caja cambia `status` a `CLOSED`, guarda `closedAt`, `closedById`,
  `expectedCashCents`, `countedCashCents` y `differenceCents`.
- No editar caja cerrada.

Anulaciones despues del cierre:

- MVP recomendado: bloquear anulacion de pagos vinculados a caja cerrada.
- Si el negocio necesita corregir despues, registrar ajuste en una caja futura
  con referencia al pago original, no reabrir ni recalcular la caja cerrada.
- Esta regla preserva historial inmutable y evita que reportes diarios cambien
  retroactivamente.

## Seguridad y permisos

Permisos MVP:

- `ADMIN` puede abrir caja, cerrar caja, crear movimientos administrativos y
  anular movimientos.
- `STAFF` puede registrar pagos solo si existe caja abierta y la venta es
  accesible segun reglas actuales de pagos.
- `STAFF` puede consultar caja actual si necesita saber si puede cobrar.
- No agregar rol `CASHIER` todavia; documentarlo como posible rol futuro cuando
  existan permisos finos.

Validaciones:

- El actor se deriva del JWT.
- No aceptar `openedById`, `closedById`, `createdById`, `expectedCashCents` ni
  `differenceCents` desde el cliente.
- Bloquear doble caja abierta de forma transaccional.
- Usar transacciones `Serializable` al abrir, cerrar, asociar pagos y anular
  movimientos.
- No guardar datos sensibles de tarjeta ni respuestas de pasarela.

## Auditoria

Eventos recomendados:

```text
cash_session.opened
cash_session.closed
cash_movement.created
cash_movement.voided
payment.linked_to_cash_session
```

Metadata segura:

- `cashSessionId`, `cashMovementId`, `paymentId`, `saleId`, `saleNumber`.
- `status`, `previousStatus`, `newStatus`.
- `openingFloatCents`, `expectedCashCents`, `countedCashCents`,
  `differenceCents`.
- `amountCents`, `method`, `movementType`.
- flags `hasOpeningNote`, `hasClosingNote`, `hasReason`, `hasNotes`.

No guardar:

- notas completas, observaciones completas o motivos completos;
- referencias completas de pago;
- datos de tarjeta, tokens, respuestas de pasarela;
- contenido clinico;
- JWT, `passwordHash`, `storageKey` o secretos.

## Endpoints implementados en Hito 26.11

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

Notas:

- `GET /cash-sessions/current` devuelve la caja `OPEN` o `null`.
- `POST /cash-sessions/open` recibe monto inicial y nota opcional.
- `POST /cash-sessions/:id/close` recibe efectivo contado y nota opcional.
- `GET /cash-sessions/:id/report` devuelve resumen por metodo, efectivo
  esperado, efectivo contado, diferencia, movimientos y pagos asociados.

## Frontend MVP implementado en Hito 26.12

`/cash-register` expone caja diaria sobre los endpoints de Hito 26.11.

Incluye:

- estado actual con mensaje "No hay caja abierta";
- apertura de caja como `ADMIN` con fondo inicial y observacion opcional;
- vista de caja `OPEN` con apertura, usuario/ID, fondo inicial, efectivo
  esperado, pagos por metodo y movimientos administrativos;
- registro de movimientos administrativos como `ADMIN`;
- anulacion de movimientos activos como `ADMIN`, con motivo obligatorio y solo
  mientras la caja sigue abierta;
- cierre con efectivo contado, diferencia previsualizada y nota obligatoria si
  existe diferencia;
- reporte cerrado con acciones bloqueadas;
- historial corto de cajas con apertura, cierre, estado, esperado, contado y
  diferencia.

`STAFF` puede consultar caja y recibe mensajes claros cuando necesita que un
administrador abra o gestione caja. Las tablas acotan notas largas y el reporte
no muestra referencias completas de pagos.

## QA global Hito 26.13

- Backend y frontend pasaron `test:qa`: regression `162/162` y config safety
  `5/5`.
- QA HTTP temporal confirmo apertura de caja, bloqueo de doble apertura por
  permisos/estado, pago `CASH` asociado a la caja abierta, movimiento
  `ADMIN_IN`, reporte con `currentExpectedCashCents`, cierre con
  `expectedCashCents`, bloqueo de cierre con diferencia sin nota, bloqueo de
  movimientos sobre caja cerrada y bloqueo de anulacion de pago vinculado a
  caja cerrada.
- QA navegador confirmo `/cash-register` con login `ADMIN`, historial/reporte,
  estado sin caja abierta, desktop y `390x760` sin errores de consola ni
  overflow horizontal global.

## Pantallas futuras

Las siguientes mejoras quedan como trabajo futuro sobre la base ya disponible.

### Caja actual

- Estado `OPEN`/sin caja abierta.
- Usuario y hora de apertura.
- Efectivo inicial.
- Efectivo esperado actual.
- Pagos por metodo.
- Movimientos administrativos.
- Acciones segun rol.

### Abrir caja

- Monto inicial obligatorio.
- Observacion opcional.
- Bloqueo claro si ya existe caja abierta.

### Cierre de caja

- Resumen de efectivo esperado.
- Pagos por metodo.
- Movimientos activos y anulados.
- Campo de efectivo contado.
- Diferencia calculada antes de confirmar.
- Observacion obligatoria si hay diferencia.

### Historial de cajas

- Fecha de apertura/cierre.
- Usuarios de apertura/cierre.
- Estado.
- Monto esperado, contado y diferencia.
- Filtro por fecha y estado.

### Reporte de caja

- Totales por metodo.
- Efectivo inicial, entradas, salidas, pagos efectivo y diferencia.
- Lista de pagos vinculados.
- Lista de movimientos administrativos.
- Anulaciones visibles.

## Dashboard y alertas

KPIs y alertas MVP:

- Caja abierta actual.
- Caja abierta desde un dia anterior.
- Diferencia distinta de cero en ultimo cierre.
- Ventas del dia.
- Pagos recibidos del dia.
- Pagos por metodo.
- Efectivo esperado actual.
- Cantidad y monto de pagos anulados.

Alertas:

- No hay caja abierta al intentar cobrar.
- Existe caja abierta antigua sin cierre.
- Ultimo cierre tuvo diferencia.
- Movimiento administrativo anulado recientemente.

## Comparacion practica con POS pequenos

El flujo sigue la practica comun de POS y sistemas de gestion pequenos:

- apertura con fondo inicial;
- ventas y cobros durante el turno;
- entradas, retiros y gastos menores;
- cierre con conteo real;
- diferencia visible;
- historial cerrado que no se recalcula silenciosamente.

La simplificacion del MVP es intencional: una sola caja abierta por negocio,
sin multi-sucursal, sin conciliacion bancaria, sin pasarela y sin documentos
tributarios.

## Secuencia de implementacion recomendada

1. Agregar modelos y migracion `CashSession`, `CashMovement`, enums y
   `Payment.cashSessionId`.
2. Implementar backend de caja con transacciones, bloqueo de doble apertura y
   calculo de cierre.
3. Ajustar `PaymentsService` para exigir caja abierta y asociar pagos.
4. Agregar regresion automatizada para apertura, pago, movimiento, cierre,
   bloqueo doble, anulaciones y auditoria segura.
5. Implementar pantallas de caja actual, apertura, cierre, historial y reporte.
6. Agregar dashboard financiero basico.

## Fuera de alcance

- Multi-caja, multi-local o multiempresa.
- Rol `CASHIER`.
- Pasarelas de pago.
- Conciliacion bancaria automatica.
- Boletas, facturas, folios o SII.
- Reapertura de cajas cerradas.
- Recalculo retroactivo de cierres historicos.
