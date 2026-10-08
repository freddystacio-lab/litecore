# Hito 28.3 - Reglas automaticas iniciales de notificaciones

## Que hizo

- Agrego `NotificationRulesService` como servicio backend interno en
  `backend/src/notifications/notification-rules.service.ts`.
- Implemento `runInitialNotificationRules()` y metodos separados para
  inventario, recordatorios, citas y ventas.
- Implemento reglas MVP para producto bajo stock, producto sin stock,
  recordatorio vencido `PENDING`, cita proxima `SCHEDULED` dentro de 24 horas
  y venta `PENDING` creada hace mas de 7 dias.
- Todas las reglas crean notificaciones in-app con
  `createOrUpdateByDedupeKey`, destinatario `recipientRole: ADMIN` y metadata
  segura.
- Agrego auditoria segura `notification_rules.synced` para ejecuciones del
  runner interno.
- No agrego endpoint manual, cron real, scheduler persistente, canales
  externos, preferencias ni frontend.

## Archivos modificados

- `README.md`
- `backend/scripts/regression-suite.ts`
- `backend/src/notifications/notification-rules.service.ts`
- `backend/src/notifications/notifications.module.ts`
- `docs/CHAT_HANDOFF.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_28_3_REGLAS_AUTOMATICAS_NOTIFICACIONES_HANDOFF.md`

## Comandos ejecutados

- `Get-Content` del prompt y archivos obligatorios de contexto.
- `rg --files backend/src/notifications`
- `rg --files backend/src/inventory`
- `rg --files backend/src/reminders`
- `rg --files backend/src/appointments`
- `rg --files backend/src/sales`
- `Get-Content backend/scripts/regression-suite.ts`
- `git status --short`
- `npm.cmd run lint` en `backend/`
- `npm.cmd run build` en `backend/`
- `npm.cmd run test:regression` en `backend/`
- `npm.cmd run db:check` en `backend/`
- `npm.cmd run test:qa` en `backend/`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Primer `npm.cmd run lint` backend detecto un import faltante
  (`ReminderStatus`) en la regresion; se corrigio.
- Backend `npm.cmd run lint`: OK.
- Backend `npm.cmd run build`: OK.
- Backend `npm.cmd run db:check`: OK contra PostgreSQL local
  `127.0.0.1:5433`.
- Backend `npm.cmd run test:regression`: OK, `181/181`.
- Backend `npm.cmd run test:qa`: OK, regression `181/181` y config safety
  `5/5`.
- Frontend `npm.cmd run lint`: OK.
- Frontend `npm.cmd run build`: OK; mantiene warning Vite conocido por chunk
  mayor a 500 kB.
- `git diff --check`: OK, solo warnings CRLF esperados en Windows.
- `git status --short`: muestra los archivos modificados/nuevos del hito.
- Regresion nueva:
  - `NOTIF-RULE-001`: inventario bajo/sin stock y exclusion sin control de
    stock.
  - `NOTIF-RULE-002`: recordatorio vencido idempotente.
  - `NOTIF-RULE-003`: cita proxima `SCHEDULED` idempotente.
  - `NOTIF-RULE-004`: venta `PENDING` antigua idempotente.
  - `NOTIF-RULE-005`: runner completo idempotente y auditoria segura.
  - `NOTIF-RULE-006`: metadata segura sin costos, proveedores, notas,
    snapshots, tokens, referencias ni items completos.

## Problemas o dudas

- No se implemento resolucion/expiracion automatica cuando una condicion deja
  de aplicar; queda para un hito posterior con semantica clara.
- No se agrego endpoint `POST /notifications/sync`; el servicio queda interno
  para evitar exponer una accion administrativa manual antes del QA integral.
- La ventana de citas queda fija en 24 horas y ventas pendientes antiguas en 7
  dias; configuracion por negocio queda fuera de alcance.

## Commit sugerido

`feat(notifications): add initial notification rules`
