# Hito 28.1 - Backend MVP de notificaciones internas

## Que hizo

- Agrego modelo Prisma `Notification` y enums cerrados
  `NotificationCategory`, `NotificationSeverity` y `NotificationStatus`.
- Creo modulo backend `notifications` con endpoints protegidos:
  `GET /notifications`, `GET /notifications/:id`,
  `PATCH /notifications/:id/read` y `PATCH /notifications/:id/dismiss`.
- Implemento visibilidad conservadora por destinatario directo, rol sin
  destinatario directo y global solo para `ADMIN`.
- Agrego servicio interno reusable con `createNotification` y
  `createOrUpdateByDedupeKey`.
- Sanitizo `metadata` para evitar secretos, tokens, `storageKey`, snapshots y
  contenido sensible.
- Registro auditoria segura para `notification.created`, `notification.read` y
  `notification.dismissed`, sin copiar `title`, `summary` ni metadata completa.
- Amplio regresion automatizada con `NOTIF-001` a `NOTIF-006`.
- Actualizo documentacion obligatoria del hito.
- No implemento frontend, email, WhatsApp, SMS, webhooks, jobs ni reglas
  automaticas.

## Archivos modificados

- `README.md`
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/20260702180140_add_notifications/migration.sql`
- `backend/scripts/regression-suite.ts`
- `backend/src/app.module.ts`
- `backend/src/notifications/`
- `docs/CHAT_HANDOFF.md`
- `docs/DOMAIN_MODEL.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_28_1_BACKEND_NOTIFICACIONES_INTERNAS_HANDOFF.md`

## Comandos ejecutados

- `Get-Content` del prompt y archivos obligatorios de contexto.
- `npx.cmd prisma format`
- `npx.cmd prisma validate`
- `npm.cmd run prisma:migrate -- --name add_notifications`
- `npm.cmd run prisma:generate`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- `npx.cmd prisma format`: OK.
- `npx.cmd prisma validate`: OK.
- `npm.cmd run prisma:migrate -- --name add_notifications`: OK, creo y aplico
  `20260702180140_add_notifications`.
- `npm.cmd run prisma:generate`: OK.
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK.
- `npm.cmd run db:check`: OK, PostgreSQL local disponible en `127.0.0.1:5433`.
- Primer `npm.cmd run test:regression`: fallo porque `NotificationsModule` no
  importaba `SystemEventsModule`; se corrigio la inyeccion Nest.
- `npm.cmd run test:regression`: OK, `175/175` passed.
- `npm.cmd run test:qa`: OK, regression `175/175` y config safety `5/5`.
- Frontend build dentro de `test:qa`: OK con warning conocido de chunk Vite
  mayor a 500 kB.
- `git diff --check`: OK, solo avisos CRLF de Windows.
- `git status --short`: muestra cambios esperados y archivos nuevos del hito.

## Problemas o dudas

- No se agrego `ActivityLog`: las notificaciones son bandeja interna y no una
  entidad de negocio visible unica para timeline.
- La API no expone endpoint de creacion publica; la creacion queda solo por
  servicio backend interno para evitar canales o reglas no aprobadas.
- Quedan pendientes para hitos posteriores: frontend, contador, reglas
  automaticas, limites por ventana y canales externos.

## Commit sugerido

`feat(notifications): add in-app notifications backend`
