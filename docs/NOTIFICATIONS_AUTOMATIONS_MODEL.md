# Notifications and Automations Model

## Proposito

Este documento define el diseno tecnico de notificaciones y automatizaciones de
LiteCore, con VetLite como primer preset vertical.

El objetivo no es implementar canales externos ni tareas automaticas todavia.
El objetivo es dejar claro que eventos deben convertirse en avisos internos,
que datos pueden mostrarse, que acciones futuras podran automatizarse y que
limites evitan spam, duplicados o filtracion de informacion sensible.

El MVP recomendado es in-app primero. Email, WhatsApp, SMS y webhooks quedan
como canales futuros y solo deben activarse con configuracion explicita por
negocio, auditoria y base legal/operativa suficiente.

## Estado actual

LiteCore ya tiene varias fuentes confiables para alimentar notificaciones y,
desde Hito 28.1, existe una entidad `Notification` con API backend in-app.
Desde Hito 28.2, el frontend tiene centro de notificaciones con campana,
contador y acciones in-app. Desde Hito 28.3 existe un servicio backend interno
para evaluar reglas automaticas iniciales y crear notificaciones in-app
idempotentes; todavia no existe scheduler persistente ni endpoint manual.

| Superficie actual | Existe hoy | Puede alimentar notificaciones | Falta |
| --- | --- | --- | --- |
| `Reminder` | Recordatorios con `dueAt`, `status`, `petId`, `appointmentId?` y `workSessionId?` | Recordatorio vencido o proximo | Hito 28.3 cubre vencido `PENDING`; falta configuracion por negocio |
| `Appointment` / `Booking` | Citas con fecha, estado y validacion de conflicto | Cita proxima, cita no confirmada, no-show | Hito 28.3 cubre `SCHEDULED` dentro de 24 horas; falta configuracion por negocio |
| `ActivityLog` | Historial visible por entidad | Feed de actividad reciente y contexto de notificacion | No debe reemplazar notificaciones; `Notification` ya maneja estado leido/descartado para bandeja in-app |
| `SystemEvent` | Auditoria tecnica, funcional y seguridad | Alertas administrativas o sensibles | No es UI directa; requiere filtrado y privacidad |
| Inventario | `Product`, `InventoryMovement` y `GET /inventory/summary` | Stock bajo, sin stock, stock negativo | Hito 28.3 materializa bajo/sin stock con dedupe por producto |
| Dashboard actual | Cards operativas basicas | Resumen de pendientes y alertas | Falta widget de resumen; la cola accionable vive en el centro in-app |
| Auth/seguridad | Login, rate limit, `auth.role_denied`, permisos | Actividad administrativa sensible | Reglas para visibilidad por rol y severidad |
| Ventas/pagos/caja | `Sale`, `Payment`, `CashSession`, `CashMovement` | Venta pendiente antigua, pago pendiente, caja abierta demasiado tiempo | Hito 28.3 cubre venta `PENDING` antigua; pagos y caja ya existen como MVP interno, sin scheduler persistente para reglas periodicas |
| BusinessSettings | Flags de modulos y seguridad | Activar/desactivar reglas y canales por negocio | Flags especificos de notificaciones y canales futuros |
| Documentos | `GeneratedDocument`, `Attachment` y auditoria | Documento generado o disponible | Aviso sin snapshot ni contenido del documento |

Decision: `ActivityLog` cuenta lo que paso en una entidad; `SystemEvent`
audita eventos tecnicos o sensibles; `Notification` debe ser una bandeja de
trabajo para llamar la atencion sobre algo que requiere lectura o accion.

## Principios

- Notificar solo cuando el usuario pueda hacer algo o cuando el riesgo
  operativo justifique interrumpirlo.
- No guardar contenido clinico, notas privadas, referencias de pago completas,
  snapshots comerciales completos ni contenido de documentos dentro de una
  notificacion.
- Guardar IDs, categoria, severidad, estado, vencimiento y metadata segura.
- Deducir el detalle sensible desde el modulo original y solo si el usuario
  tiene permiso para verlo.
- Hacer las reglas idempotentes para no crear duplicados por cada consulta o
  recalculo.
- Separar notificaciones de automatizaciones que mutan datos.
- Mantener canales externos apagados en el MVP.

## Taxonomia

### Severidad

| Severidad | Uso |
| --- | --- |
| `INFO` | Aviso informativo que no requiere accion inmediata, por ejemplo documento generado. |
| `ACTION_REQUIRED` | Tarea o decision pendiente, por ejemplo cita no confirmada o recordatorio vencido. |
| `WARNING` | Riesgo operativo moderado, por ejemplo stock bajo o venta pendiente antigua. |
| `CRITICAL` | Riesgo alto o bloqueo operativo, por ejemplo stock negativo, caja abierta fuera de rango o evento sensible repetido. |

`SystemEventSeverity` actual tiene `INFO`, `WARNING` y `ERROR`. Para
notificaciones conviene no reutilizar `ERROR` como experiencia de usuario:
`CRITICAL` expresa urgencia operacional sin confundirlo con error tecnico.

### Categorias

| Categoria | Ejemplos |
| --- | --- |
| `AGENDA` | Cita proxima, cita no confirmada, no-show pendiente de revision |
| `REMINDERS` | Recordatorio vencido o proximo |
| `INVENTORY` | Stock bajo, sin stock, stock negativo |
| `SALES_PAYMENTS` | Venta pendiente antigua, saldo pendiente, pago anulado |
| `CASH_REGISTER` | Caja abierta demasiado tiempo, cierre con diferencia |
| `DOCUMENTS` | Documento generado o listo para descargar |
| `SECURITY` | Cambios de usuarios/roles, accesos denegados repetidos, rate limit |
| `SYSTEM` | Estado tecnico o tarea interna relevante |

Los nombres visibles pueden adaptarse por preset. Los codigos internos deben
mantenerse estables en LiteCore.

## Canales

| Canal | Estado recomendado | Reglas |
| --- | --- | --- |
| `IN_APP` | MVP | Bandeja interna, campana, dashboard y estados leido/no leido. |
| `EMAIL` | Futuro | Opt-in por negocio, plantilla segura, sin datos clinicos completos. |
| `WHATSAPP` | Futuro | Requiere proveedor, consentimiento y contenido minimo. |
| `SMS` | Futuro | Solo mensajes cortos y sin datos sensibles. |
| `WEBHOOK` | Futuro | Para integraciones tecnicas con firma, reintentos y allowlist. |

El canal in-app puede guardar un titulo y resumen acotado. Los canales externos
deben guardar solo payload minimo, estado de entrega y trazabilidad, nunca
contenido sensible completo.

## Modelos propuestos

No se implementan en este hito. La propuesta incremental es partir con
`Notification` y agregar los demas modelos cuando el flujo los justifique.

### Notification

Entidad central del MVP in-app.

Campos recomendados:

- `id`.
- `category`: categoria controlada.
- `severity`: `INFO`, `ACTION_REQUIRED`, `WARNING` o `CRITICAL`.
- `title`: texto corto seguro.
- `summary`: texto breve opcional, sin contenido sensible completo.
- `status`: `UNREAD`, `READ`, `DISMISSED` o equivalente.
- `recipientUserId?`: destinatario directo opcional.
- `recipientRole?`: destinatario por rol opcional.
- `relatedEntityType` y `relatedEntityId`: referencia segura a la entidad
  original.
- `sourceAction?`: accion origen, por ejemplo `inventory.low_stock`.
- `dedupeKey`: clave unica para evitar duplicados.
- `dueAt?`: fecha limite o fecha de riesgo.
- `expiresAt?`: cuando deja de tener sentido mostrarla.
- `readAt?`, `readById?`.
- `metadata`: JSON seguro con IDs, conteos, estados, montos agregados o flags.
- `createdAt`, `updatedAt`.

Regla: la UI navega a la entidad original para ver el detalle. La notificacion
no copia notas clinicas, diagnosticos, tratamientos, observaciones completas,
referencias de pago completas, motivos completos, snapshots de documentos ni
datos de tarjeta.

### NotificationRule

Modelo futuro para configurar reglas por negocio.

Campos recomendados:

- `id`.
- `code`: regla estable, por ejemplo `inventory.low_stock`.
- `category`, `defaultSeverity`.
- `enabled`.
- `channelSettings`: canales permitidos por regla.
- `thresholds`: horas, dias, cantidades o ventanas segun regla.
- `recipientRole?` y `recipientUserId?`.
- `createdById`, `updatedById`, `createdAt`, `updatedAt`.

MVP recomendado: no crear editor dinamico todavia. Las primeras reglas pueden
vivir como registry backend tipado y configuracion fija por modulo. El modelo
se justifica cuando el negocio necesite cambiar umbrales desde UI.

### NotificationDelivery

Modelo futuro para canales externos y trazabilidad de entrega.

Campos recomendados:

- `id`.
- `notificationId`.
- `channel`.
- `status`: `PENDING`, `SENT`, `FAILED`, `SKIPPED`.
- `provider?`.
- `attemptCount`, `lastAttemptAt`, `sentAt`.
- `failureCode?`, `failureMessageSafe?`.
- `externalMessageId?` si el proveedor lo entrega.
- `metadata`: solo datos tecnicos seguros.

No es necesario para el MVP in-app si no hay email, WhatsApp, SMS ni webhook.

### AutomationJob

Modelo futuro para tareas que pueden mutar datos o ejecutar procesos
programados.

Campos recomendados:

- `id`.
- `code`.
- `status`: `PENDING`, `RUNNING`, `SUCCEEDED`, `FAILED`, `CANCELLED`.
- `scheduledFor`, `startedAt`, `finishedAt`.
- `dedupeKey`.
- `relatedEntityType?`, `relatedEntityId?`.
- `attemptCount`, `lastErrorSafe?`.
- `createdByRule?`.
- `metadata`: parametros seguros, sin payload sensible.

Toda automatizacion que cambie datos debe registrar `SystemEvent` y, si afecta
una entidad visible, `ActivityLog`.

## Reglas MVP recomendadas

Implementar primero 4 reglas internas. Son visibles, accionables y reutilizan
datos ya existentes.

| Prioridad | Regla | Categoria | Severidad | Fuente | Destinatario sugerido |
| --- | --- | --- | --- | --- | --- |
| 1 | Stock bajo o sin stock | `INVENTORY` | `WARNING` o `CRITICAL` | `Product.currentStock`, `minimumStock`, `controlsStock` | `ADMIN` inicialmente; futuro `inventory.view` |
| 2 | Recordatorio vencido | `REMINDERS` | `ACTION_REQUIRED` | `Reminder.dueAt`, `status=PENDING` | Usuario operativo o `STAFF`/`ADMIN` |
| 3 | Cita proxima no confirmada | `AGENDA` | `ACTION_REQUIRED` | `Appointment.startAt`, `status=SCHEDULED` | Equipo operativo |
| 4 | Venta pendiente antigua | `SALES_PAYMENTS` | `WARNING` | `Sale.status=PENDING`, `issuedAt`, saldo derivado | `ADMIN` y autor/asignado cuando aplique |

Reglas candidatas para la siguiente iteracion:

- Caja abierta demasiado tiempo.
- Cotizacion por vencer.
- Atencion iniciada hace mucho sin cerrar.
- Documento generado.
- Actividad administrativa sensible.

La caja abierta es valiosa, pero conviene implementarla despues de las primeras
reglas porque requiere umbrales por horario y definicion clara de cierre diario.

## Idempotencia y duplicados

Cada regla debe generar una `dedupeKey` estable. Ejemplos:

- `inventory.low_stock:<productId>:<minimumStock>:<currentStock-band>`.
- `reminder.overdue:<reminderId>`.
- `appointment.upcoming_unconfirmed:<appointmentId>:<window>`.
- `sale.pending_old:<saleId>:<daysBucket>`.

Si la condicion sigue activa, se actualiza la notificacion existente o se deja
vigente. Si la condicion se resuelve, la notificacion puede marcarse como
`DISMISSED`, `RESOLVED` futuro o expirar.

No crear una fila nueva en cada polling, cada carga de dashboard ni cada
ejecucion del job.

## Privacidad y seguridad

- No guardar contenido clinico completo, diagnostico, tratamiento, notas
  privadas ni observaciones extensas en notificaciones.
- No guardar snapshots completos de cotizaciones, ventas, documentos o PDFs.
- No guardar referencias de pago completas, notas de pago completas, datos de
  tarjeta, tokens, JWT, `passwordHash`, `storageKey` ni secretos.
- No enviar datos personales a canales externos sin configuracion explicita,
  base adecuada y consentimiento/proposito operacional.
- Permitir desactivar canales externos por negocio y por regla.
- Auditar cambios de reglas y canales con `SystemEvent`.
- Respetar permisos al listar: un usuario no debe ver notificaciones de
  entidades que no podria consultar.
- `recipientRole` no reemplaza autorizacion backend. Es solo una pista de
  enrutamiento.
- Limitar volumen por regla y por ventana para evitar spam.
- Para `SECURITY`, mostrar titulos genericos y dirigir a una vista autorizada,
  no exponer IP, user-agent o detalles tecnicos a roles no autorizados.

## UI futura

Componentes recomendados:

- Campana de notificaciones en topbar con contador de no leidas.
- Centro de notificaciones con lista por fecha, severidad y categoria.
- Acciones: marcar como leida, marcar todas como leidas, descartar cuando
  corresponda y abrir entidad relacionada.
- Filtros por severidad, categoria, estado y modulo.
- Resumen en Dashboard con "requiere accion" y "riesgo operativo".
- Configuracion de reglas para `ADMIN` en una fase posterior.

El MVP no debe usar notificaciones como reemplazo de pantallas existentes. Debe
ayudar a llegar mas rapido a la agenda, recordatorios, productos, ventas o
caja.

## Automatizaciones futuras

Notificacion: avisa algo.
Automatizacion: ejecuta o programa una accion.

Ejemplos futuros:

- Crear recordatorio posterior a una atencion completada.
- Marcar cotizacion como `EXPIRED` al pasar `validUntil`.
- Recalcular o resolver alertas de inventario.
- Enviar email, WhatsApp o SMS con plantilla segura.
- Crear tarea interna para seguimiento.
- Programar seguimiento posterior a venta, vacuna o procedimiento.
- Cerrar o bloquear procesos administrativos bajo reglas aprobadas.

Toda automatizacion que mute datos debe:

- tener regla explicita;
- ser idempotente;
- registrar `SystemEvent`;
- registrar `ActivityLog` cuando afecte una entidad visible;
- permitir QA de reintentos y fallos;
- evitar mutaciones silenciosas de ventas, pagos, caja, stock o fichas
  clinicas.

## Plan incremental

### Hito 28.1: backend MVP de notificaciones internas

Estado: completado.

- Se agrego `Notification` con enums cerrados
  `NotificationCategory`, `NotificationSeverity` y `NotificationStatus`.
- Endpoints in-app implementados:
  `GET /notifications`, `GET /notifications/:id`,
  `PATCH /notifications/:id/read` y `PATCH /notifications/:id/dismiss`.
- Visibilidad MVP: destinatario directo, destinatario por rol cuando no hay
  usuario directo, y notificaciones globales solo para `ADMIN`.
- Servicio interno reusable con `createNotification` y
  `createOrUpdateByDedupeKey`; `dedupeKey` es unico y permite actualizar una
  notificacion existente sin duplicar filas.
- `metadata` se acota y sanitiza; auditoria no copia `title`, `summary` ni
  metadata completa.
- Auditoria segura implementada para `notification.created`,
  `notification.read` y `notification.dismissed`.
- No se implementaron frontend, contador, email, WhatsApp, SMS, webhooks,
  jobs automaticos ni reglas de stock/citas/ventas.

### Hito 28.2: frontend centro de notificaciones

Estado: completado.

- Cliente frontend tipado para `GET /notifications`,
  `GET /notifications/:id`, `PATCH /notifications/:id/read` y
  `PATCH /notifications/:id/dismiss`.
- Campana en topbar con contador de notificaciones `UNREAD`.
- Panel in-app responsive con listado seguro, filtros por estado, categoria y
  severidad.
- Acciones para marcar como leida y descartar.
- Estados vacio, carga y error con mensajes visibles para `401/403`.
- La UI muestra `title`, `summary`, categoria, severidad, fecha y estado; no
  muestra metadata completa, `dedupeKey` ni IDs tecnicos.
- No se implementan reglas automaticas, creacion manual desde UI, email,
  WhatsApp, SMS, webhooks ni preferencias.

### Hito 28.3: reglas automaticas iniciales

Estado: completado.

- Se agrego `NotificationRulesService` como servicio backend interno invocable
  por futuros jobs o QA, sin endpoint manual ni scheduler persistente.
- `runInitialNotificationRules()` ejecuta reglas iniciales idempotentes y
  registra `notification_rules.synced` con conteos seguros.
- Reglas activas:
  - producto activo con `controlsStock=true` y stock bajo;
  - producto activo con `controlsStock=true` y sin stock;
  - recordatorio `PENDING` vencido;
  - cita `SCHEDULED` dentro de 24 horas;
  - venta `PENDING` creada hace mas de 7 dias.
- Todas las reglas usan `createOrUpdateByDedupeKey`, destinatario
  `recipientRole: ADMIN`, categoria/severidad controlada y metadata acotada.
- No se copian costos, proveedores, notas completas, motivos, referencias de
  pago, items completos, snapshots, `storageKey`, JWT, tokens ni contenido
  clinico.
- No se implemento resolucion/expiracion automatica cuando la condicion deja
  de aplicar; queda para una iteracion posterior con estado/semantica clara.

### Hito 28.4: QA integral

Estado: completado.

- Base automatizada verde: `prisma validate`, `prisma migrate status`, backend
  lint/build/db:check, `test:regression` `181/181`, `test:qa` con config
  safety `5/5`, y frontend lint/build.
- QA HTTP directo confirmo `401` sin token, visibilidad `ADMIN/STAFF`,
  exclusion de notificaciones ajenas/globales para `STAFF`, filtros por
  `status`/`category`/`severity`, validacion de `limit`, acciones
  `read`/`dismiss` y `DISMISSED` terminal.
- QA de reglas automaticas cubierto por regresion `NOTIF-RULE-001` a
  `NOTIF-RULE-006`: inventario bajo/sin stock, exclusion sin control de stock,
  recordatorio vencido, cita proxima, venta pendiente antigua, idempotencia y
  metadata segura.
- QA navegador confirmo login `ADMIN`, campana, contador, panel abre/cierra,
  filtros, marcar como leida, descartar, estado vacio, responsive `390x760`,
  consola sin errores y validacion `STAFF` sin notificaciones QA de `ADMIN`.
- Auditoria revisada para `notification.created`, `notification.read`,
  `notification.dismissed` y `notification_rules.synced` sin JWT,
  `passwordHash`, tokens, `storageKey`, snapshots, referencias completas de
  pago ni contenido clinico.
- No se agregaron email, WhatsApp, SMS, webhooks, preferencias, cron real,
  scheduler complejo, endpoint manual ni UI de configuracion.

El orden recomendado mantiene backend y modelo primero, luego experiencia
in-app, luego reglas automaticas. Esto reduce el riesgo de crear jobs que
generen ruido sin una bandeja clara para gestionarlos.

## Fuera de alcance del MVP

- Email, WhatsApp, SMS, webhooks y proveedores externos.
- Plantillas externas de mensajes.
- Editor visual dinamico de reglas.
- Automatizaciones que muten pagos, caja, stock o fichas clinicas sin hito
  especifico.
- Notificaciones push nativas.
- Multi-tenant real y preferencias por usuario avanzadas.
