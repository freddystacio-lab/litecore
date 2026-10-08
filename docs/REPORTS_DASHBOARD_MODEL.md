# Reports and Operational Dashboard Model

## Objetivo

Este documento define el diseno tecnico para reportes y dashboard operativo de
LiteCore/VetLite. Hito 29.0 fue documental. Hito 29.1 implementa el primer
endpoint backend read-only `GET /reports/dashboard`, sin Prisma, migraciones,
frontend ni exportaciones. Hito 29.2 conecta el Dashboard frontend a ese
endpoint, sin endpoints nuevos, Prisma, migraciones, exportaciones ni reportes
detallados.

El objetivo es dejar contratado:

- que debe ver un administrador al entrar al dashboard;
- que reportes son MVP y cuales pueden esperar;
- que fuentes de datos son confiables hoy;
- que permisos y limites de privacidad deben aplicarse;
- que endpoints futuros deberian existir;
- que criterios de QA hacen confiables los totales.

## Estado actual contrastado

### Dashboard actual

`frontend/src/pages/DashboardPage.tsx` consume desde Hito 29.2
`GET /reports/dashboard` para mostrar:

- estado del dia, rango UTC y hora de generacion;
- caja abierta/cerrada/sin caja, efectivo esperado cuando el backend lo
  entrega y ultima caja cerrada;
- ventas confirmadas, ventas pendientes como saldo separado, pagos activos por
  metodo y pagos anulados;
- inventario critico y ajustes recientes;
- citas por estado y atenciones en curso/cerradas;
- notificaciones no leidas por severidad accionable y categoria;
- estado tecnico de API/base de datos y datos basicos de sesion.

El frontend conserva `GET /health` y `GET /business-settings` como apoyo para
estado tecnico, moneda y contexto de sesion, pero el resumen operativo sale del
endpoint agregado de reportes. La UI no calcula diferencias de caja ni expone
metadata sensible; cuando el backend devuelve `null` por permisos muestra
`No disponible para tu rol`.

### Fuentes implementadas

| Area | Existe hoy | Fuente principal |
| --- | --- | --- |
| Ventas | Si | `Sale`, `SaleItem`, endpoints `/sales` |
| Pagos | Si | `Payment`, endpoints `/sales/:id/payments`, `/payments/:id/void` |
| Caja diaria | Si | `CashSession`, `CashMovement`, endpoints `/cash-sessions` |
| Inventario | Si | `Product`, `InventoryMovement`, `GET /inventory/summary` |
| Cotizaciones | Si | `Quote`, `QuoteItem`, conversion futura hacia venta |
| Atenciones | Si | `WorkSession`, `WorkSessionService`, `WorkSessionProduct` |
| Agenda | Si | `Appointment` / alias `Booking` |
| Notificaciones | Si | `Notification`, endpoint `/notifications` |
| Auditoria | Si | `SystemEvent`, `ActivityLog` |
| Permisos | Si | `ADMIN/STAFF`, registry canonico de permisos |

### Estados relevantes

- `Sale.status`: `DRAFT`, `PENDING`, `CONFIRMED`, `CANCELLED`, `VOIDED`.
- Pago activo: `Payment.voidedAt IS NULL`.
- Pago anulado: `Payment.voidedAt IS NOT NULL`.
- Caja: `CashSession.status` `OPEN` o `CLOSED`.
- Atencion: `WorkSession.status` `IN_PROGRESS`, `COMPLETED`, `CANCELLED`.
- Cita: `Appointment.status` `SCHEDULED`, `CONFIRMED`, `COMPLETED`,
  `CANCELLED`, `NO_SHOW`.
- Notificacion: `Notification.status` `UNREAD`, `READ`, `DISMISSED`.

## Principios

- El dashboard debe ayudar a operar el dia, no solo resumir historia.
- Los reportes deben usar definiciones explicitas: fuente, filtros, estado y
  exclusiones.
- Los montos deben separar venta confirmada, pago recibido, saldo pendiente y
  caja cerrada.
- Una venta `PENDING` no es ingreso confirmado.
- Un pago anulado no cuenta como ingreso activo.
- Una caja `CLOSED` no debe cambiar retroactivamente.
- El inventario se reporta desde `Product.currentStock` y
  `InventoryMovement`, no desde edicion manual de stock.
- Los productos usados en atencion no deben descontarse doble cuando se crea
  una venta desde esa atencion.
- `STAFF` no debe ver costos, margenes, reportes financieros sensibles ni
  exportaciones de datos personales.

## Dashboard operativo MVP

### Que debe ver un administrador al entrar

El primer viewport de `ADMIN` deberia mostrar un resumen del dia:

1. Estado de caja:
   - caja abierta/cerrada;
   - usuario y hora de apertura;
   - efectivo esperado actual si esta abierta;
   - ultima caja cerrada y diferencia si existe.
2. Ventas y pagos del dia:
   - ventas confirmadas del dia;
   - pagos activos recibidos hoy;
   - pagos por metodo;
   - saldo pendiente en ventas accesibles.
3. Operacion de hoy:
   - citas de hoy por estado;
   - atenciones en curso;
   - atenciones completadas/canceladas hoy.
4. Alertas accionables:
   - notificaciones `UNREAD` de severidad `ACTION_REQUIRED`, `WARNING` o
     `CRITICAL`;
   - productos bajo stock o sin stock;
   - ventas `PENDING` antiguas;
   - caja abierta desde un dia anterior.

La pantalla debe permitir navegar a las superficies existentes: Ventas, Caja,
Productos, Atenciones, Citas y Notificaciones.

### Vista STAFF

`STAFF` puede ver una version operativa acotada:

- citas de hoy y atenciones asignadas;
- caja abierta/cerrada solo como estado operativo;
- notificaciones visibles para su usuario/rol;
- alertas de inventario sin costos;
- ventas propias o vinculadas a atenciones asignadas, si el backend ya las
  permite.

`STAFF` no debe ver:

- costos de producto o movimientos;
- margen, utilidad o valorizacion de inventario;
- diferencias historicas amplias de caja;
- reportes financieros globales si no existe permiso futuro;
- referencias completas de pago;
- notas internas completas;
- snapshots comerciales completos innecesarios;
- datos clinicos sensibles completos;
- `storageKey`, tokens, hashes, JWT o secretos.

## Reportes MVP priorizados

### Prioridad 1: dashboard operativo del dia

Preguntas:

- Hay caja abierta?
- Cuanto se vendio y cobro hoy?
- Que esta pendiente de accion?
- Hay stock critico?
- Que atenciones o citas requieren seguimiento?

Metricas:

- ventas confirmadas del dia: `Sale.status=CONFIRMED` por `confirmedAt` o
  `issuedAt` definido por contrato de endpoint;
- pagos activos del dia: `Payment.voidedAt IS NULL` por `receivedAt`;
- caja actual: `CashSession.status=OPEN`;
- citas de hoy por `Appointment.startAt`;
- atenciones por `WorkSession.startedAt`/`closedAt`;
- notificaciones no leidas por `Notification.status=UNREAD`;
- stock bajo/sin stock desde `GET /inventory/summary`.

### Prioridad 2: reporte comercial

Preguntas:

- Cuanto se vendio en un rango?
- Cuanto esta confirmado, pendiente, cancelado o anulado?
- Cuanto se ha cobrado y cuanto queda pendiente?
- Que metodos de pago se usaron?

Metricas:

- total confirmado: suma de `Sale.totalCents` para `CONFIRMED`;
- pendiente operativo: ventas `PENDING`;
- saldo pendiente: `Sale.totalCents - pagos activos`;
- pagos por metodo: `Payment.method`;
- anulaciones: ventas `VOIDED` y pagos con `voidedAt`.

### Prioridad 3: reporte de caja

Preguntas:

- Que cajas fueron cerradas?
- Hubo diferencias?
- Que pagos y movimientos explican el cierre?

Metricas:

- cajas por rango: `CashSession.openedAt`/`closedAt`;
- `expectedCashCents`, `countedCashCents`, `differenceCents`;
- pagos por metodo de cada caja;
- movimientos administrativos activos/anulados;
- pagos anulados asociados antes del cierre.

### Prioridad 4: reporte de inventario

Preguntas:

- Que productos requieren reposicion?
- Que productos tuvieron mas movimientos?
- Que ajustes recientes necesitan revision?
- Que productos se venden o usan mas?

Metricas:

- bajo stock/sin stock: productos activos con `controlsStock=true`;
- movimientos por producto: `InventoryMovement`;
- ajustes recientes: `type=ADJUSTMENT`;
- salidas por venta: `type=SALE_OUT`;
- uso en atencion: `type=WORK_SESSION_USE`;
- productos mas vendidos/usados: `SaleItem` confirmado y
  `WorkSessionProduct` activo, separados para evitar doble lectura.

### Prioridad 5: reporte operativo

Preguntas:

- Cuantas atenciones se completaron o cancelaron?
- Que servicios se realizaron?
- Que productos se usaron en atenciones?
- Como se comporta la agenda?

Metricas:

- atenciones por estado y profesional: `WorkSession`;
- servicios realizados: `WorkSessionService`;
- productos usados: `WorkSessionProduct` activo/anulado;
- citas por estado: `Appointment`;
- no-show y cancelaciones: `Appointment.status`.

## Reportes que pueden esperar

- margen, utilidad y valorizacion contable;
- costeo FIFO/promedio ponderado;
- reportes tributarios, boletas, facturas, SII o libros legales;
- conciliacion bancaria automatica;
- cohortes avanzadas de clientes;
- retencion por mascota/tutor;
- reportes clinicos detallados;
- productividad individual con incentivos;
- multi-sucursal, multi-caja o multi-bodega;
- exportaciones masivas con datos personales o clinicos.

## Fuentes de datos y cuidado por metrica

| Metrica | Fuente | Confiabilidad | Cuidado |
| --- | --- | --- | --- |
| Ventas confirmadas | `Sale.status=CONFIRMED` | Alta | Definir si el rango usa `confirmedAt` o `issuedAt`; excluir `VOIDED`. |
| Ventas pendientes | `Sale.status=PENDING` | Alta | No contarlas como ingreso confirmado ni como stock reservado. |
| Pagos recibidos | `Payment` activo | Alta | Excluir `voidedAt`; revisar caja abierta/cerrada. |
| Saldo pendiente | `Sale.totalCents - pagos activos` | Alta | No usar pagos anulados; bloquear sobrepago ya existe. |
| Caja cerrada | `CashSession.CLOSED` | Alta | No recalcular retroactivo; usar snapshot de cierre. |
| Diferencia de caja | `differenceCents` | Alta | Solo existe al cerrar; exigir nota si distinto de cero. |
| Stock bajo | `Product.currentStock`, `minimumStock` | Alta si se respeta movimiento | Excluir productos sin control de stock. |
| Movimientos de stock | `InventoryMovement` | Alta | No borrar ni editar movimientos; separar venta y atencion. |
| Productos mas vendidos | `SaleItem` en ventas confirmadas | Media | Evitar contar ventas anuladas; separar productos ya movidos por atencion. |
| Productos usados | `WorkSessionProduct` activo | Media-alta | No duplicar con ventas desde atencion. |
| Atenciones completadas | `WorkSession.status=COMPLETED` | Alta | No exponer notas clinicas. |
| Citas de hoy | `Appointment.startAt` | Alta | Rangos con zona horaria del negocio. |
| Notificaciones no leidas | `Notification.status=UNREAD` | Alta | Respetar visibilidad por usuario/rol. |

## Permisos y privacidad

### Permisos actuales

`ADMIN` puede ver reportes MVP completos cuando exista `reports.view`.

`STAFF` puede ver informacion operativa acotada, segun permisos actuales y
ownership/asignacion:

- agenda y atenciones operativas;
- ventas propias o asignadas cuando el backend ya lo permite;
- caja en modo consulta;
- inventario sin costos;
- notificaciones visibles para su usuario/rol.

### Permisos futuros recomendados

- `reports.view`: requerido para abrir pagina `Reportes` y consultar endpoints
  agregados.
- `exports.personal_data`: requerido para exportar datos personales,
  comerciales sensibles o cualquier archivo con clientes/sujetos identificados.
- `audit.view`: futuro para ver auditoria o reportes sensibles de seguridad.

El registry actual ya contiene `reports.view` y `exports.personal_data`.
`ADMIN` los incluye; `STAFF` no los incluye.

### Datos que deben ocultarse o acotarse

No exponer en dashboard ni reportes generales:

- contenido clinico completo: notas, diagnostico, tratamiento;
- notas internas completas de ventas, pagos, caja, proveedores o recordatorios;
- referencias completas de pago;
- numeros completos de tarjeta o datos de pasarela;
- costos, margen o valorizacion a roles no autorizados;
- `storageKey`, rutas internas, tokens, hashes, JWT o secretos;
- snapshots completos de cotizaciones, ventas, documentos o items si basta con
  agregados;
- metadata completa de notificaciones.

### Auditoria requerida

Cuando se implementen reportes y exportaciones:

- `report.viewed` para vistas sensibles o financieras;
- `report.exported` para exportaciones generales;
- `export.personal_data` para exportaciones con datos personales;
- metadata segura: tipo de reporte, filtros, rango, conteos y formato;
- no guardar filas exportadas, notas completas ni referencias completas.

## Endpoints futuros

Los endpoints no se implementan en este hito. Deben vivir en un modulo futuro
`reports` y respetar `@Roles`/permisos por accion cuando exista guard fino.

### `GET /reports/dashboard`

Estado desde Hito 29.1: implementado como backend MVP read-only.

Filtros:

- `date` opcional en formato `YYYY-MM-DD`.
- Si se omite, usa el dia actual UTC del servidor.
- El rango normalizado usa inicio del dia inclusivo y fin del dia exclusivo:
  `from <= fecha < to`.
- La zona horaria de negocio queda para una mejora posterior; la respuesta
  documenta `timeZone: "UTC"`.

Respuesta resumida esperada:

- `businessDate`;
- `cash`: estado, caja abierta, efectivo esperado, ultima diferencia;
- `sales`: ventas confirmadas, ventas pendientes, anulaciones recientes;
- `payments`: total activo, total por metodo, pagos anulados;
- `operations`: citas de hoy, atenciones en curso/completadas/canceladas;
- `inventory`: conteos bajo stock/sin stock;
- `notifications`: no leidas por severidad/categoria;
- `generatedAt`.

Contrato implementado:

- `cash`: estado `OPEN`/`CLOSED`/`NONE`, caja abierta actual, `openedAt`,
  `expectedCashCents` solo para `ADMIN`, ultima caja cerrada y
  `differenceCents` solo para `ADMIN`.
- `sales`: ventas `CONFIRMED` por `confirmedAt` dentro del rango; ventas
  `PENDING` por `issuedAt` dentro del rango con saldo pendiente separado.
  `DRAFT`, `CANCELLED` y `VOIDED` no cuentan como venta confirmada.
- `payments`: pagos activos por `receivedAt` y `voidedAt IS NULL`; pagos
  anulados por `voidedAt` dentro del rango como conteo/monto separado.
- `inventory`: productos activos con `controlsStock=true` para bajo stock,
  sin stock y stock negativo; no expone costos.
- `operations`: citas del dia por `Appointment.startAt`, atenciones en curso y
  atenciones completadas/canceladas por `closedAt`.
- `notifications`: conteos agregados visibles para el actor por estado
  `UNREAD`, severidades accionables y categorias; no expone metadata,
  `dedupeKey` ni detalles.

Permisos implementados:

- `ADMIN`: vista completa del dashboard operativo.
- `STAFF`: vista acotada. Ventas y pagos se limitan a ventas creadas por el
  usuario o vinculadas a una `WorkSession` asignada; atenciones se limitan al
  profesional; caja muestra estado pero enmascara efectivo esperado y
  diferencias; inventario no expone costos; notificaciones respetan visibilidad
  por usuario/rol.

### `GET /reports/sales`

Filtros:

- `from`, `to`;
- `status`;
- `method`;
- `serviceId`;
- `productId`;
- `professionalId`.

Respuesta resumida esperada:

- rango normalizado;
- totales por estado de venta;
- total confirmado;
- total pendiente;
- total pagado activo;
- saldo pendiente;
- pagos por metodo;
- anulaciones de ventas y pagos;
- filas compactas por venta, sin notas completas ni referencias completas.

### `GET /reports/cash`

Filtros:

- `from`, `to`;
- `status`;
- `method`.

Respuesta resumida esperada:

- cajas abiertas/cerradas;
- totales esperados/contados/diferencias;
- cierres con diferencia;
- pagos por metodo;
- movimientos administrativos por tipo;
- filas compactas por caja.

### `GET /reports/inventory`

Filtros:

- `from`, `to`;
- `productId`;
- `status` opcional para bajo stock/sin stock/inactivo;
- `method` no aplica.

Respuesta resumida esperada:

- conteos bajo stock, sin stock y stock negativo;
- movimientos por tipo;
- productos con mas salidas por venta;
- productos mas usados en atenciones;
- ajustes recientes;
- filas compactas por producto/movimiento;
- costos solo para roles autorizados.

### `GET /reports/operations`

Filtros:

- `from`, `to`;
- `status`;
- `serviceId`;
- `professionalId`.

Respuesta resumida esperada:

- citas por estado;
- atenciones por estado;
- servicios realizados;
- productos usados en atenciones;
- tiempos o conteos operativos agregados;
- filas compactas sin contenido clinico sensible.

## Frontend futuro

### Evolucion del dashboard

Desde Hito 29.2 el dashboard principal ya evoluciono en la misma ruta `/`, con
cards KPI y bloques de accion:

- primera fila: caja, ventas/pagos, agenda/atenciones, alertas;
- segunda fila: inventario, notificaciones, saldos pendientes, ultimos eventos
  relevantes;
- estados de carga/error/vacio por bloque;
- boton de refrescar y filtro de dia conservadores;
- navegacion directa a pantallas existentes.

No debe ser landing ni UI comercial. Debe ser software operativo denso,
escaneable y responsive.

### Pagina `Reportes`

Una pagina futura `/reports` deberia incluir:

- tabs o secciones: Comercial, Caja, Inventario, Operacion;
- filtros de rango claros: hoy, 7 dias, mes actual, rango custom;
- tablas compactas con orden inicial util;
- cards KPI sobre cada reporte;
- estado vacio cuando no hay datos;
- estado de error con mensajes de permisos/validacion;
- exportacion futura CSV/Excel/PDF solo cuando exista permiso;
- responsive mobile con filtros colapsables y tablas desplazables dentro del
  contenedor, sin overflow global.

### Exportaciones futuras

Formatos sugeridos:

- CSV para datos tabulares simples;
- Excel para cierre comercial/caja/inventario;
- PDF para resumen ejecutivo o cierre diario no editable.

Exportaciones MVP recomendadas:

1. Reporte comercial por rango.
2. Cierre de caja por rango o caja individual.
3. Inventario bajo/sin stock.
4. Movimientos de inventario por producto.
5. Atenciones por rango.

Toda exportacion con clientes, sujetos o datos personales requiere
`exports.personal_data` y auditoria.

## QA y exactitud

### Criterios generales

- Totales monetarios en centavos enteros.
- Rangos `from`/`to` inclusivos/exclusivos documentados; recomendado
  `from <= createdAt < to`.
- Zona horaria del negocio desde `BusinessSettings.timeZone`.
- Respuestas deben incluir `generatedAt` y rango normalizado.
- Los endpoints deben validar filtros desconocidos y estados invalidos.
- `STAFF` debe recibir `403` o respuesta acotada, nunca datos sensibles por
  accidente.

### Reglas por dominio

- Ventas `DRAFT`, `PENDING`, `CANCELLED` y `VOIDED` no cuentan como venta
  confirmada activa.
- Venta pendiente no cuenta como ingreso confirmado.
- Pago anulado no cuenta como ingreso activo.
- Saldo pendiente se calcula solo con pagos activos.
- Caja cerrada no se muta ni se recalcula silenciosamente.
- Reporte de caja historico usa snapshots de cierre para esperado/contado/
  diferencia.
- Inventario usa movimientos y `currentStock` protegido, no edicion directa.
- Productos de `WorkSessionProduct` convertidos a venta como `ALREADY_MOVED`
  no generan doble descuento ni doble conteo de salida si el reporte mezcla
  ventas y atenciones.
- Atenciones completadas no exponen ficha clinica completa.
- Notificaciones no exponen metadata completa ni `dedupeKey`.

### Casos QA recomendados para implementacion futura

- `ADMIN` ve dashboard con ventas, pagos, caja, inventario y notificaciones.
- `STAFF` no ve costos, margen, diferencias historicas amplias ni reportes
  financieros globales.
- Venta `PENDING` con pago parcial aparece como saldo pendiente, no como venta
  confirmada.
- Pago anulado desaparece del total activo y queda en conteo de anulados.
- Caja `CLOSED` mantiene diferencia historica aunque se intente anular pago
  vinculado.
- Producto bajo stock aparece si `currentStock <= minimumStock` y
  `controlsStock=true`.
- Producto sin control de stock no aparece en bajo stock.
- Venta desde atencion no duplica consumo de inventario.
- Exportar con datos personales sin permiso devuelve `403`.
- Auditoria de exportacion no guarda filas ni notas completas.

## Secuencia recomendada de implementacion

1. Backend `GET /reports/dashboard` read-only. Completado en Hito 29.1.
2. Evolucion de `DashboardPage` con datos operativos del dia. Completado en
   Hito 29.2.
3. Backend `GET /reports/sales` y `GET /reports/cash`.
4. Pagina `/reports` con Comercial y Caja.
5. Backend `GET /reports/inventory` y `GET /reports/operations`.
6. Exportaciones CSV/Excel/PDF con permisos y auditoria.

No mezclar en el primer hito:

- documentos tributarios;
- pasarelas;
- costeo contable;
- roles dinamicos;
- exportaciones masivas;
- reportes clinicos completos.
