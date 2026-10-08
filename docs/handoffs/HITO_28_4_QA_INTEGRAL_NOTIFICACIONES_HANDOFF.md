# Hito 28.4 - QA integral de notificaciones

## Que hizo

- Valido integralmente el flujo de notificaciones internas: API protegida,
  visibilidad por usuario/rol/global `ADMIN`, acciones `read`/`dismiss`,
  filtros, idempotencia por `dedupeKey`, reglas automaticas iniciales,
  auditoria y metadata segura.
- Ejecuto QA HTTP adicional con API temporal y datos aislados.
- Ejecuto QA navegador del centro de notificaciones en desktop y `390x760`.
- Reviso `SystemEvent` para `notification.created`, `notification.read`,
  `notification.dismissed` y `notification_rules.synced`.
- Actualizo documentacion de cierre del hito.
- No agrego funcionalidades nuevas, canales externos, scheduler, endpoints,
  migraciones ni fixes funcionales.

## Archivos modificados

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_28_4_QA_INTEGRAL_NOTIFICACIONES_HANDOFF.md`

## Comandos ejecutados

- `Get-Content` del prompt y archivos obligatorios de contexto.
- `Get-ChildItem -Recurse backend/src/notifications`
- `rg` para ubicar secciones y pruebas de notificaciones.
- `npx.cmd prisma validate` en `backend/`
- `npx.cmd prisma migrate status` en `backend/`
- `npm.cmd run lint` en `backend/`
- `npm.cmd run build` en `backend/`
- `npm.cmd run db:check` en `backend/`
- `npm.cmd run test:regression` en `backend/`
- `npm.cmd run test:qa` en `backend/`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- Scripts Node temporales por stdin para QA HTTP, auditoria y datos UI.
- Backend temporal `node dist/main.js` en puertos `3144` y `3145`.
- Frontend temporal `npm.cmd run dev -- --host 127.0.0.1 --port=5185`.
- QA navegador con Browser plugin.
- Limpieza de usuarios/notificaciones/eventos QA temporales.
- Apagado de procesos QA y verificacion de puertos.
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- `npx.cmd prisma validate`: OK.
- `npx.cmd prisma migrate status`: OK, 27 migraciones al dia.
- Backend `npm.cmd run lint`: OK.
- Backend `npm.cmd run build`: OK.
- Backend `npm.cmd run db:check`: OK contra PostgreSQL local
  `127.0.0.1:5433`.
- Backend `npm.cmd run test:regression`: OK, `181/181`.
- Backend `npm.cmd run test:qa`: OK, regression `181/181` y config safety
  `5/5`.
- Frontend `npm.cmd run lint`: OK.
- Frontend `npm.cmd run build`: OK, con warning Vite conocido de chunk mayor
  a 500 kB.
- QA HTTP: OK para `401` sin token, login `ADMIN/STAFF`, visibilidad correcta,
  exclusion de notificacion ajena y global `ADMIN` para `STAFF`, `read`,
  `dismiss`, `DISMISSED` terminal, filtros por estado/categoria/severidad,
  limite invalido `400` y respuesta sin secretos.
- QA reglas automaticas: OK por regresion `NOTIF-RULE-001` a
  `NOTIF-RULE-006`, cubriendo inventario bajo/sin stock, exclusion sin control
  de stock, recordatorio vencido, cita proxima, venta pendiente antigua,
  idempotencia y metadata segura.
- QA auditoria: OK; `SystemEvent` revisado sin JWT, `passwordHash`, tokens,
  `storageKey`, snapshots, referencias completas de pago, notas ni contenido
  clinico.
- QA frontend: login `ADMIN`, campana visible, contador, panel abre/cierra,
  filtros, marcar como leida, descartar, estado vacio, responsive `390x760` y
  consola sin errores. Login `STAFF` validado: ve su notificacion permitida y
  no ve las notificaciones QA de `ADMIN`.
- Puertos QA `3144`, `3145` y `5185`: servidores apagados al cierre; solo
  quedaron conexiones `TIME_WAIT` transitorias durante la verificacion.

## Problemas o dudas

- `docs/VetLite_QA_Test_Cases.xlsx` no se edito. La skill de spreadsheets
  exige `@oai/artifact-tool` mediante un loader de dependencias, pero ese
  loader no estuvo disponible como herramienta en esta sesion. Se documento el
  bloqueo y no se forzo una edicion alternativa insegura.
- El contador `STAFF` en QA navegador incluyo una notificacion persistente
  previa ademas de la notificacion QA; la validacion de permisos se hizo por
  contenido del panel, confirmando que `STAFF` no ve las notificaciones QA de
  `ADMIN`.

## Commit sugerido

`test: validate notifications flow`
