# Domain Model

## Para que sirve este documento

Este documento explica el modelo de negocio de VetLite en lenguaje entendible. Sirve para conectar conversaciones de producto con el esquema de base de datos y para que futuras APIs, pantallas y reportes usen el mismo vocabulario.

## Giro LiteCore

Desde Hito 26.2, VetLite se entiende como el primer preset veterinario sobre
LiteCore. Este documento conserva los nombres actuales del esquema porque
siguen siendo el contrato implementado, pero distingue nombres LiteCore
propuestos para una migracion tecnica futura.

Desde Hito 26.3, el plan tecnico de esa migracion vive en
`docs/LITECORE_MIGRATION_PLAN.md`. Hasta que una migracion se implemente y pase
QA, los nombres actuales de Prisma, rutas y DTOs siguen siendo el contrato real
del sistema.

Desde Hito 27.0, el modelo objetivo de roles y permisos finos vive en
`docs/ROLE_PERMISSION_MODEL.md`. El contrato implementado sigue siendo
`UserRole.ADMIN` y `UserRole.STAFF`; los permisos por accion y roles base como
`OWNER`, `PROFESSIONAL`, `CASHIER`, `WAREHOUSE` o `ACCOUNTANT` quedan
documentados como evolucion futura.

Desde Hito 28.0, el modelo objetivo de notificaciones y automatizaciones vive
en `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`. Desde Hito 28.1 existe el modelo
Prisma `Notification` y API backend in-app protegida; reglas automaticas,
frontend y canales externos siguen fuera de alcance hasta hitos posteriores.

Desde Hito 30.0, el diagnostico tecnico de privacidad y datos personales vive
en `docs/PRIVACY_DATA_PROTECTION_MODEL.md`. No agrega modelos Prisma, pero
clasifica las entidades actuales por datos personales directos, indirectos,
potencialmente sensibles, secretos tecnicos y datos financieros/comerciales, y
propone los hitos futuros para finalidades, derechos de titulares,
exportaciones, bloqueo/anonimizacion, retencion e incidentes.

Desde Hito 30.2, `BusinessSettings` incluye `privacySettings` como JSON
estructurado no secreto para contacto de privacidad, version/fecha de politica,
finalidades, proveedores, canales, retencion general e instrucciones para
solicitudes. No redacta politica legal definitiva ni implementa solicitudes,
exportacion, bloqueo o anonimizacion de titulares.

Desde Hito 30.3A, `PrivacyRequest` registra solicitudes internas de derechos de
titulares en `/privacy-requests`. Es backend ADMIN-only, deriva actores y
resolucion desde el servidor, audita metadata minima y no ejecuta exportacion,
bloqueo, supresion, anonimizacion, portal publico ni emails.

| Nombre actual implementado | Nombre LiteCore propuesto | Label VetLite visible | Decision actual |
| --- | --- | --- | --- |
| Tutor | Customer | Tutor | Hito 26.4B agrega `/customers` como alias backend compatible; `Tutor` sigue siendo modelo fisico y label VET. |
| Pet | Subject | Mascota | Hito 26.4C agrega `/subjects` como alias backend compatible; `customerId` se mapea temporalmente a `tutorId`, y `Pet` sigue siendo modelo fisico y label VET. |
| Appointment | Booking | Cita | Hito 26.4D agrega `/bookings` como alias backend compatible; `subjectId` se mapea temporalmente a `petId`, y `Appointment` sigue siendo modelo fisico y label VET. |
| ClinicalRecord | SubjectRecord | Ficha clinica | Hito 26.4E agrega `/subject-records` como alias backend compatible; `subjectId` se mapea temporalmente a `petId`, y `ClinicalRecord` sigue siendo modelo fisico y label VET. |
| Reminder | Reminder o FollowUp | Recordatorio | Mantener `Reminder` por ahora. |
| WorkSession | WorkSession | Atencion | Mantener como entidad core operacional. |
| Service | Service | Servicio | Mantener como core. |
| Product | Product | Producto | Mantener como core. |
| Quote | Quote | Cotizacion | Mantener como core comercial. |
| Sale | Sale | Venta | Mantener como core comercial. |

## Lenguaje del dominio

| Termino | Significado |
| --- | --- |
| Tutor | Persona responsable de una o mas mascotas. Puede tener telefono, email, direccion y notas. |
| Mascota | Paciente atendido por la veterinaria. Siempre pertenece a un tutor. |
| Subject | Nombre LiteCore para la mascota, paciente, perfil o activo atendido. En el backend actual es un alias API sobre `Pet`. |
| Servicio | Tipo de atencion ofrecida, por ejemplo consulta, vacuna o grooming. |
| Producto | Bien vendible, dispensable o consumible. Puede controlar stock o funcionar solo como catalogo. |
| Categoria de producto | Agrupacion simple para organizar productos. |
| Proveedor | Contacto opcional asociado a compras o reposicion de productos. |
| Movimiento de inventario | Registro inmutable que explica todo cambio de stock de un producto. |
| Cita | Bloque de agenda para atender una mascota en una fecha y hora. |
| Booking | Nombre LiteCore para una reserva de tiempo. En el backend actual es un alias API sobre `Appointment` y persiste `petId`. |
| Consulta o atencion | Trabajo realmente realizado, representado internamente por `WorkSession`; puede nacer con o sin cita. |
| Cotizacion | Propuesta comercial futura para servicios, productos o items manuales. Puede ser formal o rapida, pero ambas usan la misma entidad propuesta `Quote`. |
| Cotizacion rapida | Modo de creacion simplificado de una cotizacion; puede partir sin cliente completo y guardar snapshots minimos. |
| Venta | Cargo comercial interno por productos, servicios o items manuales. Puede nacer directa, desde cotizacion aceptada o desde atencion completada. |
| Item de venta | Linea historica de una venta. Guarda snapshots propios y define si mueve stock, ya fue movido por atencion o no aplica inventario. |
| Pago | Dinero recibido contra una venta. Puede cubrir total o ser un abono parcial. No modifica inventario. |
| Caja diaria | Turno de caja abierto/cerrado que agrupa pagos y movimientos administrativos. |
| Movimiento de caja | Ingreso o egreso administrativo manual de caja, separado de inventario. |
| Anulacion o reversa | Accion trazable que invalida una venta, pago o movimiento sin borrarlo fisicamente. |
| Ficha clinica | Registro de atencion, diagnostico, tratamiento o notas medicas. |
| SubjectRecord | Nombre LiteCore para una ficha o registro del sujeto. En el backend actual es un alias API sobre `ClinicalRecord` y persiste `petId`. |
| Recordatorio | Pendiente futuro asociado a una mascota y opcionalmente a una cita. |
| Configuracion del negocio | Datos editables del negocio como nombre, contacto, moneda, zona horaria, colores basicos, nombres visibles y flags futuros. |
| Campo personalizado | Definicion creada por el negocio para capturar un dato extra en una entidad soportada. |
| Valor personalizado | Valor guardado para un campo personalizado en un registro concreto. |
| Archivo adjunto | Metadata de un archivo asociado a una entidad del negocio. El archivo vive en almacenamiento local para el MVP. |
| Foto principal de mascota | Adjunto `PHOTO` marcado como `isPrimary=true` para una mascota. |
| Galeria multimedia | Presentacion reusable de adjuntos visuales y documentos por `entityType` + `entityId`. |
| Usuario | Persona interna que opera el sistema. Puede crear citas o fichas. |
| Token de reset | Credencial temporal para cambiar password sin guardar el token plano. |
| Token revocado | Registro tecnico de un JWT que ya no debe aceptarse. Guarda solo hash del `jti`. |
| Evento de sistema | Registro tecnico, de seguridad o auditoria para trazabilidad. |
| Historial de actividad | Registro visible para usuario final sobre lo que paso en una entidad de negocio. |
| Notificacion | Aviso interno futuro con destinatario, severidad, categoria, estado leido/no leido y referencia a una entidad. No reemplaza `ActivityLog` ni `SystemEvent`. |
| Regla de notificacion | Condicion futura que genera o actualiza una notificacion de forma idempotente, por ejemplo stock bajo o recordatorio vencido. |
| Automatizacion | Tarea futura que ejecuta una accion o muta datos bajo reglas auditables; debe separarse de una notificacion informativa. |
| Solicitud de privacidad | Registro interno `PrivacyRequest` para acceso, rectificacion, supresion, oposicion, portabilidad, bloqueo u otros casos acotados. No ejecuta acciones legales automaticas y requiere validacion legal para plazos, identidad y comunicaciones. |
| Bloqueo de datos | Estado o marca futura para suspender tratamientos especificos sin romper historia operacional o comercial. Requiere validacion legal. |
| Anonimizacion | Proceso futuro para reducir identificabilidad preservando integridad historica cuando corresponda. Requiere validacion legal por caso. |

## Entidades actuales

| Entidad | Campos principales | Comentario |
| --- | --- | --- |
| User | `name`, `email`, `passwordHash`, `role`, `active`, `lastLoginAt` | Base para identidad interna y trazabilidad. `passwordHash` no guarda password plano. |
| PasswordResetToken | `userId`, `tokenHash`, `expiresAt`, `usedAt`, `createdAt` | Token temporal de recuperacion. Guarda solo hash del token y permite uso unico. |
| AuthRevokedToken | `userId`, `jtiHash`, `expiresAt`, `revokedAt`, `createdAt` | Revocacion simple de JWT. Guarda solo hash del `jti`, nunca el JWT plano. |
| Tutor | `firstName`, `lastName`, `phone`, `email`, `address` | Cliente humano responsable. |
| Pet | `name`, `species`, `breed`, `sex`, `birthDate`, `weightKg` | Paciente operacional y clinico. |
| Service | `name`, `durationMinutes`, `priceCents`, `active` | Catalogo de servicios agendables. |
| Product | `internalCode`, `barcode`, `name`, `salePriceCents`, `controlsStock`, `currentStock`, `minimumStock`, `unitOfMeasure`, `active` | Producto vendible, dispensable o consumible. `currentStock` esta denormalizado y protegido por movimientos de inventario. |
| ProductCategory | `name`, `active` | Categoria para ordenar productos. |
| Supplier | `name`, contacto opcional, `active` | Proveedor opcional para compras/reposicion. |
| InventoryMovement | `productId`, `type`, `quantityDelta`, `stockBefore`, `stockAfter`, `reason`, `createdById`, `occurredAt` | Movimiento inmutable. Toda entrada o ajuste de stock debe crear uno. |
| Appointment | `startAt`, `endAt`, `reason`, `status` | Agenda y seguimiento de asistencia. |
| WorkSession | `status`, `startedAt`, `closedAt`, relaciones y snapshots historicos | Atencion real realizada, con cita opcional y una ficha clinica principal opcional mientras esta en curso. |
| WorkSessionService | `workSessionId`, `serviceId`, snapshots de servicio, `quantity`, `createdAt` | Servicio realizado con referencia viva e historia minima preservada. |
| Quote | `number`, `status`, `creationMode`, relaciones opcionales, snapshots, vigencia, totales, observaciones | Cotizacion formal o rapida. No genera venta, pago ni movimiento de stock. |
| QuoteItem | `quoteId`, `itemType`, `serviceId` opcional, `productId` opcional, snapshots de producto opcionales, descripcion, cantidad, precio unitario snapshot, total snapshot, orden | Linea historica de cotizacion para servicios, productos o items manuales. |
| Sale | `number`, `status`, origen, relaciones opcionales, snapshots, totales, fechas de confirmacion/anulacion | Venta interna implementada en backend base. Puede venir de cotizacion, atencion o venta directa. |
| SaleItem | `saleId`, `itemType`, origen de linea, snapshots, cantidad, precio, total, manejo de stock | Linea historica de venta para servicios, productos o manuales. |
| Payment | `saleId`, `cashSessionId?`, metodo, monto, referencia/nota opcional, fecha de recepcion, receptor, anulacion opcional | Pago o abono interno contra una venta. Desde Hito 26.11 exige caja abierta para crearse y queda asociado a la caja vigente. No se borra; se anula. |
| CashSession | `status`, apertura, cierre, monto inicial, efectivo esperado/contado, diferencia | Turno de caja implementado en Hito 26.11 para cierre diario. |
| CashMovement | `cashSessionId`, tipo, monto, motivo, anulacion opcional | Movimiento administrativo implementado en Hito 26.11 para caja abierta. |
| WorkSessionProduct | `workSessionId`, `productId`, cantidad, snapshots, movimiento inicial opcional, creador, corrector y anulador | Producto usado o consumido en una atencion. Se mantiene separado de `WorkSessionService`. |
| ClinicalRecord | `title`, `notes`, `diagnosis`, `treatment`, `workSessionId` opcional unico | Historial clinico simple; puede existir independiente o como ficha principal de una atencion. |
| Reminder | `title`, `dueAt`, `status`, `notes` | Seguimiento futuro. |
| BusinessSettings | `businessName`, `currencyCode`, `timeZone`, contacto, colores, labels, modulos, flags de seguridad, `privacySettings` | Configuracion singleton editable del negocio. Vive en base de datos y queda separada de `.env`; privacidad guarda configuracion no secreta y sujeta a validacion legal. |
| CustomFieldDefinition | `entityType`, `key`, `label`, `fieldType`, `required`, `active`, `options`, `sortOrder` | Catalogo de campos extra configurables por negocio. |
| CustomFieldValue | `fieldDefinitionId`, `entityType`, `entityId`, `value` | Valor de un campo personalizado para un registro concreto. |
| Attachment | `entityType`, `entityId`, `category`, `fileName`, `mimeType`, `sizeBytes`, `storageKey`, `isPrimary` | Metadata de adjuntos reutilizables. No guarda bytes ni base64; el archivo se guarda en `backend/uploads/` para MVP. |
| SystemEvent | `category`, `severity`, `action`, `message`, `requestId` | Bitacora tecnica y base de auditoria. |
| ActivityLog | `entityType`, `entityId`, `actorUserId`, `action`, `title`, `metadata`, `createdAt` | Historial visible para usuario final. Separado de `SystemEvent`. |
| Notification | `category`, `severity`, `title`, `summary`, `status`, `recipientUserId`, `recipientRole`, entidad relacionada, `sourceAction`, `dedupeKey`, metadata segura, `readAt`, `dismissedAt` | Backend MVP de avisos internos in-app. Sin frontend, canales externos ni reglas automaticas todavia. |
| PrivacyRequest | `type`, `status`, solicitante, titular, `customerId`, descripcion, notas internas, resumen de resolucion, fechas y actores | Registro administrativo interno de solicitudes de titulares. Solo `ADMIN` administra; no guarda adjuntos ni documentos de identidad. |

## Relaciones principales

```mermaid
erDiagram
  TUTOR ||--o{ PET : has
  PET ||--o{ APPOINTMENT : has
  PET ||--o{ WORK_SESSION : receives
  TUTOR ||--o{ WORK_SESSION : responsible_for
  USER ||--o{ WORK_SESSION : performs
  APPOINTMENT ||--o| WORK_SESSION : may_start
  WORK_SESSION ||--o{ WORK_SESSION_SERVICE : includes
  WORK_SESSION ||--o{ WORK_SESSION_PRODUCT : uses
  SERVICE ||--o{ WORK_SESSION_SERVICE : performed_as
  PRODUCT_CATEGORY ||--o{ PRODUCT : groups
  SUPPLIER ||--o{ PRODUCT : may_supply
  PRODUCT ||--o{ INVENTORY_MOVEMENT : has
  PRODUCT ||--o{ QUOTE_ITEM : quoted_as
  PRODUCT ||--o{ WORK_SESSION_PRODUCT : used_as
  SUPPLIER ||--o{ INVENTORY_MOVEMENT : may_origin
  USER ||--o{ INVENTORY_MOVEMENT : creates
  TUTOR ||--o{ QUOTE : requests
  PET ||--o{ QUOTE : may_receive
  WORK_SESSION ||--o{ QUOTE : may_origin
  QUOTE ||--o| SALE : may_convert_to
  WORK_SESSION ||--o| SALE : may_charge
  TUTOR ||--o{ SALE : may_buy
  PET ||--o{ SALE : may_receive
  SALE ||--o{ SALE_ITEM : contains
  SALE ||--o{ PAYMENT : receives
  CASH_SESSION ||--o{ PAYMENT : groups
  CASH_SESSION ||--o{ CASH_MOVEMENT : includes
  USER ||--o{ QUOTE : creates
  QUOTE ||--o{ QUOTE_ITEM : contains
  SERVICE ||--o{ QUOTE_ITEM : quoted_as
  WORK_SESSION ||--o| CLINICAL_RECORD : produces
  WORK_SESSION ||--o{ REMINDER : creates
  PET ||--o{ CLINICAL_RECORD : has
  PET ||--o{ REMINDER : has
  SERVICE ||--o{ APPOINTMENT : schedules
  USER ||--o{ APPOINTMENT : creates
  USER ||--o{ CLINICAL_RECORD : creates
  USER ||--o{ SYSTEM_EVENT : triggers
  USER ||--o{ ACTIVITY_LOG : performs
  USER ||--o{ PASSWORD_RESET_TOKEN : requests
  USER ||--o{ AUTH_REVOKED_TOKEN : revokes
  USER ||--o{ PRIVACY_REQUEST : creates
  USER ||--o{ PRIVACY_REQUEST : resolves
  TUTOR ||--o{ PRIVACY_REQUEST : may_reference
  APPOINTMENT ||--o{ REMINDER : can_create
  PET ||--o{ ATTACHMENT : can_have
  CUSTOM_FIELD_DEFINITION ||--o{ CUSTOM_FIELD_VALUE : defines
```

`BusinessSettings` no aparece conectado a otras entidades porque describe al negocio completo mediante una fila singleton `default`.

`CustomFieldValue` apunta al registro destino mediante `entityType` y `entityId`. No tiene una llave foranea directa a cada tabla de negocio porque puede apuntar a distintos modelos; la API valida que el registro exista antes de guardar valores.

`ActivityLog` apunta al registro destino mediante `entityType` y `entityId`. No tiene una llave foranea directa a cada tabla de negocio porque puede mostrar actividad de tutores, mascotas, citas, servicios, fichas clinicas, recordatorios o campos personalizados desde una sola tabla.

`Attachment` tambien usa referencia polimorfica (`entityType` + `entityId`) para poder servir a mascotas ahora y a tutores, citas, fichas clinicas, recetas, consentimientos, examenes y documentos mas adelante. La API valida que las entidades existentes del MVP existan antes de guardar adjuntos.

`WorkSession` conserva relaciones vivas con mascota, tutor responsable y
profesional, pero tambien copia nombre y contacto esenciales en campos snapshot.
Editar esos registros despues no reescribe la historia de la atencion.

`ClinicalRecord.workSessionId` es opcional y unico cuando existe. Esto permite
fichas independientes, pero protege que una `WorkSession` tenga como maximo una
ficha clinica principal para su cierre.

`WorkSessionService` conserva el ID del servicio para mantener la relacion con
el catalogo, pero tambien copia su nombre, descripcion opcional y precio
unitario opcional. Asi se puede entender lo realizado aunque el catalogo cambie
despues.

Relaciones de cotizaciones:

- `Quote` puede apuntar opcionalmente a `Tutor`, `Pet` y `WorkSession`.
- `Quote` siempre apunta a `User` como creador/profesional responsable.
- `QuoteItem` pertenece a `Quote`.
- `QuoteItem` puede apuntar a `Service` cuando `itemType=SERVICE`.
- `QuoteItem` puede apuntar a `Product` cuando `itemType=PRODUCT`; el backend
  exige producto activo y guarda snapshots de nombre, codigo/barcode, unidad y
  precio.
- `Quote` podra generar un PDF no tributario mediante la arquitectura de
  documentos generados. Hito 23.2 lo implemento como varios
  `GeneratedDocument` asociados por `entityType=QUOTE` y `entityId=Quote.id`.

Relaciones de ventas:

- `Sale` puede apuntar opcionalmente a `Quote`, `WorkSession`, `Tutor` y `Pet`.
- `SaleItem` copia snapshots propios, aunque venga desde `QuoteItem`,
  `WorkSessionService` o `WorkSessionProduct`.
- `SaleItem` de producto directo o desde cotizacion mueve stock con `SALE_OUT`
  al confirmar venta si `controlsStock=true`.
- `SaleItem` originado desde `WorkSessionProduct` no vuelve a mover stock,
  porque la atencion ya creo `WORK_SESSION_USE`.
- `Payment` pertenece a una `Sale` y puede pertenecer a una `CashSession`.
  Desde Hito 26.11 los pagos nuevos exigen caja `OPEN`; pagos historicos
  anteriores pueden conservar `cashSessionId=null`.
- `CashMovement` vive dentro de una `CashSession` y no afecta inventario.

Relacion de productos usados:

- `WorkSessionProduct` pertenece a una `WorkSession` y apunta a `Product`.
- `WorkSessionProduct` guarda snapshots historicos de producto y cantidad.
- Si el producto controla stock, agregarlo a una atencion en curso crea un
  `InventoryMovement` de uso de atencion en la misma transaccion.
- `WorkSessionProduct` no reemplaza `WorkSessionService`: servicios realizados
  y productos usados son listas distintas.

## Estados actuales

### UserRole

- `ADMIN`: usuario con permisos administrativos.
- `STAFF`: usuario operativo.

Hito 27.0 no agrega valores a este enum. La evolucion recomendada es preparar
permisos por accion y presets de rol antes de migrar el esquema de usuarios.

### PetSex

- `UNKNOWN`: no informado.
- `FEMALE`: hembra.
- `MALE`: macho.

### AppointmentStatus

- `SCHEDULED`: cita creada.
- `CONFIRMED`: cita confirmada.
- `COMPLETED`: cita realizada.
- `CANCELLED`: cita cancelada.
- `NO_SHOW`: tutor o mascota no asistio.

### ReminderStatus

- `PENDING`: pendiente.
- `DONE`: completado.
- `CANCELLED`: cancelado.

### WorkSessionStatus

- `IN_PROGRESS`: atencion iniciada y todavia abierta.
- `COMPLETED`: atencion finalizada; no puede borrarse fisicamente ni volver a otro estado.
- `CANCELLED`: atencion iniciada pero cancelada.

### QuoteStatus

- `DRAFT`: cotizacion editable.
- `SENT`: cotizacion emitida o enviada; debe preservar su historia.
- `ACCEPTED`: aceptada por el cliente; puede convertirse a venta.
- `REJECTED`: rechazada por el cliente.
- `EXPIRED`: vencida por fecha de vigencia o accion manual.
- `CONVERTED`: ya fue convertida a una venta.
- `CANCELLED`: anulada por el negocio antes de convertirse.

### QuoteCreationMode

- `QUICK`: creada desde cotizacion rapida.
- `STANDARD`: creada desde editor formal.

### QuoteItemType

- `SERVICE`: item basado en un servicio activo del catalogo.
- `PRODUCT`: item basado en un producto activo del catalogo, con `productId`
  requerido por backend y snapshots historicos.
- `MANUAL`: item manual con descripcion y precio ingresados por el usuario.

### SaleStatus

- `DRAFT`: venta editable sin movimiento de stock.
- `PENDING`: venta guardada como pendiente; no descuenta ni reserva stock en MVP.
- `CONFIRMED`: venta confirmada; productos directos controlados ya descontaron stock.
- `CANCELLED`: borrador o pendiente cancelado antes de confirmar.
- `VOIDED`: venta confirmada anulada con motivo y reversas cuando corresponda.

`PAID` y `PARTIALLY_PAID` no existen como estados persistidos en Prisma. El
estado financiero se deriva desde pagos activos: `paidCents`, `balanceCents`,
`paymentCount` y `hasVoidedPayments`.

### PaymentStatus derivado

- Activo: `Payment.voidedAt IS NULL`.
- Anulado: `Payment.voidedAt IS NOT NULL`; conserva motivo, actor y fecha, pero
  no cuenta para saldo.

### PaymentMethod

- `CASH`: efectivo.
- `CARD`: tarjeta, sin guardar datos sensibles.
- `BANK_TRANSFER`: transferencia bancaria.
- `OTHER`: otro metodo controlado por el negocio.

### CashSessionStatus

- `OPEN`: caja abierta para recibir pagos y movimientos.
- `CLOSED`: caja cerrada; no recibe nuevos pagos ni movimientos.

Hito 26.11 implementa el MVP de caja diaria en `docs/CASH_REGISTER_MODEL.md`:
una sola caja abierta por negocio, sin `CANCELLED` persistido en el primer
corte, con cierre terminal y calculo backend de efectivo esperado, efectivo
contado y diferencia.

### CashMovementType

- `ADMIN_IN`: ingreso manual de efectivo.
- `ADMIN_OUT`: retiro manual de efectivo.
- `PETTY_CASH_EXPENSE`: gasto menor pagado desde caja.
- `ADMIN_CORRECTION_IN`: correccion administrativa que suma efectivo esperado.
- `ADMIN_CORRECTION_OUT`: correccion administrativa que resta efectivo esperado.

El monto se guarda positivo y el efecto sobre efectivo esperado se deriva del
tipo o de una direccion controlada. Los movimientos se anulan logicamente; no
se borran.

### ProductUnitOfMeasure

- `UNIT`, `BOX`, `ML`, `L`, `G`, `KG`, `DOSE`, `PACKAGE` y `OTHER`: unidades
  futuras para productos e inventario simple.

### InventoryMovementType

- `STOCK_IN`: entrada de stock.
- `ADJUSTMENT`: ajuste manual por conteo, perdida, dano, vencimiento o correccion.
- `WORK_SESSION_USE`: salida por producto usado en una atencion.
- `WORK_SESSION_USE_VOID`: reversa o devolucion de stock por correccion/anulacion
  de producto usado en atencion.
- `SALE_OUT`: salida por venta confirmada.
- `SALE_VOID`: reversa por anulacion de venta.
- `RETURN_IN`: entrada futura por devolucion.

### InventoryMovementReason

- `PURCHASE`, `INITIAL_STOCK`, `PHYSICAL_COUNT`, `LOSS`, `DAMAGE`,
  `EXPIRATION`, `RETURN`, `REGISTRATION_ERROR`, `ADMIN_CORRECTION` y `OTHER`.

### InventoryMovementSourceType

- `SALE`, `SALE_ITEM`, `WORK_SESSION`, `QUOTE`, `MANUAL` y `ADJUSTMENT`.
  `QUOTE` queda solo como trazabilidad futura; cotizar no mueve stock.

### CustomFieldEntityType

- `TUTOR`: tutor o cliente responsable.
- `PET`: mascota o perfil atendido.
- `APPOINTMENT`: cita o atencion agendada.
- `SERVICE`: servicio agendable.
- `CLINICAL_RECORD`: ficha clinica o registro de historial.
- `REMINDER`: recordatorio o tarea programada.

### CustomFieldType

- `TEXT`: texto corto o medio.
- `NUMBER`: numero.
- `BOOLEAN`: verdadero/falso.
- `DATE`: fecha en formato `YYYY-MM-DD`.
- `SELECT`: una opcion elegida desde una lista definida.

### ActivityLogEntityType

- `TUTOR`: tutor o cliente responsable.
- `PET`: mascota o perfil atendido.
- `APPOINTMENT`: cita o atencion agendada.
- `SERVICE`: servicio agendable.
- `CLINICAL_RECORD`: ficha clinica o registro de historial.
- `REMINDER`: recordatorio o tarea programada.
- `CUSTOM_FIELD`: definicion de campo personalizado.
- `PRESCRIPTION`: receta generada o actividad de receta.
- `CONSENT`: consentimiento futuro.
- `EXAM`: examen futuro.
- `DOCUMENT`: documento futuro.
- `WORK_SESSION`: consulta o atencion real.
- `QUOTE`: cotizacion formal o rapida.
- `PRODUCT`: producto del catalogo e historial visible de inventario.
- `SALE`: venta interna y su historial visible.
- Futuro: `PRODUCT_CATEGORY`, `SUPPLIER` e `INVENTORY_MOVEMENT` si se decide
  mostrar timelines propios para esas entidades.

### AttachmentEntityType

- `TUTOR`: tutor o cliente responsable.
- `PET`: mascota o perfil atendido.
- `APPOINTMENT`: cita o atencion agendada.
- `SERVICE`: servicio agendable.
- `CLINICAL_RECORD`: ficha clinica o registro de historial.
- `REMINDER`: recordatorio o tarea programada.
- `PRESCRIPTION`: archivo administrado de una receta.
- `CONSENT`: consentimiento futuro.
- `EXAM`: examen futuro.
- `DOCUMENT`: documento futuro.
- `WORK_SESSION`: adjunto de una consulta o atencion real.

### AttachmentCategory

- `PHOTO`: imagen o foto.
- `DOCUMENT`: documento generico futuro.
- `PRESCRIPTION`: PDF de receta.
- `CONSENT`: consentimiento futuro.
- `EXAM`: examen futuro.
- `OTHER`: otra categoria controlada.

### SystemEventCategory

- `SYSTEM`: evento tecnico del sistema.
- `AUDIT`: evento de auditoria funcional.
- `SECURITY`: evento relacionado con seguridad.

### SystemEventSeverity

- `INFO`: informacion normal.
- `WARNING`: situacion relevante que requiere atencion.
- `ERROR`: error tecnico o evento fallido.

## Reglas de negocio iniciales

- Una mascota debe pertenecer a un tutor.
- En el alias LiteCore `/subjects`, `customerId` es un alias temporal de
  `tutorId`; si ambos vienen informados y son distintos, la API rechaza el
  payload con `400 VALIDATION_ERROR`.
- Una cita debe pertenecer a una mascota.
- Una cita puede tener un servicio, pero no es obligatorio en el esquema actual.
- Una cita debe terminar despues de empezar.
- Una cita bloqueante no debe cruzarse con otra cita bloqueante de la misma mascota.
- Para disponibilidad inicial, las citas `CANCELLED` y `NO_SHOW` no bloquean horario.
- Una ficha clinica debe pertenecer a una mascota.
- En el alias LiteCore `/subject-records`, `subjectId` es un alias temporal de
  `petId`; si ambos vienen informados y son distintos, la API rechaza el
  payload con `400 VALIDATION_ERROR`.
- Una `WorkSession` debe pertenecer a una mascota, un tutor responsable y un profesional.
- Una `WorkSession` puede nacer desde una cita o directamente sin cita.
- Una cita puede originar como maximo una `WorkSession`.
- `WorkSession` conserva snapshots explicitos de mascota, tutor y profesional; no guarda notas, diagnostico ni tratamiento.
- Una `WorkSession` completada no puede borrarse fisicamente ni cambiar a otro estado.
- `closedAt` debe ser posterior o igual a `startedAt`; es obligatorio para sesiones completadas o canceladas y debe estar vacio mientras siguen en progreso.
- Solo una `WorkSession` `IN_PROGRESS` puede completarse desde la API.
- `ADMIN` puede completar cualquier atencion; `STAFF` solo puede completar
  atenciones donde es el profesional asignado.
- Al completar una atencion, el backend deriva actor, `closedAt`, mascota,
  tutor, profesional y relacion con `WorkSession`; el cliente no envia estado,
  actor ni fecha de cierre.
- Una ficha clinica puede existir independiente, sin `WorkSession`.
- Una ficha clinica puede asociarse opcionalmente a una `WorkSession`
  `IN_PROGRESS` como ficha principal unica.
- Una ficha clinica asociada a `WorkSession` debe pertenecer a la misma mascota.
- Una `WorkSession` no puede pasar a `COMPLETED` si no tiene una ficha clinica
  principal asociada a esa misma mascota.
- El cierre de una `WorkSession` crea una ficha clinica principal, asocia una
  ficha independiente existente de la misma mascota o usa la ficha ya vinculada.
- Si el cierre debe crear una ficha nueva, `notes` es obligatorio porque el
  modelo actual de `ClinicalRecord` exige notas; `diagnosis` y `treatment` son
  opcionales.
- Si la `WorkSession` viene de una cita `SCHEDULED` o `CONFIRMED`, el cierre
  marca esa cita como `COMPLETED` en la misma transaccion.
- Una `WorkSession` `CANCELLED` no requiere ficha clinica.
- Una ficha clinica asociada a una `WorkSession` terminal no puede borrarse
  fisicamente, cambiar de mascota, cambiar o quitar su `workSessionId`, ni
  modificar contenido clinico por el CRUD normal.
- Recordatorios pueden asociarse opcionalmente a una `WorkSession`.
- `WorkSessionService` conserva `serviceNameSnapshot`, descripcion y precio unitario historicos opcionales, cantidad decimal positiva y `createdAt`.
- Un mismo servicio no puede repetirse como filas separadas dentro de una `WorkSession`; `quantity` representa repeticiones o unidades decimales.
- La base de datos rechaza cantidades cero o negativas y precios unitarios historicos negativos.
- `WorkSessionService` no guarda subtotal ni total; cualquier calculo futuro debe realizarlo logica backend confiable.
- Los servicios realizados no implementan cobros, ventas, inventario, pagos ni movimientos de stock.
- Los productos usados en una atencion se modelan en `WorkSessionProduct`, no
  como `WorkSessionService`.
- Agregar un producto usado a una `WorkSession` `IN_PROGRESS` descuenta stock
  inmediatamente si `controlsStock=true`, creando `InventoryMovement` con tipo
  `WORK_SESSION_USE`, origen `WORK_SESSION` y `sourceId=WorkSessionProduct.id`.
- Corregir o anular un producto usado que ya movio stock crea un movimiento por
  diferencia o reversa; no se borra ni modifica el movimiento original.
- Productos con `controlsStock=false` pueden registrarse como usados sin
  movimiento de inventario ni cambio de `currentStock`.
- Un producto puede existir sin codigo de barra.
- El codigo interno de producto debe ser unico si existe.
- El codigo de barra debe ser unico si existe en un producto activo.
- Un producto inactivo no se vende ni selecciona normalmente.
- Un producto sin control de stock no aparece en bajo stock y no exige movimientos para existencia.
- `Product.currentStock` puede guardarse denormalizado para rendimiento, pero
  no se edita desde el formulario normal de producto.
- Todo cambio de stock debe crear un `InventoryMovement` en la misma transaccion
  backend que actualiza `Product.currentStock`.
- Las entradas de stock aumentan stock y no aceptan cantidades negativas ni cero.
- Los ajustes MVP reciben stock fisico final; el backend calcula el delta.
- Todo movimiento guarda stock anterior, delta, stock nuevo, usuario, fecha,
  motivo y observacion opcional.
- Los movimientos de inventario no se borran desde la API normal.
- No se permite stock negativo por defecto; `allowNegativeStock` queda como
  configuracion futura.
- El codigo de barra es identificador local. El lector USB tipo teclado solo
  escribe el codigo en un campo enfocado; VetLite no depende de una API externa.
- Cotizaciones, PDFs de cotizacion y WorkSessions no mueven stock en Hito 24.
- La venta rebaja stock al confirmar venta, no al pagar.
- Una cotizacion formal o rapida crea la misma entidad propuesta `Quote`; no
  deben existir tablas paralelas para cotizaciones rapidas.
- Una cotizacion puede existir sin tutor, mascota ni `WorkSession`, usando
  snapshots minimos cuando nace desde el flujo rapido.
- Una cotizacion puede asociarse opcionalmente a una `WorkSession`; una
  `WorkSession` no exige cotizacion para completarse o cancelarse.
- Una cotizacion asociada a mascota debe apuntar al tutor responsable de esa
  mascota o derivarlo desde backend.
- Los items de cotizacion conservan descripcion, cantidad, precio unitario y
  total como snapshots historicos.
- Una cotizacion antigua no debe recalcularse desde el precio actual de
  `Service`.
- Crear, editar, imprimir, aceptar o rechazar una cotizacion no rebaja stock,
  no reserva stock y no crea `InventoryMovement`.
- Productos cotizados deben guardar snapshots de nombre, codigo interno,
  barcode, unidad, precio y cantidad para que cambios posteriores del catalogo
  no alteren cotizaciones historicas.
- Una cotizacion aceptada puede convertirse a venta, pero pagos, abonos y caja
  no viven en `Quote`.
- El PDF de cotizacion debe ser no tributario y puede reutilizar la base de
  `GeneratedDocument`, siempre con snapshot inmutable y descarga protegida.
- `SystemEvent` y `ActivityLog` de cotizaciones deben registrar IDs, estados,
  conteos, totales y flags seguros, sin guardar items completos, terminos,
  observaciones extensas ni contenido clinico.
- Una venta puede existir sin atencion, porque retail/minimarket puede
  vender directo.
- Una venta desde cotizacion aceptada copia items y marca la cotizacion como
  `CONVERTED` cuando la venta se crea correctamente.
- Una venta desde atencion completada copia servicios realizados y
  productos usados, pero no volver a descontar los productos ya movidos por
  `WorkSessionProduct`.
- Una venta directa confirmada descuenta stock al confirmar, no al pagar.
- Una venta pendiente no descuenta ni reserva stock en MVP.
- Una venta confirmada no puede confirmarse dos veces.
- Una venta cancelada o anulada no es editable ni confirmable.
- Anular una venta confirmada crea `SALE_VOID` solo para los items que habian
  creado `SALE_OUT`; no reversa productos `ALREADY_MOVED` desde atencion.
- `STAFF` puede crear, ver y cancelar ventas operativas propias o de atenciones
  asignadas; anular una venta confirmada requiere `ADMIN`.
- Pagos y abonos no modifican inventario directamente.
- Un pago se registra separado de `Sale`; los abonos son multiples `Payment`
  contra la misma venta.
- Desde Hito 26.11, crear un pago exige una `CashSession` `OPEN`; todos los
  metodos quedan asociados a `Payment.cashSessionId`.
- Solo pagos `CASH` activos asociados a una caja suman al efectivo esperado;
  `CARD`, `BANK_TRANSFER` y `OTHER` se reportan por metodo sin alterar efectivo
  fisico.
- Una caja `CLOSED` bloquea nuevos movimientos, anulacion de movimientos y
  anulacion de pagos vinculados para preservar el cierre historico.
- Se permiten pagos para ventas `PENDING` y `CONFIRMED`; se bloquean para
  `DRAFT`, `CANCELLED` y `VOIDED`.
- No se permite sobrepago; si pagos activos mas nuevo pago supera
  `Sale.totalCents`, la API responde `PAYMENT_OVERPAYMENT`.
- Ventas, pagos y movimientos de caja no se borran; se anulan con motivo,
  actor y fecha.
- Comprobantes iniciales de venta deben ser internos/no tributarios hasta que
  exista diseno tributario separado.
- Un recordatorio debe pertenecer a una mascota.
- Un recordatorio puede estar asociado a una cita.
- Si un recordatorio se asocia a una cita, la cita debe pertenecer a la misma mascota.
- El email de tutor es opcional, pero si existe debe ser unico.
- El email de usuario es obligatorio y unico.
- El usuario guarda `passwordHash` obligatorio; no existe campo `password` en texto plano.
- La administracion de usuarios permite crear cuentas internas con clave
  temporal obligatoria, hasheada con Argon2id y nunca devuelta en respuestas.
- Solo `ADMIN` puede administrar usuarios; `ADMIN` o `STAFF` pueden leer
  profesionales activos para selectores operativos.
- La administracion de usuarios no puede dejar el sistema sin al menos un
  `ADMIN` activo.
- Un `ADMIN` no puede desactivar su propia cuenta ni cambiar su propio rol
  desde la pantalla/API de usuarios, aunque si puede editar su propio nombre.
- Un usuario inactivo no puede iniciar sesion, no valida JWT contra Auth y no
  aparece como profesional seleccionable.
- `lastLoginAt` es opcional y se actualiza cuando `POST /auth/login` valida credenciales correctamente.
- Un reset de password usa `PasswordResetToken`; el token plano no se guarda, solo `tokenHash`.
- Un token de reset debe tener expiracion y se marca con `usedAt` cuando se confirma o se invalida por un token nuevo.
- Un logout usa `AuthRevokedToken`; el JWT plano y el `jti` plano no se guardan, solo `jtiHash`.
- Un JWT revocado no debe ser aceptado en rutas protegidas mientras no haya expirado.
- El nombre de servicio debe ser unico.
- Un servicio debe tener nombre y duracion positiva; el precio es opcional, pero si existe debe ser un entero no negativo en centavos.
- Un servicio con citas asociadas no se puede borrar fisicamente.
- Una ficha clinica puede asociar `createdById`; con Auth activa, si se omite, la API usa el usuario autenticado.
- Los eventos de fichas clinicas no deben guardar notas, diagnostico ni tratamiento en metadata.
- Un recordatorio usa `ReminderStatus`: `PENDING`, `DONE` o `CANCELLED`.
- `BusinessSettings` usa la fila singleton `default` como configuracion actual del negocio.
- `BusinessSettings` guarda datos de negocio, no secretos tecnicos ni configuracion de runtime.
- `BusinessSettings.privacySettings` guarda configuracion no secreta de
  privacidad por negocio: contacto, email, version/fecha, finalidades,
  proveedores, canales, retencion general e instrucciones.
- `GET /business-settings` permite consultar la configuracion con usuario autenticado cuando `AUTH_ENABLED=1`.
- `PATCH /business-settings` permite editar la configuracion solo con rol `ADMIN` cuando `AUTH_ENABLED=1`.
- Los cambios de `BusinessSettings` registran `SystemEvent` de auditoria con actor, contexto de request y lista de campos modificados.
- Los cambios de `privacySettings` registran ademas
  `business_settings.privacy_updated` con metadata minima: campos cambiados,
  flag de email y conteos de finalidades, proveedores y canales; no guarda
  textos largos, emails completos ni payload completo.
- Los flags de `BusinessSettings` preparan comportamiento futuro por negocio; los flags `.env` siguen controlando seguridad tecnica del backend actual.
- Los nombres visibles configurables no cambian todavia los nombres internos del codigo ni las rutas HTTP.
- Un campo personalizado pertenece a una entidad permitida por `CustomFieldEntityType`; no se aceptan nombres libres de entidad.
- Un campo personalizado usa un tipo permitido por `CustomFieldType`; no se aceptan tipos libres.
- `CustomFieldDefinition.key` debe ser tecnica, estable y segura: minusculas, numeros y guion bajo, empezando por letra.
- `CustomFieldDefinition.label` puede ser visible para usuario y cambiar sin romper integraciones.
- `SELECT` requiere al menos una opcion y las opciones se guardan como JSON.
- `CustomFieldValue.value` se guarda como JSON escalar validado por tipo: texto, numero, booleano, fecha `YYYY-MM-DD` o una opcion permitida.
- Los valores personalizados no se guardan como columnas sueltas en `Tutor`, `Pet`, `Appointment`, `Service`, `ClinicalRecord` ni `Reminder`.
- Las definiciones con valores existentes no se borran fisicamente desde la API; se desactivan con `active=false` para preservar historial.
- Los eventos de campos personalizados no deben guardar valores personalizados completos en metadata.
- Un adjunto pertenece a una entidad permitida por `AttachmentEntityType`; no se aceptan entidades libres.
- Un adjunto usa una categoria permitida por `AttachmentCategory`; no se aceptan categorias libres.
- `Attachment.storageKey` se genera desde el servidor y apunta a almacenamiento local bajo `backend/uploads/` para el MVP.
- `Attachment.storageKey` no se expone como ruta interna en la API; las respuestas devuelven `fileUrl` seguro.
- Los bytes del archivo no se guardan en `Pet` ni en ninguna tabla de negocio.
- La foto principal de mascota es un adjunto `PHOTO` de `PET` con `isPrimary=true`.
- Subir una nueva foto principal de mascota desmarca otras fotos principales de la misma mascota.
- Para foto de mascota se permiten JPEG, PNG y WebP hasta 5 MB.
- La carga generica permite JPEG, PNG, WebP y PDF hasta 5 MB; firma binaria y MIME deben coincidir.
- Toda imagen visual debe decodificarse completamente y no superar 40 megapixeles antes de persistirse.
- Un PDF u otro archivo no visual permitido no se trata como imagen ni puede marcarse principal.
- Solo un adjunto visual de categoria `PHOTO` puede marcarse como principal.
- Los eventos de adjuntos no deben guardar contenido del archivo ni bytes en metadata.
- Una mascota con adjuntos no se borra fisicamente hasta eliminar esos adjuntos para evitar archivos huerfanos.
- Un evento de sistema puede estar asociado a un usuario, request o entidad, pero esos datos son opcionales.
- `SystemEvent` no reemplaza las tablas de negocio; sirve como trazabilidad tecnica y auditoria base.
- `ActivityLog` no reemplaza `SystemEvent`; sirve para mostrar historial entendible dentro del producto.
- `ActivityLog.action` usa nombres tecnicos estables como `pet.created`, `appointment.updated` o `custom_field_values.updated`.
- `ActivityLog.title` es texto corto visible para usuario final.
- `ActivityLog.metadata` debe ser segura para UI y no guardar notas, diagnostico, tratamiento ni valores personalizados completos.
- `GET /activity/:entityType/:entityId` devuelve actividad visible por entidad y requiere JWT cuando `AUTH_ENABLED=1`.

## Oportunidades de reutilizacion del dominio

El modelo no esta limitado a veterinarias. Puede generalizarse asi:

| VetLite | Nombre LiteCore recomendado |
| --- | --- |
| Tutor | Customer |
| Mascota | Subject |
| Servicio | Service |
| Producto | Product, item or SKU |
| Categoria de producto | Product category |
| Proveedor | Supplier |
| Movimiento de inventario | Inventory movement |
| Cita | Booking |
| Consulta o atencion | WorkSession |
| Ficha clinica | SubjectRecord |
| Cotizacion | Quote |
| Cotizacion rapida | Quick quote creation mode |
| Venta | Sale |
| Item de venta | Sale item or line item |
| Pago | Payment or partial payment |
| Caja diaria | Cash session or register shift |
| Movimiento de caja | Cash movement |
| Recordatorio | Reminder or FollowUp |
| Configuracion del negocio | Tenant settings o business settings |
| Campo personalizado | Custom field definition |
| Valor personalizado | Custom field value |
| Archivo adjunto | Attachment metadata |
| Foto principal de mascota | Primary profile photo |
| Token de reset | Credencial temporal de recuperacion |
| Token revocado | Credencial invalidada o sesion cerrada |
| Evento de sistema | Bitacora tecnica o auditoria |
| Historial de actividad | User-facing activity feed |
| Notificacion | Notification |
| Regla de notificacion | Notification rule |
| Automatizacion | Automation job |

## Preguntas para completar despues

- [ ] Que datos minimos hacen falta para crear una mascota?
- [ ] Una cita puede existir sin servicio en la interfaz?
- [ ] Que campos clinicos son obligatorios en una atencion real?
- [ ] Los recordatorios se crean manualmente o por reglas automaticas?
- [x] Que campos de `BusinessSettings` podran editarse desde UI y que rol tendra permiso? Nombre, contacto, moneda, zona horaria, colores basicos, labels y flags existentes; edicion con rol `ADMIN`.
- [ ] Que campos personalizados seran requeridos por defecto en la demo del frontend?
- [x] Que datos son sensibles y deben ocultarse segun rol? Fichas clinicas, diagnostico y tratamiento ya se tratan como sensibles en auditoria.
- [x] Se necesita historial de cambios o auditoria? Si: `SystemEvent` registra acciones principales como eventos `AUDIT` o `SECURITY`, y `ActivityLog` registra historial visible para usuario final.
- [x] Que acciones deben generar eventos `AUDIT` o `SECURITY`? CRUDs de negocio generan `AUDIT`; Auth, permisos y rate limit generan `SECURITY`.

## Plantillas y documentos generados

| Termino | Significado |
| --- | --- |
| Plantilla de documento | Definicion reusable y estructurada de presentacion. Tiene tipo, estado activo, secciones y fondo opcional. |
| Documento generado | Instancia inmutable creada desde una plantilla y asociada a una entidad de negocio. |
| Snapshot de documento | Fotografia JSON de plantilla, negocio, profesional, entidad y contenido usado al generar. |

### DocumentTemplateType

- `PRESCRIPTION`: receta o indicacion profesional.
- `CONSENT`: consentimiento futuro.
- `REPORT`: informe futuro.
- `INSTRUCTIONS`: instrucciones futuras.
- `OTHER`: documento estructurado adicional.

### DocumentEntityType

- `TUTOR`, `PET`, `APPOINTMENT`, `SERVICE`, `CLINICAL_RECORD`, `REMINDER`, `WORK_SESSION` y `QUOTE`.

Reglas:

- Una plantilla inactiva no puede generar documentos nuevos.
- La eliminacion de plantilla por API es logica.
- Un documento generado conserva `templateType`, referencia principal, referencia relacionada opcional, creador, fecha, `attachmentId` y snapshot.
- `templateId` es obligatorio para documentos basados en plantillas como recetas
  y opcional para documentos renderizados por flujo especifico, como PDFs de
  cotizacion.
- Un documento generado expone metadata y descarga protegida, pero no tiene endpoint de actualizacion.
- La receta inicial exige entidad principal `PET` y solo admite `CLINICAL_RECORD` relacionado de la misma mascota.
- El PDF de cotizacion exige entidad principal `QUOTE`, usa snapshots guardados
  de `Quote` y `QuoteItem`, y debe indicar que no es boleta, factura ni
  comprobante de pago.
- El snapshot puede contener el contenido completo necesario para reproducir el documento; `SystemEvent` y `ActivityLog` no.
- Los fondos de plantilla son adjuntos JPEG/PNG validados y decodificables, nunca base64 en base de datos.
- Las respuestas publicas de documentos y fondos no exponen `storageKey`.
