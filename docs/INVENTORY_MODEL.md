# Inventory Model

## Objetivo

Este documento nacio como diseno tecnico para Hito 24.0: productos e
inventario simple. Desde Hito 24.1 tambien registra las decisiones de
implementacion backend ya aplicadas en Prisma, migracion y API.

El principio central es que el stock no se edita directamente desde el
formulario normal del producto. Todo cambio de stock debe pasar por una
operacion backend transaccional que actualiza `Product.currentStock` y crea un
`InventoryMovement` con stock anterior, stock nuevo, actor, fecha, motivo y
metadata segura.

## Lenguaje del dominio

| Termino | Significado |
| --- | --- |
| Producto | Bien vendible, dispensable o consumible por el negocio. Puede controlar stock o solo funcionar como catalogo comercial. |
| Categoria de producto | Agrupacion simple para ordenar busqueda, filtros y reportes. |
| Proveedor | Persona o empresa opcional relacionada con compras o reposicion. |
| Stock actual | Existencia denormalizada en `Product.currentStock`, protegida por servicio/transaccion. |
| Stock minimo | Umbral operativo para alertas de bajo stock. |
| Movimiento de inventario | Registro inmutable de toda entrada, ajuste, salida operacional o reversa. |
| Entrada de stock | Movimiento positivo, normalmente por compra o stock inicial. |
| Ajuste de stock | Correccion por conteo fisico, perdida, vencimiento, dano o error. |
| Codigo interno | Identificador propio del negocio para busqueda y operacion. |
| Codigo de barra | Identificador leido manualmente o con lector USB tipo teclado. No es fuente de verdad externa. |

## Entidades propuestas

### Product

| Campo | Tipo sugerido | Regla |
| --- | --- | --- |
| `id` | `String @id @default(cuid())` | ID interno. |
| `internalCode` | `String?` | Unico si existe. Recomendado para SKU interno. |
| `barcode` | `String?` | Unico si existe en producto activo. Se normaliza y no depende de API externa. |
| `name` | `String` | Obligatorio, buscable. |
| `brand` | `String?` | Marca opcional. |
| `categoryId` | `String?` | Categoria opcional. |
| `supplierId` | `String?` | Proveedor principal opcional. |
| `description` | `String?` | Descripcion corta. |
| `salePriceCents` | `Int` | Precio de venta en centavos, no negativo. |
| `unitCostCents` | `Int?` | Costo de referencia opcional, no negativo. No reemplaza costeo avanzado. |
| `controlsStock` | `Boolean` | Si `false`, no requiere movimientos para existencia y no aparece como bajo stock. |
| `currentStock` | `Decimal(12,3)` | Stock denormalizado. Solo cambia desde servicios de inventario. |
| `minimumStock` | `Decimal(12,3)` | Umbral para alertas; default `0`. |
| `unitOfMeasure` | `ProductUnitOfMeasure` | Unidad operativa. |
| `active` | `Boolean` | Productos inactivos no se seleccionan normalmente para venta o consumo. |
| `createdAt` / `updatedAt` | `DateTime` | Timestamps estandar. |

### ProductCategory

| Campo | Tipo sugerido | Regla |
| --- | --- | --- |
| `id` | `String @id @default(cuid())` | ID interno. |
| `name` | `String` | Nombre unico recomendado entre categorias activas. |
| `active` | `Boolean` | Permite ocultar sin perder historia. |
| `createdAt` / `updatedAt` | `DateTime` | Timestamps estandar. |

### Supplier

| Campo | Tipo sugerido | Regla |
| --- | --- | --- |
| `id` | `String @id @default(cuid())` | ID interno. |
| `name` | `String` | Obligatorio. |
| `contactName` | `String?` | Contacto opcional. |
| `phone` / `email` | `String?` | Datos opcionales. |
| `notes` | `String?` | Notas internas, no incluir en metadata de auditoria. |
| `active` | `Boolean` | Proveedores inactivos no aparecen por defecto. |
| `createdAt` / `updatedAt` | `DateTime` | Timestamps estandar. |

### InventoryMovement

| Campo | Tipo sugerido | Regla |
| --- | --- | --- |
| `id` | `String @id @default(cuid())` | ID interno. |
| `productId` | `String` | Producto afectado. |
| `type` | `InventoryMovementType` | Tipo controlado. |
| `quantityDelta` | `Decimal(12,3)` | Positivo para entradas, negativo para salidas/correcciones negativas. |
| `stockBefore` / `stockAfter` | `Decimal(12,3)` | Snapshot obligatorio para auditoria e historia visible. |
| `unitCostCents` | `Int?` | Snapshot opcional del costo asociado al movimiento. |
| `reason` | `InventoryMovementReason` | Motivo controlado. |
| `documentNumber` | `String?` | Guia, factura interna o referencia externa opcional. |
| `supplierId` | `String?` | Opcional, normalmente en compras. |
| `sourceType` | `InventoryMovementSourceType?` | Origen funcional, manual en MVP. |
| `sourceId` | `String?` | ID del origen futuro si aplica. |
| `notes` | `String?` | Observacion corta. No debe copiarse completa a `SystemEvent`. |
| `createdById` | `String` | Usuario autenticado que ejecuto la operacion. |
| `occurredAt` | `DateTime` | Fecha efectiva del movimiento; default backend time. |
| `createdAt` | `DateTime` | Fecha tecnica de registro. |

## Enums propuestos

```text
enum ProductUnitOfMeasure {
  UNIT
  BOX
  ML
  L
  G
  KG
  DOSE
  PACKAGE
  OTHER
}

enum InventoryMovementType {
  STOCK_IN
  ADJUSTMENT
  WORK_SESSION_USE
  WORK_SESSION_USE_VOID
  SALE_OUT
  SALE_VOID
  RETURN_IN
}

enum InventoryMovementReason {
  PURCHASE
  INITIAL_STOCK
  PHYSICAL_COUNT
  LOSS
  DAMAGE
  EXPIRATION
  RETURN
  REGISTRATION_ERROR
  ADMIN_CORRECTION
  OTHER
}

enum InventoryMovementSourceType {
  SALE
  SALE_ITEM
  WORK_SESSION
  QUOTE
  MANUAL
  ADJUSTMENT
}
```

`MANUAL_CORRECTION` no se recomienda como tipo inicial porque duplica
`ADJUSTMENT`. Para MVP, usar `type=ADJUSTMENT` con `reason=ADMIN_CORRECTION`
o `REGISTRATION_ERROR`.

## Relaciones

```mermaid
erDiagram
  PRODUCT_CATEGORY ||--o{ PRODUCT : groups
  SUPPLIER ||--o{ PRODUCT : may_supply
  PRODUCT ||--o{ INVENTORY_MOVEMENT : has
  SUPPLIER ||--o{ INVENTORY_MOVEMENT : may_origin
  USER ||--o{ INVENTORY_MOVEMENT : creates
  PRODUCT ||--o{ QUOTE_ITEM : quoted_as
  PRODUCT ||--o{ SALE_ITEM : sold_as
  WORK_SESSION ||--o{ INVENTORY_MOVEMENT : consumes
```

`ProductCategory`, `Supplier`, `Product` e `InventoryMovement` son relaciones
de negocio reales y deben modelarse con FK explicitas. `sourceType/sourceId`
sirve solo para trazabilidad reusable de origen futuro y no reemplaza las FK
principales cuando exista una relacion estable.

## Reglas de negocio

- Un producto puede existir sin codigo de barra.
- `barcode` debe ser unico si existe en un producto activo. Si se permite
  reusar codigos de productos inactivos, documentar la restriccion como indice
  parcial en PostgreSQL.
- `internalCode` debe ser unico si existe.
- En Hito 24.1, `barcode` e `internalCode` se protegen con indices unicos
  parciales PostgreSQL definidos manualmente en `migration.sql`, aplicando solo
  a productos activos y no a historicos inactivos.
- Un producto inactivo no se vende ni selecciona normalmente.
- Un producto sin control de stock puede cotizarse o venderse sin exigir
  existencias ni movimientos de inventario.
- Un producto sin control de stock no aparece en bajo stock, sin stock ni stock
  negativo.
- `currentStock` no se edita desde `PATCH /products/:id`.
- Toda entrada o ajuste crea un `InventoryMovement`.
- Todo movimiento guarda `stockBefore`, `quantityDelta` y `stockAfter`.
- No se borran movimientos desde API normal.
- Entradas de stock no aceptan cantidades negativas ni cero.
- Ajustes MVP reciben stock fisico final; el backend calcula el delta.
- No se permite stock negativo por defecto.
- Dejar preparada una configuracion futura `allowNegativeStock`, idealmente en
  `BusinessSettings` o en una politica de inventario dedicada.
- Cotizacion, PDF de cotizacion y cambio de estado de cotizacion no mueven
  stock.
- `WorkSession` mueve stock desde Hito 25.2 cuando se registra un producto usado
  en `WorkSessionProduct` y el producto tiene `controlsStock=true`.
- Venta debe rebajar stock al confirmar venta, no al pagar.
- Reversa por anulacion/devolucion debe crear movimiento inverso; nunca borrar
  o editar el movimiento original.

## Flujo de entrada de stock

1. Usuario `ADMIN` abre Ingreso de stock.
2. Busca producto por nombre, codigo interno o codigo de barra.
3. Ingresa cantidad positiva, motivo, proveedor/documento opcional,
   `unitCostCents` opcional y observacion corta.
4. Backend valida producto activo y `controlsStock=true`.
5. Backend ejecuta una transaccion:
   - lee producto con bloqueo o estrategia equivalente contra carreras;
   - calcula `stockBefore`, `quantityDelta` positivo y `stockAfter`;
   - actualiza `Product.currentStock`;
   - crea `InventoryMovement(type=STOCK_IN)`;
   - registra `SystemEvent` y `ActivityLog` seguros.
6. Respuesta devuelve producto actualizado y movimiento creado.

## Flujo de ajuste de stock

Decision MVP: la UI pide stock fisico final, no delta.

1. Usuario `ADMIN` abre Ajuste de stock.
2. Busca producto y ve stock actual.
3. Ingresa stock fisico contado, motivo controlado y observacion opcional.
4. Backend calcula `quantityDelta = physicalStock - currentStock`.
5. Si delta es cero, puede rechazar con `INVENTORY_ADJUSTMENT_NO_CHANGE` o
   permitir un movimiento informativo; para MVP se recomienda rechazarlo.
6. Si el resultado seria negativo y `allowNegativeStock=false`, rechazar.
7. Backend actualiza `Product.currentStock` y crea
   `InventoryMovement(type=ADJUSTMENT)` en la misma transaccion.

Esta forma reduce errores humanos: el usuario registra lo que vio fisicamente,
no debe calcular mentalmente si sumar o restar.

## Codigo de barra

El MVP soporta lectores USB tipo teclado. El lector escribe el codigo en el
input enfocado y normalmente envia Enter.

Reglas:

- El codigo de barra es identificador local, no fuente de verdad.
- VetLite guarda nombre, precio, stock y categoria en su propia base.
- No se depende de API externa de productos.
- Si el codigo existe, seleccionar el producto.
- Si no existe en Productos, ofrecer crear producto con `barcode` precargado.
- Si no existe en Ingreso de stock, ofrecer crear producto o informar que no
  existe segun permisos.
- Si no existe en Ajuste de stock, informar que no existe.
- En Venta, ofrecer crear producto o agregar item manual sin stock,
  segun el flujo comercial que se disene.
- Normalizar espacios y caracteres invisibles; no transformar codigos de forma
  destructiva.
- El input de escaneo debe aceptar escritura manual para etiquetas danadas o
  lectores no disponibles.

Una API externa de barcode puede evaluarse despues como ayuda opcional para
precargar nombre/marca, nunca como requisito ni fuente confiable de precio o
stock.

## Permisos

MVP recomendado:

| Accion | Permiso |
| --- | --- |
| Listar/buscar productos activos | `ADMIN` y `STAFF` |
| Ver detalle e historial de producto | `ADMIN` y `STAFF` |
| Crear/editar datos catalogo de producto | `ADMIN` |
| Activar/desactivar producto | `ADMIN` |
| Crear/editar categorias y proveedores | `ADMIN` |
| Ingresar stock | `ADMIN` |
| Ajustar stock | `ADMIN` |
| Ver costos (`unitCostCents`) | `ADMIN` |

`STAFF` puede buscar productos para flujos operativos futuros como venta o
cotizacion, pero no debe ajustar existencias en el MVP. Permisos finos quedan
para Hito 27.

## Auditoria y actividad visible

`SystemEvent` debe registrar eventos tecnicos/auditoria con metadata segura:

- `product.created`
- `product.updated`
- `product.deactivated`
- `inventory.stock_in_created`
- `inventory.adjustment_created`
- `inventory.movement_blocked`
- `inventory.barcode_lookup_missed`

Metadata segura sugerida:

- `productId`, `movementId`, `type`, `reason`;
- `quantityDelta`, `stockBefore`, `stockAfter`;
- flags `hasSupplier`, `hasDocumentNumber`, `hasNotes`;
- `sourceType`, `sourceId` cuando exista;
- nunca notas completas de proveedor, observaciones extensas, costos si el
  evento pudiera mostrarse a roles no autorizados, tokens ni datos clinicos.

`ActivityLog` debe mostrar historial visible en `PRODUCT` cuando el enum exista:
creacion, edicion de datos catalogo, entrada de stock, ajuste y desactivacion.
Tambien puede registrar actividad relacionada en proveedor si se implementa
historial para `SUPPLIER` en el futuro.

## Relacion con cotizaciones

- `QuoteItemType.PRODUCT` se usa funcionalmente desde Hito 25.1.
- `QuoteItem.productId` es opcional en esquema para historia/compatibilidad,
  pero requerido por backend cuando `itemType=PRODUCT`.
- El producto debe existir y estar activo al crear o editar la cotizacion.
- Los items snapshottean nombre, codigo interno, barcode, unidad y precio de
  venta; cantidad y total quedan en los campos historicos de `QuoteItem`.
- Cotizar, aceptar, rechazar, cancelar, imprimir o generar PDF no mueve stock ni
  reserva stock.
- Si se muestra disponibilidad al cotizar, es informativa y debe recalcularse al
  convertir a una venta.

El contrato completo esta en `docs/OPERATIONAL_LINKS_MODEL.md`.

## Relacion con ventas, pagos y caja

- `Sale` crea lineas propias con snapshot historico desde Hito 26.1.
- Stock se rebaja al confirmar venta o consumo, no al registrar pago.
- Pago, abono y caja no modifican inventario directamente.
- Si una venta se anula, se crea movimiento reverso (`SALE_VOID` o
  `RETURN_IN`) relacionado al origen; no se borra el `SALE_OUT`.
- `allowNegativeStock=false` debe bloquear confirmacion de venta cuando no hay
  stock suficiente para productos controlados.
- Hitos 26.0 y 26.1 definen e implementan la base en
  `docs/SALES_PAYMENTS_CASH_MODEL.md`: venta directa o desde cotizacion
  confirmada crea `SALE_OUT`; venta pendiente no descuenta ni reserva; venta
  desde atencion no vuelve a descontar productos ya movidos por
  `WorkSessionProduct`; pagos, abonos y caja quedan separados del inventario.

## Relacion futura con WorkSession

`WorkSessionService` registra servicios realizados y no mueve stock. El consumo
de productos se implemento en Hito 25.2 asi:

- usar `WorkSessionProduct`, separado de servicios;
- guardar `workSessionId`, `productId`, cantidad, snapshots de nombre,
  codigo/barcode, unidad y precio opcional, mas motivo/uso opcional;
- descontar stock al agregar el producto a una atencion `IN_PROGRESS`, no al
  completar la atencion;
- crear `InventoryMovementType.WORK_SESSION_USE` con
  `sourceType=WORK_SESSION` y `sourceId=WorkSessionProduct.id`;
- al corregir o quitar una linea que ya movio stock, crear movimiento reverso
  en vez de borrar el movimiento original;
- no exigir inventario para completar una atencion clinica salvo regla futura
  explicita.

Endpoints implementados:

- `GET /work-sessions/:id/products`.
- `POST /work-sessions/:id/products`.
- `PATCH /work-sessions/:id/products/:workSessionProductId`.
- `DELETE /work-sessions/:id/products/:workSessionProductId`.

Correcciones y anulaciones usan movimientos adicionales con
`sourceType=WORK_SESSION` y `sourceId=WorkSessionProduct.id`; la FK
`inventoryMovementId` de `WorkSessionProduct` conserva el movimiento inicial de
salida cuando existio.

Desde Hito 25.4, `/work-sessions` consume estos endpoints desde la UI:

- agrega productos usados con busqueda local por nombre, codigo interno o
  barcode sobre productos activos;
- muestra stock actual, unidad y si controla stock antes de guardar;
- advierte que productos con control de stock descuentan existencias al guardar;
- corrige cantidad y anula lineas solo en atenciones `IN_PROGRESS`;
- refresca productos, resumen de inventario e historial del producto afectado
  despues de cada mutacion para mostrar movimientos `WORK_SESSION_USE` y
  `WORK_SESSION_USE_VOID` sin recarga manual.

## Relacion futura con dashboard

Los datos de `Product` e `InventoryMovement` pueden alimentar:

- productos bajo stock (`controlsStock=true`, activo y `currentStock <= minimumStock`);
- productos sin stock (`currentStock = 0`);
- productos con stock negativo si algun dia se permite;
- ajustes recientes;
- productos con muchos ajustes en una ventana;
- entradas recientes;
- productos inactivos con stock;
- productos sin categoria;
- proveedores con reposicion reciente;
- vencimientos futuros si se agregan lotes.

## Decisiones tecnicas

### `currentStock` denormalizado

Recomendacion: guardar `currentStock` en `Product`.

Ventaja: listados, busquedas y alertas son simples y rapidos. Evita sumar todos
los movimientos para cada pantalla. Tradeoff: existe riesgo de desincronizacion
si alguien actualiza el campo fuera del servicio. La mitigacion es concentrar
cambios en un servicio transaccional, prohibir edicion desde DTO normal y cubrir
con pruebas.

### `quantityDelta`

Recomendacion: usar `quantityDelta` con signo y guardar `stockBefore/stockAfter`.

Ventaja: todas las operaciones usan una misma lectura matematica, y el historial
puede reconstruirse facilmente. Los campos `stockBefore/stockAfter` hacen
auditable cada movimiento sin recalcular.

### Ajuste por stock fisico final

Recomendacion: UI por stock final contado; backend calcula delta.

Ventaja: reduce errores operativos. El delta queda en el movimiento para
reportes, pero el usuario registra la realidad fisica.

### Lotes y vencimientos

Fuera del MVP. Agregar lotes implica `InventoryLot`, vencimientos, movimientos
por lote y reglas de seleccion. Se debe disenar cuando el negocio realmente lo
necesite.

### Costeo FIFO/promedio

Fuera del MVP. Guardar `unitCostCents` como snapshot opcional por producto y por
movimiento, sin prometer margen exacto ni valorizacion contable.

### Multi-bodega

Fuera del MVP. Una sola ubicacion logica para VetLite inicial. Multi-bodega
agregaria `Warehouse`, stock por bodega y movimientos de transferencia.

### API externa de barcode

Futuro opcional. Puede sugerir datos, pero no debe bloquear operacion ni
sobrescribir precios/costos/stock propios.

## Estado implementado en Hitos 24.1 y 24.2

- Modelos Prisma implementados: `Product`, `ProductCategory`, `Supplier` e
  `InventoryMovement`.
- Enums implementados: `ProductUnitOfMeasure`, `InventoryMovementType`,
  `InventoryMovementReason` e `InventoryMovementSourceType`; Hito 25.2 agrego
  `WORK_SESSION_USE` y `WORK_SESSION_USE_VOID`.
- `ActivityLogEntityType.PRODUCT` agregado para historial visible del producto.
- Endpoints backend implementados:
  - `GET/POST /products`
  - `GET/PATCH/DELETE /products/:id`
  - `GET/POST /products/categories`
  - `PATCH/DELETE /products/categories/:id`
  - `GET/POST /products/suppliers`
  - `PATCH/DELETE /products/suppliers/:id`
  - `GET /inventory/summary`
  - `POST /inventory/stock-in`
  - `POST /inventory/adjustments`
  - `GET /inventory/products/:productId/movements`
- `PATCH /products/:id` no acepta `currentStock`; el `ValidationPipe` lo
  rechaza como campo no permitido.
- Entrada y ajuste de stock usan transaccion Prisma con aislamiento
  `Serializable` y lectura `FOR UPDATE` del producto antes de calcular stock.
- Costos (`unitCostCents`) se devuelven a `ADMIN`; para `STAFF` se ocultan como
  `null` en productos y movimientos.
- `DELETE` de producto, categoria y proveedor se implementa como desactivacion
  logica para preservar historia.
- Frontend implementado en `/products`:
  - navegacion bajo el modulo `inventory`;
  - bloque de alertas/resumen de inventario con bajo stock, sin stock, stock
    negativo y ultimos movimientos;
  - workspace de productos con busqueda por nombre, marca, codigo interno o
    barcode, filtros por estado/categoria/proveedor y detalle;
  - formulario de producto que muestra `currentStock` como solo lectura y no lo
    envia en payload;
  - administracion basica de categorias y proveedores;
  - ingreso de stock y ajuste por stock fisico final conectados a `/inventory`;
  - historial por producto con fecha, tipo, cantidad, stock anterior/nuevo,
    motivo e indicadores de proveedor/documento/usuario;
  - input de barcode compatible con lector USB tipo teclado y mensaje claro
    cuando no hay producto local.
- La UI oculta/deshabilita acciones administrativas para `STAFF`, pero el
  backend sigue siendo la fuente de verdad con `403`.
- El resumen de inventario es solo lectura, disponible para `ADMIN` y `STAFF`,
  oculta costos para `STAFF` en movimientos recientes y solo considera productos
  activos con `controlsStock=true`.

## Fuera de alcance MVP

- Ventas, pagos, caja, boletas, facturas o SII.
- Reservas de stock.
- Consumo de productos en WorkSession.
- Lotes, vencimientos, numeros de serie y multi-bodega.
- Costeo FIFO, promedio ponderado o valorizacion contable.
- Importacion masiva o integraciones con proveedores.

## Riesgos y tradeoffs

- `currentStock` denormalizado exige disciplina tecnica; las pruebas deben
  asegurar que no exista endpoint que lo edite directo.
- Indices unicos con campos opcionales requieren decidir si aplican a todos los
  productos o solo activos.
- No permitir stock negativo evita ventas erroneas, pero puede bloquear flujos
  reales si el conteo esta atrasado. La configuracion futura debe ser explicita.
- Mostrar costos a `STAFF` puede exponer margen; ocultarlos en MVP.
- Barcode sin API externa es mas confiable y simple, pero exige carga manual de
  productos.
- No implementar lotes simplifica el MVP, pero limita alertas por vencimiento.

## Plan de hitos

### Hito 24.1: modelo y backend base

Estado: completado.

- Enums y modelos Prisma con migracion.
- Modulos backend `products` e `inventory`.
- CRUD de productos, categorias y proveedores.
- Endpoints de entrada y ajuste con transacciones.
- Busqueda por nombre, marca, codigo interno y barcode.
- Auditoria segura y ActivityLog de producto.
- Pruebas de reglas criticas de stock.

### Hito 24.2: frontend operativo

Estado: completado.

- Pantalla Productos con filtros y detalle.
- Ingreso de stock.
- Ajuste de stock por stock fisico final.
- Historial de producto.
- Busqueda/escaneo con lector USB tipo teclado.
- Mensajes claros para producto inactivo, sin stock y barcode no encontrado.

### Hito 24.3: QA y alertas iniciales

Estado: completado.

- `GET /inventory/summary` implementado con productos bajo stock, sin stock,
  stock negativo, ultimos movimientos y productos con mas ajustes recientes.
- Reglas del resumen: solo productos activos con `controlsStock=true`; bajo
  stock usa `currentStock <= minimumStock`; sin stock usa `currentStock = 0`;
  stock negativo usa `currentStock < 0`.
- Frontend `/products` muestra alertas informativas y Dashboard muestra una
  tarjeta simple de inventario.
- Las alertas no modifican stock; solo navegan a producto o historial.
- Regresion automatizada ampliada para resumen, permisos `STAFF`, exclusion de
  productos sin control de stock y actualizacion de alertas tras ingreso/ajuste.
- Documentar limites pendientes para Hito 25.

### Hito 25.3: QA de conexion operacional

Estado: completado.

- Cotizaciones, PDFs y transiciones de cotizacion siguen sin modificar
  `Product.currentStock` ni crear `InventoryMovement`.
- Productos usados en atenciones con `controlsStock=true` crean movimientos
  `WORK_SESSION_USE`; correcciones y anulaciones crean deltas/reversas
  `WORK_SESSION_USE_VOID` cuando corresponde.
- Productos usados con `controlsStock=false` quedan en `WorkSessionProduct` sin
  movimiento de inventario.
- Historial por producto y resumen de inventario exponen movimientos de
  atencion con `sourceType=WORK_SESSION` y
  `sourceId=WorkSessionProduct.id`.
- No se mezclaron ventas, pagos ni caja.
