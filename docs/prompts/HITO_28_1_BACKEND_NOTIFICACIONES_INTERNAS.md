# Hito 28.1 - Backend MVP de notificaciones internas

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito introduce modelo de datos y API nueva. Debe ser conservador: solo notificaciones in-app, sin canales externos, sin automatizaciones que muten datos y sin envios reales.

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
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `backend/src/app.module.ts`
- `backend/src/system-events/`
- `backend/src/activity-logs/`
- `backend/scripts/regression-suite.ts`

## Objetivo

Implementar backend MVP de notificaciones internas:

- modelo Prisma `Notification`;
- enums cerrados;
- API protegida para listar, ver detalle, marcar como leida y descartar;
- creacion interna segura desde servicio backend;
- permisos `ADMIN/STAFF`;
- auditoria segura;
- regresion automatizada;
- documentacion actualizada.

No implementar frontend todavia.
No implementar email, WhatsApp, SMS, webhooks ni jobs automaticos.
No crear reglas automaticas de stock/citas/ventas en este hito.

## Modelo esperado

Agregar `Notification` con campos similares a:

- `id`
- `category`
- `severity`
- `title`
- `summary?`
- `status`
- `recipientUserId?`
- `recipientRole?`
- `relatedEntityType?`
- `relatedEntityId?`
- `sourceAction?`
- `dedupeKey?`
- `metadata?`
- `readAt?`
- `dismissedAt?`
- `createdAt`
- `updatedAt`

Enums sugeridos:

- `NotificationCategory`: `AGENDA`, `REMINDERS`, `INVENTORY`, `SALES_PAYMENTS`, `CASH_REGISTER`, `DOCUMENTS`, `SECURITY`, `SYSTEM`
- `NotificationSeverity`: `INFO`, `ACTION_REQUIRED`, `WARNING`, `CRITICAL`
- `NotificationStatus`: `UNREAD`, `READ`, `DISMISSED`

Si ajustas nombres, documenta la razon.

## Reglas de seguridad y privacidad

- No guardar contenido clinico sensible completo.
- No guardar notas privadas completas.
- No guardar referencias completas de pago.
- No guardar snapshots comerciales completos.
- No guardar contenido de documentos ni archivos.
- No guardar JWT, passwordHash, reset tokens, storageKey ni secretos.
- `metadata` debe ser acotada y segura.
- `dedupeKey` debe permitir evitar duplicados futuros.

## API esperada

Crear modulo backend `notifications`.

Endpoints sugeridos:

```text
GET /notifications
GET /notifications/:id
PATCH /notifications/:id/read
PATCH /notifications/:id/dismiss
```

Reglas:

- Auth requerida.
- `ADMIN` puede ver notificaciones propias, por rol `ADMIN`, por rol global administrativo o de sistema segun criterio documentado.
- `STAFF` puede ver notificaciones propias o destinadas a `STAFF`.
- Un usuario no debe ver notificaciones destinadas exclusivamente a otro usuario.
- Marcar leida/descartar solo si el usuario puede verla.
- Estados terminales deben ser consistentes: `DISMISSED` no deberia volver a `UNREAD`.

## Servicio interno

Agregar metodo reusable para crear notificaciones desde backend, por ejemplo:

```ts
createNotification(input)
createOrUpdateByDedupeKey(input)
```

Debe quedar listo para que Hito 28.3 cree reglas automaticas, pero este hito no debe activar esas reglas todavia.

## Auditoria

Registrar `SystemEvent` seguro para:

- `notification.created`
- `notification.read`
- `notification.dismissed`

No registrar `title`, `summary` ni metadata completa si puede contener datos de negocio. Registrar ids, categoria, severidad, status y destinatario de forma acotada.

No es obligatorio crear `ActivityLog` si no hay entidad de negocio clara; si decides hacerlo, justifica.

## DTOs y Swagger

Agregar DTOs con Swagger:

- respuesta de notificacion;
- query de listado con filtros:
  - `status?`
  - `category?`
  - `severity?`
  - `limit?`
- params por id.

Validar enums y limites.

## Regresion

Agregar casos a `backend/scripts/regression-suite.ts`, por ejemplo:

- `NOTIF-001`: ADMIN crea o recibe notificacion interna y puede listarla.
- `NOTIF-002`: STAFF no ve notificacion destinada a otro usuario.
- `NOTIF-003`: destinatario puede marcar como leida.
- `NOTIF-004`: destinatario puede descartar.
- `NOTIF-005`: metadata y auditoria no exponen secretos.
- `NOTIF-006`: dedupeKey evita duplicados si se implementa upsert/dedupe.

Mantener datos QA limpios si corresponde.

## Verificaciones obligatorias

Ejecutar:

```powershell
npx.cmd prisma format
npx.cmd prisma validate
npm.cmd run prisma:migrate -- --name add_notifications
npm.cmd run prisma:generate
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
git diff --check
git status --short
```

Si Docker/PostgreSQL no esta disponible, documenta bloqueo y ejecuta lo posible. No simules resultados.

## Documentacion

Actualizar:

- `README.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/ROADMAP.md`
- `docs/DOMAIN_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

Actualizar Excel QA solo si agregas casos manuales concretos.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_28_1_BACKEND_NOTIFICACIONES_INTERNAS_HANDOFF.md
```

Formato:

```md
# Hito 28.1 - Backend MVP de notificaciones internas

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_28_1_BACKEND_NOTIFICACIONES_INTERNAS_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(notifications): add in-app notifications backend
```
