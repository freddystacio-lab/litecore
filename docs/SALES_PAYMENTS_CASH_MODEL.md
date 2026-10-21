# Sales, Payments and Cash Model

## Objetivo

Este documento nacio como diseno tecnico de Ventas, Pagos y Caja para Hito
26.0. Desde Hito 26.1 tambien registra la implementacion backend base de
ventas internas. Desde Hito 26.8 registra la implementacion backend base de
pagos/abonos internos contra ventas. Desde Hito 26.9 registra la UI de
pagos/abonos en `/sales`. Desde Hito 26.10 el diseno especifico de caja diaria
vive en `docs/CASH_REGISTER_MODEL.md`. Desde Hito 26.11 el backend MVP de caja
diaria esta implementado en Prisma/NestJS; frontend de caja, comprobantes
tributarios, SII y pasarelas de pago siguen fuera de alcance.

Desde Hito 26.12, `/cash-register` implementa la UI MVP de caja diaria:
apertura, estado, movimientos administrativos, anulacion, cierre, reporte e
historial corto sobre el backend Hito 26.11.

Desde Hito 26.13, el flujo comercial MVP quedo validado de punta a punta con
QA automatizado, API temporal y navegador: inventario, cotizaciones, ventas,
pagos, caja diaria y atenciones mantienen el contrato esperado. Se corrigio
solo un problema acotado de build backend (`tsconfig.build.json` sin
`incremental`) para asegurar que `dist` se regenere correctamente antes de
levantar runtime QA o produccion local.

La meta es sumar una capa comercial interna reusable para VetLite y otros
productos Lite: veterinaria, minimarket, tienda pequena, servicios
profesionales, tatuador, dentista, peluqueria y taller.

El MVP no integra pasarelas de pago, boletas, facturas, SII ni documentos
tributarios. Los comprobantes iniciales deben ser internos y no tributarios.

## Principios

- Una venta representa el cargo comercial interno. Puede nacer directa, desde
  cotizacion aceptada o desde una atencion completada.
- Los items de venta guardan snapshots historicos propios. No recalculan desde
  `QuoteItem`, `WorkSessionService`, `WorkSessionProduct`, `Service` o
  `Product` despues de creada.
- El stock se mueve al confirmar la venta, no al registrar pago.
- Los pagos viven separados de la venta para soportar abonos, saldo pendiente,
  anulaciones de pago y caja diaria.
- Caja agrupa pagos y movimientos administrativos; no es el origen de verdad de
  stock ni reemplaza la venta.
- Ventas, pagos y movimientos de caja no se borran. Se anulan con motivo,
  actor, fecha y reversa cuando corresponda.
- Auditoria y actividad visible guardan IDs, estados, totales, conteos y flags
  seguros; no guardan notas completas, datos sensibles ni datos de tarjetas.

## Conceptos centrales

| Concepto | Definicion |
| --- | --- |
| `Sale` / Venta | Registro comercial interno implementado en Hito 26.1. Guarda numero, estado operativo, cliente/sujeto opcionales, origen opcional, snapshots, totales y fechas de confirmacion/anulacion. |
| `SaleItem` / Item de venta | Linea historica implementada en Hito 26.1. Puede ser `SERVICE`, `PRODUCT` o `MANUAL`, con snapshots de descripcion, cantidad, precio, total y manejo de stock. |
| `Payment` / Pago | Registro de dinero recibido contra una venta. Permite pago total o parcial y anulacion controlada. Desde Hito 26.11 exige caja abierta y guarda `cashSessionId`. No modifica stock. |
| `CashSession` / Turno de caja | Apertura/cierre de caja por usuario. Agrupa pagos y movimientos administrativos de un periodo. |
| `CashMovement` / Movimiento de caja | Ingreso o egreso manual no asociado directamente a una venta, por ejemplo retiro, gasto menor o ajuste administrativo. |
| `Refund` / Reversa o anulacion | Registro de anulacion/reversa de una venta, item o pago. En MVP puede modelarse como campos de anulacion en `Sale`/`Payment` y movimientos inversos; si crece, usar tabla `Refund`. |
| `PaymentMethod` | Metodo controlado de pago: `CASH`, `CARD`, `BANK_TRANSFER`, `OTHER`. No guarda datos sensibles de tarjeta. |
| Estado de venta | Estado operativo implementado: `DRAFT`, `PENDING`, `CONFIRMED`, `CANCELLED`, `VOIDED`. Estados financieros como `PARTIALLY_PAID` y `PAID` quedan para pagos. |
| Estado de pago | Estado derivado: activo cuando `voidedAt IS NULL`, anulado cuando `voidedAt IS NOT NULL`. `PENDING` solo si algun dia se registran pagos prometidos, no recibido. |
| Relacion con cotizacion | Una venta puede nacer desde `Quote` aceptada. Copia items a `SaleItem`, marca `Quote` como `CONVERTED` en la misma transaccion y no recalcula desde la cotizacion despues. |
| Relacion con atencion | Una venta puede nacer desde `WorkSession` completada. Copia servicios realizados y productos usados. Los productos ya descontados por `WorkSessionProduct` no vuelven a descontar stock. |
| Relacion con cliente/tutor/mascota | `Sale` puede apuntar a `Tutor` y `Pet` en VetLite y guardar snapshots de nombre/contacto. En verticales sin sujeto, `subject` queda opcional. |
| Relacion con inventario | `SaleItem` de producto controla si genero movimiento `SALE_OUT`. La venta directa descuenta stock al confirmarse. Pagos y caja nunca descuentan stock. |

## Estados propuestos

### SaleStatus

Implementado en Prisma desde Hito 26.1:

```text
DRAFT
PENDING
CONFIRMED
CANCELLED
VOIDED
```

- `DRAFT`: editable antes de confirmar; no mueve stock.
- `PENDING`: venta guardada como pendiente; no mueve stock en MVP.
- `CONFIRMED`: venta confirmada, con stock descontado para productos
  controlados que correspondan.
- `CANCELLED`: borrador/pendiente cancelado antes de confirmar; no requiere
  reversa de stock.
- `VOIDED`: venta confirmada anulada con motivo; crea reversas de stock cuando
  correspondan y deja pagos existentes como recibidos o anulados segun politica.

`PARTIALLY_PAID` y `PAID` quedan como estados financieros futuros o derivados
cuando existan pagos. El estado financiero puede derivarse del total y pagos no
anulados; `Sale.status` hoy representa el ciclo operativo de la venta.

### SalePaymentStatus derivado

```text
UNPAID
PARTIALLY_PAID
PAID
OVERPAID_BLOCKED
```

Recomendacion MVP: no guardar un segundo enum si puede derivarse como:

- `paidAmountCents = SUM(Payment.amountCents WHERE voidedAt IS NULL)`.
- `balanceDueCents = totalCents - paidAmountCents`.
- `UNPAID` si pagado es cero.
- `PARTIALLY_PAID` si pagado es mayor que cero y menor que total.
- `PAID` si pagado es igual a total.
- Bloquear sobrepago por defecto.

### PaymentStatus derivado

```text
ACTIVE = voidedAt IS NULL
VOIDED = voidedAt IS NOT NULL
```

Hito 26.8 no agrega enum persistido de estado de pago. Un pago recibido nunca
se borra. Si fue error, se anula con motivo y queda fuera de los saldos. El
cierre de caja neto queda para caja diaria futura.

### CashSessionStatus

```text
OPEN
CLOSED
VOIDED
```

`VOIDED` queda reservado para un cierre o apertura claramente erronea y debe
ser accion `ADMIN`. MVP puede usar solo `OPEN` y `CLOSED`.

### CashMovementType

```text
OPENING_FLOAT
ADMIN_IN
ADMIN_OUT
PAYMENT_IN
PAYMENT_VOID
CLOSING_ADJUSTMENT
```

Para MVP, los movimientos automaticos de pago pueden vivir solo en `Payment`
con `cashSessionId`; `CashMovement` queda para ingresos/egresos manuales. Si se
quiere un ledger de caja unico, crear tambien movimientos automaticos
`PAYMENT_IN` y `PAYMENT_VOID`.

Hito 26.10 ajusta el criterio MVP: `CashMovement` debe usarse solo para
movimientos administrativos; los pagos se vinculan con `Payment.cashSessionId`.
Solo pagos `CASH` aumentan el efectivo esperado. Pagos `CARD`,
`BANK_TRANSFER` y `OTHER` se asocian y reportan por metodo si hay caja abierta,
pero no afectan el conteo fisico.

## Flujos MVP

### Venta directa sin atencion

1. Usuario abre Venta / Caja.
2. Agrega productos por busqueda o barcode USB, servicios por selector e items
   manuales.
3. Backend recibe `POST /sales` para guardar `DRAFT` o `PENDING`; confirmar es
   una accion explicita con `POST /sales/:id/confirm`.
4. Backend valida items, copia snapshots y calcula totales.
5. Para productos con `controlsStock=true`, bloquea `Product`, valida stock y
   crea `InventoryMovement(type=SALE_OUT, sourceType=SALE_ITEM)`.
6. Deja la venta `CONFIRMED`. Pagos y saldo pendiente quedan fuera de Hito 26.1.

### Venta desde cotizacion aceptada

1. Usuario selecciona una `Quote` en estado `ACCEPTED`.
2. Backend copia `QuoteItem` a `SaleItem`.
3. Si confirma la venta, productos con stock controlado crean `SALE_OUT`.
4. En la misma transaccion, marcar `Quote.status=CONVERTED` y
   `convertedAt`.
5. El PDF de cotizacion sigue siendo no tributario y no es comprobante de pago.

### Venta desde atencion completada

1. Usuario abre una `WorkSession` `COMPLETED` y elige crear venta.
2. Backend copia `WorkSessionService` como items `SERVICE`.
3. Backend copia `WorkSessionProduct` como items `PRODUCT` marcados con
   `stockSource=WORK_SESSION_ALREADY_MOVED`.
4. Esos productos no crean `SALE_OUT` porque ya fueron descontados al agregarse
   a la atencion.
5. Si el usuario agrega productos nuevos no usados en atencion, esos si crean
   `SALE_OUT` al confirmar.

### Venta mixta

Una venta puede mezclar:

- `SERVICE`: servicio catalogado o copiado desde atencion.
- `PRODUCT`: producto catalogado, producto cotizado o producto usado en
  atencion.
- `MANUAL`: linea libre controlada, sin relacion con inventario.

El backend siempre calcula totales. El frontend solo muestra preview.

### Pago total

1. Venta esta `CONFIRMED`, con pago backend habilitado.
2. Usuario elige Cobrar.
3. Backend crea `Payment` activo por el saldo exacto.
4. Si el metodo requiere caja y hay caja abierta, asocia `cashSessionId`.
5. Venta pasa a `PAID` por saldo cero.

### Pago parcial / abono

1. Usuario registra `Payment.amountCents` menor al saldo.
2. Venta queda `PARTIALLY_PAID`.
3. `balanceDueCents` se calcula como total menos pagos recibidos no anulados.
4. El historial muestra cada abono, metodo, fecha, caja y actor.

### Venta pendiente

1. Usuario guarda una venta como `PENDING`.
2. Hito 26.8 permite pagos en venta `PENDING`, pero no descuenta ni reserva
   stock hasta confirmar.
3. Al confirmar, se revalida stock actual y se crean movimientos `SALE_OUT`.
4. Si falta stock al confirmar, se bloquea y se informa que debe ajustar items
   o stock.

### Anulacion de venta

1. Usuario con permiso anula venta con motivo obligatorio.
2. Si la venta no estaba confirmada, queda `CANCELLED` sin movimiento de stock.
3. Si estaba confirmada, queda `VOIDED`.
4. Por cada `SaleItem` que genero `SALE_OUT`, crear movimiento inverso
   `SALE_VOID` con `sourceType=SALE_ITEM` y `sourceId=SaleItem.id`.
5. Los pagos no se borran. Politica MVP actual: la anulacion de venta no borra
   pagos; si corresponde, los pagos se anulan por `POST /payments/:id/void`
   con motivo separado.

### Anulacion de pago

1. Usuario anula un `Payment` activo con motivo obligatorio.
2. Pago guarda `voidedAt`, `voidedById`, motivo acotado y queda anulado.
3. Saldo de la venta se recalcula sin ese pago.
4. Caja refleja el pago anulado mediante el pago mismo o movimiento automatico
   `PAYMENT_VOID`, segun la decision de ledger.

### Cierre de caja diario

1. Usuario revisa caja abierta actual.
2. Sistema muestra efectivo esperado, pagos por metodo, movimientos manuales,
   anulaciones y total neto.
3. Usuario ingresa conteo efectivo real y observacion corta si hay diferencia.
4. Backend cierra `CashSession` con `closedAt`, `closedById`,
   `expectedCashCents`, `countedCashCents`, `differenceCents`.
5. Despues de cerrar, no se pueden asociar pagos ni movimientos a esa caja.

### Movimiento manual de caja

1. Usuario registra ingreso/egreso administrativo con monto positivo, tipo,
   motivo controlado y nota corta opcional.
2. Requiere caja abierta.
3. No afecta ventas, pagos ni inventario.
4. Se registra `cash_movement.created` con metadata segura.

## Decision critica de stock

### Regla MVP recomendada

La regla mas segura y simple:

- Venta directa confirmada descuenta stock inmediatamente.
- Venta pendiente no descuenta ni reserva stock.
- Venta desde atencion no vuelve a descontar productos ya registrados en
  `WorkSessionProduct`.
- Pagos y caja nunca mueven stock.

### Venta directa

Si `Sale.status` pasa a `CONFIRMED`, cada `SaleItem(PRODUCT)` con producto
activo y `controlsStock=true` crea un `InventoryMovement`:

```text
type = SALE_OUT
reason = OTHER
sourceType = SALE_ITEM
sourceId = SaleItem.id
quantityDelta = -SaleItem.quantity
```

El backend debe usar transaccion serializable y bloqueo `FOR UPDATE`, siguiendo
el patron de inventario y productos usados en atenciones.

### Venta pendiente

No descuenta stock. No reserva stock. No promete disponibilidad.

Razon: evita tener una tercera categoria operacional entre cotizacion y venta
confirmada. Para MVP, si el negocio necesita guardar una venta inconclusa, se
revalida al confirmar.

### Venta desde atencion

`WorkSessionProduct` ya puede haber creado `WORK_SESSION_USE`. Para evitar
doble descuento:

- `SaleItem` debe guardar `sourceType=WORK_SESSION_PRODUCT` y
  `sourceId=WorkSessionProduct.id`.
- `SaleItem.stockHandling=ALREADY_MOVED` o campo equivalente.
- No crear `SALE_OUT` para esas lineas.
- Si se anula la venta, no reversar el stock de esas lineas porque pertenecen a
  la historia de uso de atencion. La reversa de producto usado sigue viviendo
  en la atencion si corresponde antes de cierre; despues de cierre no se toca.

### Evitar doble descuento

Campos recomendados en `SaleItem`:

```text
sourceType DIRECT | QUOTE_ITEM | WORK_SESSION_SERVICE | WORK_SESSION_PRODUCT
sourceId String?
inventoryMovementId String?
stockHandling SALE_MOVES_STOCK | ALREADY_MOVED | NO_STOCK_CONTROL | NOT_STOCK_ITEM
```

Reglas:

- `WORK_SESSION_PRODUCT` siempre usa `ALREADY_MOVED`.
- `DIRECT` o `QUOTE_ITEM` de producto con stock usa `SALE_MOVES_STOCK`.
- Producto sin control usa `NO_STOCK_CONTROL`.
- Servicio/manual usa `NOT_STOCK_ITEM`.

### Reversa de stock

Solo reversar stock cuando la venta habia creado el movimiento `SALE_OUT`.

Al anular venta confirmada:

- Buscar `SaleItem.inventoryMovementId`.
- Crear `InventoryMovement(type=SALE_VOID, quantityDelta=+quantity)`.
- No editar ni borrar el `SALE_OUT`.
- Mantener `sourceType=SALE_ITEM` y `sourceId=SaleItem.id`.

### Producto sin control de stock

Puede venderse sin movimiento. La venta guarda snapshot y precio, pero no
consulta existencia ni aparece en alertas de stock.

### Stock insuficiente

Con `allowNegativeStock=false`, bloquear confirmacion de venta si
`currentStock - quantity < 0`. Mensaje sugerido:

```text
Stock insuficiente para confirmar la venta. Revisa cantidades o ajusta inventario.
```

## Decision critica de dinero y caja

### Pago junto o separado

El pago debe registrarse separado de la venta.

La UI puede ofrecer "Confirmar y cobrar" en un solo boton, pero el backend debe
crear `Sale` y `Payment` como registros separados dentro de una transaccion.

### Abonos y saldo

- Cada abono es un `Payment` activo.
- El saldo se calcula por suma de pagos no anulados.
- No guardar `balanceDueCents` como fuente primaria si puede derivarse; puede
  denormalizarse en `Sale` solo con pruebas y transaccion.

### No borrar pagos

Los pagos no tienen `DELETE`. Se anulan:

```text
POST /payments/:id/void
```

Requiere motivo obligatorio y usuario autenticado.

### Asociacion a caja abierta

MVP recomendado:

- `CASH` requiere caja abierta.
- `CARD`, `BANK_TRANSFER` y `OTHER` tambien se asociaran a caja abierta si existe,
  para cierre diario por metodo.
- Si no hay caja abierta:
  - Para `CASH`, bloquear pago y pedir abrir caja.
  - Para `CARD`/`BANK_TRANSFER`/`OTHER`, permitir solo si el negocio decide operar
    sin caja; recomendacion MVP: bloquear todos los pagos para mantener cierre
    simple y trazable.

### Metodos de pago iniciales

```text
CASH
CARD
BANK_TRANSFER
OTHER
```

No guardar PAN, CVV, fecha de expiracion, track data, token de tarjeta ni
respuesta completa de pasarela. Para tarjeta, guardar solo referencia manual
opcional corta, por ejemplo ultimos 4 no obligatorios o voucher interno, si el
negocio lo necesita y sin datos sensibles.

## Modelos Prisma

Hito 26.1 implementa `Sale`, `SaleItem` y los enums de venta. Hito 26.8
implementa `Payment` y `PaymentMethod`. Hito 26.11 implementa
`CashSession`, `CashMovement`, `Payment.cashSessionId?` y los enums de caja.

```prisma
enum SaleStatus {
  DRAFT
  PENDING
  CONFIRMED
  CANCELLED
  VOIDED
}

enum SaleItemType {
  SERVICE
  PRODUCT
  MANUAL
}

enum SaleSourceType {
  DIRECT
  QUOTE
  WORK_SESSION
}

enum SaleItemSourceType {
  DIRECT
  QUOTE_ITEM
  WORK_SESSION_SERVICE
  WORK_SESSION_PRODUCT
}

enum SaleItemStockHandling {
  SALE_MOVES_STOCK
  ALREADY_MOVED
  NO_STOCK_CONTROL
  NOT_STOCK_ITEM
}

enum PaymentMethod {
  CASH
  CARD
  BANK_TRANSFER
  OTHER
}

enum CashSessionStatus {
  OPEN
  CLOSED
}

enum CashMovementType {
  ADMIN_IN
  ADMIN_OUT
  PETTY_CASH_EXPENSE
  ADMIN_CORRECTION_IN
  ADMIN_CORRECTION_OUT
}
```

### Sale

```prisma
model Sale {
  id                       String      @id @default(cuid())
  number                   String      @unique
  status                   SaleStatus  @default(DRAFT)
  sourceType               SaleSourceType
  sourceId                 String?
  quoteId                  String?
  workSessionId            String?
  tutorId                  String?
  petId                    String?
  createdById              String
  confirmedById            String?
  cancelledById            String?
  voidedById               String?
  issuedAt                 DateTime    @default(now())
  confirmedAt              DateTime?
  cancelledAt              DateTime?
  voidedAt                 DateTime?
  cancellationReason       String?
  voidReason               String?
  customerNameSnapshot     String?
  customerPhoneSnapshot    String?
  customerEmailSnapshot    String?
  subjectNameSnapshot      String?
  professionalNameSnapshot String?
  currencyCode             String      @default("CLP")
  subtotalCents            Int         @default(0)
  discountCents            Int         @default(0)
  totalCents               Int         @default(0)
  notes                    String?
  createdAt                DateTime    @default(now())
  updatedAt                DateTime    @updatedAt
  items                    SaleItem[]

  @@index([status, issuedAt])
  @@index([tutorId, issuedAt])
  @@index([petId, issuedAt])
  @@index([workSessionId, issuedAt])
  @@index([quoteId, issuedAt])
  @@index([createdById, issuedAt])
}
```

### SaleItem

```prisma
model SaleItem {
  id                           String                @id @default(cuid())
  saleId                       String
  itemType                     SaleItemType
  sourceType                   SaleItemSourceType
  sourceId                     String?
  serviceId                    String?
  productId                    String?
  inventoryMovementId          String?               @unique
  stockHandling                SaleItemStockHandling
  description                  String
  productNameSnapshot          String?
  productInternalCodeSnapshot  String?
  productBarcodeSnapshot       String?
  productUnitOfMeasureSnapshot ProductUnitOfMeasure?
  quantity                     Decimal               @db.Decimal(12, 3)
  unitPriceCents               Int
  lineTotalCents               Int
  sortOrder                    Int                   @default(0)
  createdAt                    DateTime              @default(now())
  sale                         Sale                  @relation(fields: [saleId], references: [id], onDelete: Restrict)

  @@index([saleId, sortOrder])
  @@index([productId, createdAt])
  @@index([serviceId, createdAt])
  @@index([sourceType, sourceId])
}
```

### Payment implementado en Hitos 26.8 y 26.11

```prisma
model Payment {
  id            String        @id @default(cuid())
  saleId        String
  cashSessionId String?
  amountCents   Int
  method        PaymentMethod
  reference     String?
  notes         String?
  receivedAt    DateTime      @default(now())
  receivedById  String
  voidedAt      DateTime?
  voidedById    String?
  voidReason    String?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  sale          Sale          @relation(fields: [saleId], references: [id], onDelete: Restrict)
  cashSession   CashSession?  @relation(fields: [cashSessionId], references: [id], onDelete: Restrict)

  @@index([saleId, receivedAt])
  @@index([cashSessionId, receivedAt])
  @@index([receivedById, receivedAt])
  @@index([voidedAt])
}
```

### CashSession implementado en Hito 26.11

```prisma
model CashSession {
  id                  String            @id @default(cuid())
  status              CashSessionStatus @default(OPEN)
  openedById          String
  closedById          String?
  openedAt            DateTime          @default(now())
  closedAt            DateTime?
  openingFloatCents   Int               @default(0)
  expectedCashCents   Int?
  countedCashCents    Int?
  differenceCents     Int?
  openingNote         String?
  closingNote         String?
  createdAt           DateTime          @default(now())
  updatedAt           DateTime          @updatedAt
  payments            Payment[]
  movements           CashMovement[]

  @@index([status, openedAt])
  @@index([openedById, openedAt])
  @@index([closedById, closedAt])
}
```

### CashMovement implementado en Hito 26.11

```prisma
model CashMovement {
  id             String           @id @default(cuid())
  cashSessionId  String
  type           CashMovementType
  amountCents    Int
  reason         String
  notes          String?
  createdById    String
  occurredAt     DateTime         @default(now())
  voidedAt       DateTime?
  voidedById     String?
  voidReason     String?
  createdAt      DateTime         @default(now())
  cashSession    CashSession      @relation(fields: [cashSessionId], references: [id], onDelete: Restrict)

  @@index([cashSessionId, occurredAt])
  @@index([type, occurredAt])
  @@index([createdById, occurredAt])
}
```

### Refund opcional

Para MVP, se puede evitar una tabla `Refund` y usar:

- `Sale.voidedAt`, `voidedById`, `voidReason`.
- `Payment.voidedAt`, `voidedById`, `voidReason`.
- movimientos `SALE_VOID` como reversa de inventario.

Agregar `Refund` cuando se necesiten devoluciones parciales, devolucion de
dinero separada por metodo, notas contables o aprobaciones.

## Endpoints backend

Seguir convenciones actuales: DTOs cerrados, `@Roles`, `@RequiresBusinessModule`
para pagos/caja, contextos con request id y actor.

Implementados en Hito 26.1:

```text
GET /sales
GET /sales/:id
POST /sales
POST /sales/from-quote/:quoteId
POST /sales/from-work-session/:workSessionId
POST /sales/:id/confirm
POST /sales/:id/cancel
POST /sales/:id/void
```

Implementados en Hito 26.8:

```text
GET /sales/:id/payments
POST /sales/:id/payments
POST /payments/:id/void
```

Implementados en Hito 26.11:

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

Pendientes para dashboard y consultas globales:

```text
GET /sales/dashboard-summary
GET /payments
GET /payments/:id
```

Notas:

- `POST /sales` guarda ventas `DRAFT` o `PENDING`; confirmar queda separado en
  `POST /sales/:id/confirm`.
- `POST /sales/:id/payments` bloquea sobrepago y solo acepta ventas `PENDING`
  o `CONFIRMED`.
- `POST /sales/:id/cancel` aplica a `DRAFT`/`PENDING`.
- `POST /sales/:id/void` aplica a ventas `CONFIRMED` y debe manejar reversas.
- `GET /sales/dashboard-summary` alimenta dashboard financiero basico.

## Pantallas frontend propuestas

### Navegacion

Agregar en Gestion o Trabajo diario segun uso:

- `Venta / Caja`: pantalla principal de venta rapida y cobro.
- `Ventas`: historial y busqueda.
- `Caja diaria`: apertura, estado, movimientos y cierre.
- `Pagos pendientes`: cuentas con saldo.
- `Dashboard financiero`: resumen simple.

En VetLite, "Venta / Caja" debe ser de alta frecuencia. En minimarket o tienda,
puede ser la primera pantalla operacional.

### Ventas frontend MVP implementado en Hitos 26.7 y 26.9

`/sales` ya existe como pantalla de venta interna MVP con pagos internos, sin
caja diaria, pasarelas ni documentos tributarios.

Incluye:

- resumen por estado `DRAFT`, `PENDING`, `CONFIRMED`, `CANCELLED` y `VOIDED`;
- listado con numero, fecha, cliente/sujeto, origen, items, total y saldo;
- filtros soportados por backend: estado, origen y busqueda por numero o
  snapshots;
- detalle con snapshots de items, origen, totales, fechas y handling de stock;
- detalle financiero con `paidCents`, `balanceCents`, `paymentCount` y
  `hasVoidedPayments` desde backend;
- listado de pagos por fecha, metodo, monto, referencia acotada y estado
  activo/anulado;
- registro de pago total o abono en ventas `PENDING` y `CONFIRMED` con saldo;
- anulacion de pagos activos solo para `ADMIN` con motivo obligatorio;
- creacion directa con items `PRODUCT`, `SERVICE` y `MANUAL`;
- confirmacion de ventas `DRAFT`/`PENDING`;
- cancelacion de `DRAFT`/`PENDING` con motivo;
- anulacion de `CONFIRMED` solo para `ADMIN`;
- accion simple `Crear venta` desde cotizaciones `ACCEPTED`;
- accion simple `Crear venta` desde atenciones `COMPLETED`.

La pantalla muestra explicitamente que `DRAFT` y `PENDING` no mueven stock. La
confirmacion delega `SALE_OUT` al backend y la anulacion delega `SALE_VOID`.
Productos provenientes de `WorkSessionProduct` se muestran como stock ya movido
por atencion y no deben descontarse de nuevo al confirmar la venta.

La UI de pagos usa el saldo backend como fuente de verdad, muestra mensajes
claros para sobrepago, estado no permitido, permisos y datos de tarjeta
prohibidos, y mantiene el texto MVP: "No procesa tarjetas ni emite documento
tributario". Caja diaria, comprobantes internos/PDF de venta, dashboard
financiero, boletas, facturas, SII y pasarelas siguen fuera de alcance.

### Venta / Caja futura

Workspace compacto:

- Busqueda rapida de productos por nombre, codigo interno o barcode.
- Input de barcode compatible con lector USB tipo teclado y Enter.
- Selector de servicios activos.
- Boton para agregar item manual.
- Tabla de items con cantidad, precio, total, origen y stock.
- Total visible fijo.
- Saldo pendiente visible.
- Boton `Cobrar`.
- Boton `Guardar pendiente`.
- Mensajes claros:
  - producto sin stock suficiente;
  - producto sin control de stock;
  - no hay caja abierta;
  - venta confirmada no editable;
  - pago registrado / pago anulado.

### Historial de ventas

- Filtros por fecha, estado, cliente, metodo de pago, origen y busqueda por
  numero.
- Lista maestro-detalle similar a Cotizaciones.
- Chips de estado: Pendiente, Confirmada, Parcial, Pagada, Anulada.

### Detalle de venta

- Datos del cliente/sujeto y origen.
- Items con snapshots y referencias.
- Movimientos de inventario vinculados.
- Pagos recibidos y anulados.
- Comprobante interno no tributario futuro.
- Historial visible.
- Acciones segun estado: cobrar, anular pago, anular venta.

### Pagos pendientes

- Lista de ventas con saldo mayor a cero.
- Antiguedad del saldo.
- Cliente/sujeto.
- Boton cobrar abono.

### Caja diaria frontend MVP implementado en Hito 26.12

- Ruta `/cash-register`, visible como `Caja` en modulo `sales`.
- Estado caja abierta/cerrada y mensaje claro cuando no hay caja abierta.
- Apertura con monto inicial y observacion opcional para `ADMIN`.
- Pagos del turno por metodo, sin exponer referencias completas.
- Movimientos administrativos con motivo obligatorio y nota opcional.
- Anulacion de movimientos activos como `ADMIN` mientras la caja esta `OPEN`.
- Cierre con efectivo contado, diferencia previsualizada y nota obligatoria si
  hay diferencia.
- Reporte cerrado e historial corto de cajas.
- `STAFF` puede consultar, pero no mutar caja.

### QA global Hito 26.13

- `test:regression` paso `162/162` y `test:qa` paso regression `162/162` mas
  config safety `5/5`.
- QA HTTP confirmo que pagos requieren caja abierta, quedan asociados a
  `cashSessionId`, saldo pagado/pendiente se deriva correctamente y la caja
  cerrada bloquea movimientos nuevos y anulacion de pagos vinculados.
- QA HTTP confirmo que venta directa `PENDING` no mueve stock, confirmacion
  crea `SALE_OUT`, y venta desde atencion no descuenta nuevamente productos ya
  consumidos por `WorkSessionProduct`.
- QA navegador confirmo `/sales` y `/cash-register` en desktop y `390x760` sin
  alertas, errores de consola ni overflow horizontal global.

### Cierre de caja

- Resumen esperado.
- Conteo efectivo real.
- Diferencia.
- Observacion corta obligatoria si hay diferencia.
- Confirmacion de cierre.

### Dashboard financiero basico

- Ventas del dia.
- Pagos recibidos hoy.
- Saldo pendiente.
- Ventas pendientes antiguas.
- Caja abierta/cerrada.
- Diferencias de caja.
- Productos vendidos.
- Productos con stock bajo.
- Anulaciones recientes.

## Auditoria y seguridad

Eventos `SystemEvent` y `ActivityLog`:

Implementados en Hito 26.1:

```text
sale.created
sale.confirmed
sale.cancelled
sale.voided
inventory.sale_out
inventory.sale_void
```

Implementados para pagos en Hito 26.8 y pendientes para caja:

```text
payment.created
payment.voided
cash_session.opened
cash_session.closed
cash_movement.created
cash_movement.voided
```

Reglas:

- Registrar actor, fecha, request id, entidad y relacion.
- Guardar motivo de anulacion en la tabla correspondiente, pero en metadata
  guardar solo `hasReason=true` y codigo/longitud si hace falta.
- No guardar datos sensibles de medios de pago.
- No guardar notas completas, observaciones extensas ni datos clinicos.
- No guardar snapshots completos en `SystemEvent` ni `ActivityLog`.
- No borrar ventas, pagos ni movimientos; anular con reversa.
- `ActivityLogEntityType.SALE` existe desde Hito 26.1. `PAYMENT` y
  `CASH_SESSION` quedan pendientes si se mostrara historial visible para esas
  entidades.

Metadata permitida:

- `saleId`, `saleNumber`, `paymentId`, `cashSessionId`, `cashMovementId`.
- estados anterior/nuevo.
- total, monto pagado, saldo, metodo de pago.
- item count, product item count, service item count, manual item count.
- flags `hasTutor`, `hasPet`, `hasQuote`, `hasWorkSession`, `hasReason`.
- IDs de movimientos de inventario y tipos.

Metadata prohibida:

- numeros completos de tarjeta, CVV, track data, tokens de pasarela;
- notas completas, motivos completos, observaciones comerciales extensas;
- contenido clinico;
- snapshots completos de items;
- `passwordHash`, JWT, secretos, `storageKey`.

## Dashboard y alertas MVP

Metricas:

- ventas del dia: conteo y monto confirmado;
- pagos recibidos hoy: total por metodo y total general;
- saldo pendiente: suma de ventas no pagadas;
- ventas pendientes antiguas: pendientes o saldos con mas de N dias;
- caja abierta/cerrada: estado actual, usuario y hora de apertura;
- diferencias de caja: cierres con diferencia distinta de cero;
- productos vendidos: ranking por cantidad o monto;
- productos con stock bajo: reutilizar `GET /inventory/summary`;
- anulaciones recientes: ventas y pagos anulados en ventana reciente.

Alertas:

- No hay caja abierta y se intenta cobrar.
- Hay ventas pendientes antiguas.
- Hay pagos anulados recientes.
- Hay diferencias de caja.
- Hay productos bajo stock o sin stock.

## Comparacion con practicas comunes POS/PIMS

El diseno sigue practicas habituales de POS livianos y sistemas operativos
clinicos/comerciales:

- venta rapida como flujo de alta frecuencia;
- multiples metodos de pago;
- inventario en tiempo real con movimientos de salida y reversa;
- recibos o comprobantes internos separados de documentos tributarios;
- reportes diarios y dashboard basico;
- caja diaria con apertura, cierre, efectivo esperado y diferencia;
- anulaciones trazables en vez de borrado fisico;
- separacion entre atencion/trabajo real, propuesta comercial, venta y pago.

Para VetLite, esta separacion evita mezclar historia clinica con cobro. Para
retail/minimarket, permite ir directo a venta sin exigir atencion. Para
servicios profesionales, permite venta de servicios/manuales sin inventario.

## Fuera de alcance del MVP

- Boletas, facturas, SII, libros tributarios o folios.
- Pasarelas de pago, conciliacion bancaria automatica o tokens de tarjeta.
- Devoluciones parciales complejas.
- Multi-caja/multi-sucursal avanzado.
- Reservas de stock.
- Descuentos con aprobacion fina. (Desde la tarjeta 12 existe el descuento fijo por venta: solo ADMIN, en DRAFT o PENDING, con tope en el subtotal y sin dejar el total bajo lo pagado; `PATCH /sales/:id/discount`.)
- Costeo, margen contable, FIFO o promedio ponderado.
- Cuentas corrientes completas con intereses o vencimientos legales.

## Recomendacion de implementacion futura

Secuencia segura:

1. Hito 26.1: Prisma + backend base de ventas sin pagos/caja ni frontend,
   completado.
2. Hito 26.7: frontend MVP `/sales` para venta interna, completado.
3. Hito 26.8: backend base de pagos/abonos internos, completado.
4. Hito 26.9: frontend de pagos/abonos en `/sales`, completado.
5. Hito 26.10: diseno tecnico especifico de caja diaria en
   `docs/CASH_REGISTER_MODEL.md`, completado como documentacion.
6. Hito posterior: caja diaria, dashboard financiero y comprobante interno PDF
   no tributario de venta.

No mezclar en el primer hito documentos tributarios, pasarelas ni permisos
finos. El punto critico es cerrar bien la transaccion de venta confirmada con
`SALE_OUT` y la anulacion con `SALE_VOID`.
