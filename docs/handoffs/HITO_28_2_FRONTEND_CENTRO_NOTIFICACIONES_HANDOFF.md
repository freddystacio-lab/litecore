# Hito 28.2 - Frontend centro de notificaciones

## Que hizo

- Agrego cliente API tipado para `/notifications`.
- Agrego campana en el topbar con contador de notificaciones `UNREAD`.
- Agrego panel in-app responsive con filtros por estado, categoria y severidad.
- Agrego listado seguro con titulo, resumen, categoria, severidad, fecha y
  estado.
- Agrego acciones para marcar como leida y descartar.
- Agrego estados de carga, vacio y error.
- Evito mostrar metadata completa, `dedupeKey`, destinatarios e IDs tecnicos.
- No agrego backend, endpoints, reglas automaticas, canales externos,
  preferencias ni creacion manual desde UI.

## Archivos modificados

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_28_2_FRONTEND_CENTRO_NOTIFICACIONES_HANDOFF.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/components/NotificationCenter.tsx`
- `frontend/src/styles.css`

## Comandos ejecutados

- `Get-Content` del prompt y archivos obligatorios de contexto.
- `Get-ChildItem -Recurse backend/src/notifications`
- `rg` para ubicar contratos y secciones documentales.
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- `npm.cmd run lint` en `backend/`
- `npm.cmd run build` en `backend/`
- `npm.cmd run db:check` en `backend/`
- `npm.cmd run test:regression` en `backend/`
- `npm.cmd run test:qa` en `backend/`
- Script Prisma temporal por stdin para crear usuario/notificacion QA.
- `npm.cmd run start:prod` temporal en backend con `PORT=3138`,
  `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=0` y CORS para `5182`.
- `npm.cmd run dev -- --host 127.0.0.1 --port 5182` temporal en frontend con
  `VITE_API_BASE_URL=http://127.0.0.1:3138`.
- QA navegador con in-app browser en desktop y viewport `390x760`.
- Script Prisma temporal por stdin para borrar usuario/notificacion QA.
- `git diff --check`
- `git status --short`

## Resultados/pruebas

- Frontend lint: OK.
- Frontend build: OK; mantiene warning Vite conocido de chunk mayor a 500 kB.
- Backend lint: OK.
- Backend build: OK.
- `db:check`: OK contra PostgreSQL local `127.0.0.1:5433`.
- `test:regression`: OK, `175/175` passed.
- `test:qa`: OK, incluye regression `175/175` y config safety `5/5`.
- QA navegador: login ADMIN temporal OK; campana muestra contador `1`;
  panel muestra la notificacion sin metadata completa, `dedupeKey` ni IDs
  tecnicos; marcar como leida actualiza contador/estado; descartar deja la
  notificacion terminal; filtro `UNREAD` muestra estado vacio.
- Responsive `390x760`: panel dentro del viewport, sin overflow horizontal
  global.
- Consola navegador: sin errores.
- Datos QA temporales eliminados: usuario `h28-2-admin@vetlite.local` y
  notificacion `qa.h28.2:*` quedaron en cero.
- `git diff --check`: OK, solo warnings CRLF esperados en Windows.
- `git status --short`: muestra los archivos modificados/nuevos del hito.

## Problemas o dudas

- No se actualizo `docs/VetLite_QA_Test_Cases.xlsx`: la skill de spreadsheet
  exige runtime de authoring/render que no estuvo expuesto en esta sesion, y
  no se uso una libreria alternativa para evitar romper el contrato de la
  skill. Casos manuales utiles para agregar despues:
  `H28.2-001` centro vacio, `H28.2-002` notificacion unread,
  `H28.2-003` marcar como leida y `H28.2-004` descartar.
- La navegacion a entidades relacionadas queda pendiente porque las pantallas
  actuales no tienen rutas de detalle por entidad relacionadas con
  `relatedEntityType/relatedEntityId`.

## Commit sugerido

`feat(frontend): add notification center`
