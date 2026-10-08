# Hito 28.3 - Reglas automaticas iniciales de notificaciones

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito introduce reglas que crean notificaciones automaticamente. Debe ser idempotente, seguro y limitado. No agregues canales externos ni jobs complejos.

## Workspace obligatorio

Usa este workspace:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No trabajes en:

```text
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Antes de editar, confirma que estas en el repo correcto leyendo:

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/handoffs/HITO_28_1_BACKEND_NOTIFICACIONES_INTERNAS_HANDOFF.md`
- `docs/handoffs/HITO_28_2_FRONTEND_CENTRO_NOTIFICACIONES_HANDOFF.md`
- `backend/src/notifications/`
- `backend/src/inventory/`
- `backend/src/reminders/`
- `backend/src/appointments/`
- `backend/src/sales/`
- `backend/scripts/regression-suite.ts`

## Objetivo

Agregar reglas automaticas iniciales que creen notificaciones in-app usando el servicio backend existente.

Reglas MVP:

1. Producto activo con control de stock y bajo stock.
2. Producto activo con control de stock y sin stock.
3. Recordatorio vencido pendiente.
4. Cita proxima no confirmada.
5. Venta pendiente antigua.

Si necesitas reducir alcance por complejidad, prioriza las primeras 3 y documenta por que.

## Alcance permitido

Puedes modificar backend y documentacion.

No implementar:

- email;
- WhatsApp;
- SMS;
- webhooks;
- cron real persistente;
- scheduler complejo;
- preferencias de usuario;
- frontend nuevo, salvo ajuste minimo si es necesario.

## Diseno esperado

Crear un servicio backend, por ejemplo:

```text
backend/src/notifications/notification-rules.service.ts
```

Debe exponer un metodo interno de evaluacion, por ejemplo:

```ts
runInitialNotificationRules()
```

o metodos separados:

```ts
syncInventoryNotifications()
syncReminderNotifications()
syncBookingNotifications()
syncSalesNotifications()
```

La regla debe usar `createOrUpdateByDedupeKey` para idempotencia.

No es obligatorio crear un cron. Para MVP, puede ejecutarse:

- desde regression suite;
- desde endpoint ADMIN manual si se justifica;
- o desde servicio interno invocable por futuros jobs.

Si agregas endpoint manual, debe ser `ADMIN`, claro y seguro, por ejemplo:

```text
POST /notifications/sync
```

Pero evalua si conviene. Si lo agregas, documenta que no es scheduler automatico.

## Reglas detalladas

### Inventario

Crear notificacion si:

- producto activo;
- `controlsStock=true`;
- `currentStock <= minimumStock`;
- o `currentStock = 0`.

Dedup sugerido:

```text
inventory.low_stock:<productId>
inventory.out_of_stock:<productId>
```

No incluir costo, proveedor ni informacion sensible en metadata.

### Recordatorios

Crear notificacion si:

- `Reminder.status = PENDING`;
- `dueAt < now`.

Dedup sugerido:

```text
reminder.overdue:<reminderId>
```

No incluir notas completas.

### Citas

Crear notificacion si:

- cita en ventana proxima configurable simple;
- estado `SCHEDULED`;
- no confirmada.

Para MVP, usar una ventana fija razonable, por ejemplo 24 horas.

Dedup sugerido:

```text
booking.upcoming_unconfirmed:<appointmentId>
```

No incluir datos personales completos en metadata.

### Ventas

Crear notificacion si:

- venta `PENDING` o equivalente;
- creada hace mas de N dias.

Para MVP, usar ventana fija simple, por ejemplo 7 dias.

Dedup sugerido:

```text
sale.pending_old:<saleId>
```

No incluir referencia completa de pago ni items completos.

## Destinatarios

MVP recomendado:

- alertas operativas generales dirigidas a `recipientRole: ADMIN`;
- si hay actor/usuario responsable claro y seguro, se puede usar `recipientUserId`;
- evitar notificaciones globales sin rol salvo sistema/admin.

Documentar decisiones.

## Auditoria y privacidad

- Registrar `SystemEvent` seguro para ejecucion de sync si agregas endpoint/manual run.
- No copiar title/summary completo en metadata de auditoria si contiene datos de negocio.
- Verificar que metadata no contenga:
  - `passwordHash`;
  - JWT;
  - tokens;
  - `storageKey`;
  - snapshot;
  - notas clinicas;
  - diagnostico/tratamiento;
  - referencias completas de pago;
  - contenido de documentos.

## Pruebas

Agregar regression:

- regla inventario bajo/sin stock crea notificacion idempotente;
- producto sin control de stock no crea notificacion;
- reminder vencido pendiente crea notificacion idempotente;
- cita proxima `SCHEDULED` crea notificacion;
- venta pendiente antigua crea notificacion;
- repetir sync no duplica por `dedupeKey`;
- metadata segura.

## Verificaciones obligatorias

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

Cierre:

```powershell
git diff --check
git status --short
```

## Documentacion

Actualizar:

- `README.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

Actualizar Excel QA solo si agregas casos manuales concretos.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_28_3_REGLAS_AUTOMATICAS_NOTIFICACIONES_HANDOFF.md
```

Formato:

```md
# Hito 28.3 - Reglas automaticas iniciales de notificaciones

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_28_3_REGLAS_AUTOMATICAS_NOTIFICACIONES_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(notifications): add initial notification rules
```
