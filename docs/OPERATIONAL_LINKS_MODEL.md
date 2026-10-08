# Operational Links Model

## Objetivo

Este documento define el contrato tecnico de Hito 25.0 para conectar
Consultas/Atenciones (`WorkSession`), Cotizaciones (`Quote`) e Inventario
(`Product`/`InventoryMovement`) sin implementar todavia la logica funcional.

La meta es que los proximos hitos puedan agregar productos en cotizaciones y
productos usados en atenciones sin mezclar servicios, ventas, pagos ni caja.

Desde Hito 26.2, este contrato se interpreta como parte de LiteCore. `WorkSession`
es core operacional reusable y VetLite solo le asigna el label visible
"Atencion" o "Consulta" mediante el preset VET. Las reglas de inventario,
cotizacion y venta no deben depender de terminologia veterinaria.

## Estado actual confirmado

- `WorkSession` registra atenciones reales, participantes, snapshots y
  servicios realizados mediante `WorkSessionService`.
- `Quote` registra cotizaciones formales o rapidas con items `SERVICE` y
  `MANUAL`, totales backend y PDF no tributario.
- `QuoteItemType.PRODUCT` existe en Prisma y Hito 25.1 lo habilito en los DTOs
  de cotizacion con `productId` obligatorio.
- `Product`, `ProductCategory`, `Supplier` e `InventoryMovement` ya existen.
- `InventoryMovementSourceType.WORK_SESSION` existe para trazabilidad futura.
- `InventoryMovementType.WORK_SESSION_USE` y `WORK_SESSION_USE_VOID` existen
  desde Hito 25.2 para consumo y reversa de productos usados en atenciones.
- Desde Hito 26.1 existe backend base de ventas (`Sale`/`SaleItem`) sin pagos ni
  caja.
- Cotizar, aceptar cotizacion o generar PDF no mueve stock.

## Principios

- Una cotizacion propone. No reserva, no consume, no vende y no cobra.
- Una atencion registra trabajo real. Sus servicios y productos usados deben
  vivir en lineas separadas.
- Inventario cambia solo mediante una transaccion backend que actualiza
  `Product.currentStock` y crea `InventoryMovement`.
- Los snapshots historicos deben permitir entender una cotizacion o atencion
  aunque el catalogo cambie despues.
- Pagos y caja nunca deben ser el disparador directo de inventario.
- La venta es otro modulo; al confirmar venta mueve stock con `SALE_OUT` cuando
  corresponde.

## Decision MVP recomendada

Para productos usados en atenciones, el MVP debe descontar stock al agregar el
producto a una `WorkSession` en curso.

La operacion recomendada es una transaccion idempotente:

1. Valida que la atencion exista, este `IN_PROGRESS` y el actor pueda
   gestionarla.
2. Valida que el producto exista, este activo y copie snapshots desde catalogo.
3. Si `Product.controlsStock=true`, bloquea la fila del producto, calcula
   `stockBefore`, `quantityDelta` negativo y `stockAfter`.
4. Rechaza stock negativo mientras `allowNegativeStock=false`.
5. Crea `WorkSessionProduct`.
6. Crea `InventoryMovement` asociado a esa linea.
7. Actualiza `Product.currentStock`.
8. Registra `SystemEvent` y `ActivityLog` seguros.

Nombre sugerido para el movimiento:

```text
InventoryMovementType.WORK_SESSION_USE
InventoryMovementSourceType.WORK_SESSION
sourceId = WorkSessionProduct.id
```

Si se prefiere no agregar un tipo nuevo, la alternativa minima es usar un tipo
generico de salida futura, por ejemplo `STOCK_OUT`, con `sourceType=WORK_SESSION`.
Pero `WORK_SESSION_USE` es mas claro para reportes, auditoria y soporte.

### Por que descontar al agregar

Ventajas:

- Refleja la realidad fisica cuando el producto sale del inventario.
- Evita que el stock disponible quede inflado durante atenciones largas.
- Hace visibles los movimientos desde el historial del producto de inmediato.
- Permite detectar falta de stock en el momento operativo correcto.

Costos:

- Quitar o corregir un producto usado debe crear movimiento reverso, no borrar
  el original.
- La UI debe mostrar que agregar producto consume stock si controla inventario.
- Se necesita idempotencia para evitar doble descuento por reintentos.

### Alternativa no recomendada para MVP

Descontar al completar la atencion reduce reversas cuando el usuario agrega y
quita productos durante la sesion, pero tiene problemas operativos:

- El stock queda sobreestimado hasta el cierre.
- Fallas al completar pueden mezclar cierre clinico con problemas de stock.
- Una atencion podria quedar bloqueada por falta de stock detectada tarde.

Por eso se recomienda descuento al agregar, con reversa explicita al quitar o
corregir cantidades mientras la atencion siga `IN_PROGRESS`.

## Cotizaciones con productos

### Modelo implementado en Hito 25.1

`QuoteItemType.PRODUCT` ya funciona para productos activos del catalogo.
Hito 25.1 agrego:

```text
QuoteItem.productId?
QuoteItem.productNameSnapshot
QuoteItem.productInternalCodeSnapshot?
QuoteItem.productBarcodeSnapshot?
QuoteItem.productUnitOfMeasureSnapshot
```

Tambien reutiliza campos existentes:

- `QuoteItem.description`: descripcion visible final del item, usando el nombre
  historico del producto para items `PRODUCT`.
- `QuoteItem.quantity`: cantidad cotizada.
- `QuoteItem.unitPriceCents`: precio unitario snapshot.
- `QuoteItem.lineTotalCents`: total de linea snapshot.

Reglas:

- `itemType=PRODUCT` requiere `productId` en flujos catalogados.
- El backend acepta solo productos activos.
- El backend copia nombre, codigo interno, barcode, unidad y precio de venta.
- La cotizacion puede incluir productos con o sin `controlsStock`.
- No se valida disponibilidad como bloqueo en el MVP.
- Si se muestra stock disponible, es solo informativo y no se guarda como
  promesa de reserva.
- Crear, editar, enviar, aceptar o imprimir cotizacion no crea
  `InventoryMovement`.

### Snapshot recomendado

Para cada producto cotizado guardar:

| Dato | Campo sugerido | Motivo |
| --- | --- | --- |
| Producto vivo | `productId` | Permite navegar al catalogo actual si sigue existiendo. |
| Nombre historico | `productNameSnapshot` o `description` | Protege la cotizacion frente a cambios de nombre. |
| Codigo interno | `productInternalCodeSnapshot` | Ayuda a identificar SKU historico. |
| Barcode | `productBarcodeSnapshot` | Ayuda a soporte y operacion fisica. |
| Unidad | `productUnitOfMeasureSnapshot` | Hace entendible la cantidad. |
| Precio | `unitPriceCents` | Protege el precio historico. |
| Total linea | `lineTotalCents` | Congela el calculo mostrado. |

El PDF de cotizacion debe leer solo snapshots de `Quote` y `QuoteItem`, nunca
el `Product` actual.

## Productos usados en atenciones

### Modelo implementado en Hito 25.2

Agregar una tabla separada de `WorkSessionService`:

```text
WorkSessionProduct
- id
- workSessionId
- productId
- inventoryMovementId?
- productNameSnapshot
- productInternalCodeSnapshot?
- productBarcodeSnapshot?
- productUnitOfMeasureSnapshot
- unitPriceCentsSnapshot?
- quantity Decimal(12,3)
- useReason?
- createdById
- lastCorrectedAt?
- lastCorrectedById?
- createdAt
- voidedAt?
- voidedById?
```

Nombre alternativo aceptable: `WorkSessionProductUse`. La recomendacion es
`WorkSessionProduct` porque calza con `WorkSessionService` y mantiene una
lectura simple: servicios realizados y productos usados.

Reglas:

- `WorkSessionService` no debe aceptar productos.
- `WorkSessionProduct` no debe aceptar servicios.
- Una atencion puede tener servicios, productos, ambos o ninguno.
- Solo se puede agregar, ajustar o anular productos mientras la atencion esta
  `IN_PROGRESS`.
- Al completar o cancelar la atencion, las lineas quedan historicas.
- Quitar una linea que ya movio stock debe crear movimiento reverso, no borrar
  la linea ni el movimiento original.
- Un producto con `controlsStock=false` puede registrarse como usado sin
  movimiento de inventario, pero igual guarda snapshot historico.

### Relacion con movimientos

Recomendacion:

- `WorkSessionProduct.inventoryMovementId` apunta al movimiento de salida
  creado al agregar el producto.
- `InventoryMovement.sourceType=WORK_SESSION`.
- `InventoryMovement.sourceId=WorkSessionProduct.id`.
- `InventoryMovement.productId` sigue siendo la FK fuerte al producto.

Esto mantiene la navegacion en ambos sentidos:

- Desde atencion: ver productos usados y movimiento que desconto stock.
- Desde producto: ver movimientos y origen operacional.
- Desde auditoria: explicar quien, cuando y por que consumio stock.

Las reversas y correcciones se modelan como movimientos adicionales con
`sourceType=WORK_SESSION` y `sourceId=WorkSessionProduct.id`; no borran ni
modifican la salida original. `inventoryMovementId` conserva solo el movimiento
inicial creado al agregar la linea cuando existio.

## Relaciones entre entidades

```mermaid
erDiagram
  WORK_SESSION ||--o{ WORK_SESSION_SERVICE : performed_services
  WORK_SESSION ||--o{ WORK_SESSION_PRODUCT : used_products
  SERVICE ||--o{ WORK_SESSION_SERVICE : performed_as
  PRODUCT ||--o{ WORK_SESSION_PRODUCT : used_as
  PRODUCT ||--o{ INVENTORY_MOVEMENT : has
  WORK_SESSION_PRODUCT ||--o| INVENTORY_MOVEMENT : creates
  QUOTE ||--o{ QUOTE_ITEM : contains
  SERVICE ||--o{ QUOTE_ITEM : quoted_as
  PRODUCT ||--o{ QUOTE_ITEM : quoted_as
  WORK_SESSION ||--o{ QUOTE : may_origin
```

Contrato:

- `Quote.workSessionId` es opcional y representa origen/contexto comercial.
- `QuoteItem.productId` es opcional para historia y compatibilidad, pero
  requerido por backend cuando `itemType=PRODUCT` viene desde catalogo.
- `WorkSessionProduct.productId` apunta al producto vivo; sus snapshots explican
  la historia si el producto cambia despues.
- `InventoryMovement.productId` es obligatorio porque todo movimiento afecta un
  producto concreto.
- `InventoryMovement.sourceType/sourceId` trazan origen, pero no reemplazan las
  FK reales cuando exista `WorkSessionProduct`.

## Auditoria segura

Eventos sugeridos:

```text
quote.product_item_added
quote.product_item_removed
work_session.product_added
work_session.product_quantity_corrected
work_session.product_voided
inventory.work_session_use_created
inventory.work_session_use_reversed
inventory.work_session_use_blocked
```

Metadata permitida:

- IDs de quote, item, workSession, product, movement y actor.
- Cantidad, unidad, tipo de movimiento, stock anterior/nuevo.
- Flags: `controlsStock`, `hasBarcode`, `hasUseReason`, `createdByAdmin`.
- Estado anterior/nuevo de la atencion o cotizacion cuando aplique.

Metadata prohibida:

- notas clinicas, diagnostico o tratamiento;
- observaciones extensas de cliente;
- contenido completo de PDF o snapshot completo;
- costo unitario para roles no autorizados;
- tokens, secrets, rutas internas o hashes.

## Endpoints futuros

### Cotizaciones

```text
POST /quotes/:id/items/products
PATCH /quotes/:id/items/:itemId
DELETE /quotes/:id/items/:itemId
GET /products?search=...&active=true
```

Tambien se puede mantener el contrato actual de `PATCH /quotes/:id` reemplazando
items, pero endpoints por item reducen payload y hacen mas simple auditar
producto agregado o eliminado.

### Atenciones

```text
GET /work-sessions/:id/products
POST /work-sessions/:id/products
PATCH /work-sessions/:id/products/:workSessionProductId
DELETE /work-sessions/:id/products/:workSessionProductId
```

`DELETE` debe ser semantico: anula la linea si ya movio stock y crea reversa.
No debe hacer borrado fisico normal.

### Inventario

```text
GET /inventory/movements?sourceType=WORK_SESSION&sourceId=...
GET /inventory/products/:productId/movements
```

El segundo ya existe para historial por producto. El primero puede agregarse
cuando haya pantallas que naveguen desde origen operacional.

## Fuera del MVP de Hitos 25.1 a 25.3

Queda fuera de Hitos 25.1 a 25.3:

- crear venta desde cotizacion aceptada, implementado despues en Hito 26.1;
- cobrar, abonar, registrar caja o conciliacion;
- reservas de stock;
- boletas, facturas, SII o documentos tributarios;
- lotes, vencimientos, numeros de serie y multi-bodega;
- costeo FIFO, promedio ponderado o margen contable;
- permisos finos de descuentos, costos y anulaciones avanzadas;
- automatizar compra/reposicion a proveedores.

La venta tiene sus propias lineas historicas (`SaleItem`) copiadas desde
cotizacion, atencion o seleccion directa. Al confirmar venta, no al pagar, crea
movimientos `SALE_OUT` para productos que controlan stock. Si se anula, crea
`SALE_VOID`, nunca borra el `SALE_OUT`.

Hitos 26.0 y 26.1 dejan ese contrato detallado en
`docs/SALES_PAYMENTS_CASH_MODEL.md`. La decision critica queda asi:

- venta directa confirmada descuenta stock con `SALE_OUT`;
- venta pendiente no descuenta ni reserva stock;
- venta desde cotizacion aceptada copia items y descuenta productos solo al
  confirmar la venta;
- venta desde atencion copia `WorkSessionProduct`, pero no vuelve a descontar
  esas lineas porque ya movieron stock con `WORK_SESSION_USE`;
- pagos, abonos y caja no modifican inventario directamente.

## Pantallas que alimenta

- Detalle de cotizacion con productos catalogados y PDF no tributario.
- Atencion en curso con pestanas o secciones separadas: servicios realizados,
  productos usados, documentos, ficha e historial.
- Historial del producto con origen "Atencion" y enlace a la sesion.
- Dashboard de inventario con salidas por atencion.
- Dashboard operativo con productos mas usados por periodo.
- Reportes comerciales futuros comparando cotizado, usado y vendido.
- Pantalla de venta que convierta cotizacion o atencion sin recalcular historia
  desde catalogos actuales.

## Cierre frontend Hito 26.7

La pantalla `/sales` ya consume el backend de ventas y conecta las entidades
operacionales principales:

- Cotizaciones `ACCEPTED` muestran accion `Crear venta`, que llama
  `POST /sales/from-quote/:quoteId` y navega a Ventas.
- Atenciones `COMPLETED` muestran accion `Crear venta`, que llama
  `POST /sales/from-work-session/:workSessionId` y navega a Ventas.
- El detalle de venta muestra si cada item mueve stock, ya lo movio por
  atencion, no controla stock o no corresponde a stock.
- Confirmar venta sigue siendo el unico disparador de `SALE_OUT` para ventas
  directas o desde cotizacion.
- Ventas nacidas desde `WorkSessionProduct` conservan `ALREADY_MOVED` y no
  vuelven a descontar stock.
- Anular venta confirmada como `ADMIN` delega la reversa `SALE_VOID` solo para
  items que habian creado `SALE_OUT`.

La UI no modifica inventario directamente y pagos/caja permanecen fuera de
este enlace operacional.

## Respuestas a las preguntas del hito

1. Una cotizacion incluye productos mediante `QuoteItemType.PRODUCT`,
   `QuoteItem.productId?` y snapshots. No mueve stock.
2. Una atencion registra productos en `WorkSessionProduct`, separado de
   `WorkSessionService`.
3. MVP recomendado: crear movimiento inmediatamente al agregar producto usado
   en atencion en curso. Ajustes o anulaciones crean movimientos reversos.
4. Guardar nombre, codigo interno, barcode, unidad, precio, cantidad y total
   cuando aplique.
5. Las pantallas historicas leen snapshots; las FKs sirven para navegacion, no
   para recalcular historia.
6. `Quote` puede nacer desde `WorkSession`; `QuoteItem` puede apuntar a
   `Product`; `WorkSessionProduct` apunta a `Product` y al movimiento que
   genero; `InventoryMovement` mantiene FK fuerte a `Product`.
7. Ventas quedan implementadas como backend base desde Hito 26.1; pagos, caja,
   reservas, impuestos, lotes y costeo avanzado quedan fuera hasta hitos
   posteriores.
8. Endpoints futuros: productos en quote, productos en work session y busqueda
   de movimientos por origen.
9. Auditoria segura usa IDs, cantidades, estados, flags y stock anterior/nuevo,
   sin contenido clinico ni snapshots completos.
10. Esto alimenta cotizaciones con productos, atenciones en curso, historial de
    producto, dashboards de inventario y ventas.

## Secuencia recomendada

- Hito 25.1: productos en cotizaciones sin mover stock, completado.
- Hito 25.2: productos usados en atenciones con movimiento de inventario,
  completado.
- Hito 25.3: QA de conexion operacional, auditoria, permisos y regresion,
  completado.

## Cierre QA Hito 25.3

Validaciones confirmadas:

- Cotizaciones con productos no mueven stock.
- Generar PDF de cotizacion no mueve stock.
- Enviar, aceptar, rechazar o cancelar cotizacion no mueve stock.
- Atenciones con productos que controlan stock crean movimientos
  `WORK_SESSION_USE`.
- Correcciones de cantidad crean movimiento por diferencia; disminuciones y
  anulaciones usan `WORK_SESSION_USE_VOID`.
- Productos sin control de stock quedan registrados en atencion sin movimiento.
- Servicios realizados y productos usados se mantienen separados.
- Atenciones `COMPLETED` o `CANCELLED` bloquean mutaciones de productos usados.
- Historial y resumen de inventario exponen movimientos con
  `sourceType=WORK_SESSION` y `sourceId=WorkSessionProduct.id`.
- Permisos confirmados: `ADMIN` gestiona, `STAFF` asignado gestiona su
  atencion y `STAFF` no asignado recibe `403`.
- Auditoria y actividad visible existen con metadata segura, sin contenido
  clinico, snapshots completos, JWT, `passwordHash`, `storageKey` ni PDF.
- Ventas, pagos y caja no existian en Hito 25.3 y no se mezclaron con este
  flujo; ventas se agregaron despues como backend base en Hito 26.1.

Nota frontend historica: en Hito 25.3 `/work-sessions` todavia no permitia
gestionar productos usados en atencion; los endpoints quedaron validados por
API y la UI se completo despues en Hito 25.4.

## Cierre frontend Hito 25.4

La pantalla `/work-sessions` ya expone la gestion visual de productos usados en
atenciones:

- `Productos usados` vive como seccion independiente de `Servicios realizados`.
- El listado lee snapshots historicos de `WorkSessionProduct`: nombre, codigo
  interno, barcode, cantidad, unidad, precio snapshot, estado activo/anulado y
  movimiento inicial si existe.
- Agregar producto busca contra `/products?active=true` por nombre, codigo
  interno o barcode, muestra stock actual, unidad y `controlsStock`, y advierte
  que si controla stock se descontara al guardar.
- Corregir cantidad queda disponible solo en `IN_PROGRESS` y explica que el
  backend crea movimiento por diferencia si controla stock.
- Anular exige confirmacion visual y explica que si ya movio stock se creara
  reversa.
- Terminales `COMPLETED`/`CANCELLED` y lineas ya anuladas bloquean acciones
  visuales; el backend sigue siendo fuente de verdad para `403` de STAFF no
  asignado.
- Las mutaciones invalidan detalle/listado de atenciones y queries compartidas
  de productos, resumen e historial de inventario.

No se agregaron ventas, pagos, caja, reservas ni reglas backend nuevas en Hito
25.4; ventas backend base se agrego despues en Hito 26.1.
