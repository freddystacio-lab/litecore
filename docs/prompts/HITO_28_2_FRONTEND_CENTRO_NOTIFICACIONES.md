# Hito 28.2 - Frontend centro de notificaciones

## RAZONAMIENTO RECOMENDADO

MEDIO-ALTO.

Este hito conecta frontend con la API de notificaciones interna. No debe crear reglas automaticas, canales externos ni endpoints nuevos salvo un bug bloqueante claramente justificado.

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
- `backend/src/notifications/`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/styles.css`

## Objetivo

Implementar el centro de notificaciones in-app en frontend:

- cliente API tipado para `/notifications`;
- indicador/contador en layout;
- panel o pagina de notificaciones;
- listado filtrable basico;
- acciones para marcar como leida y descartar;
- estados vacio/carga/error;
- responsive `390x760`;
- sin exponer metadata sensible.

## Alcance permitido

Puedes modificar:

- `frontend/src/api/vetlite-api.ts`
- `frontend/src/components/AppLayout.tsx`
- componentes nuevos en `frontend/src/components/`
- pagina nueva en `frontend/src/pages/` si conviene
- `frontend/src/App.tsx` si agregas ruta
- `frontend/src/styles.css`
- documentacion

Evita modificar backend. Solo hazlo si detectas un bug bloqueante de API y documentas el motivo.

No implementar:

- reglas automaticas;
- creacion manual de notificaciones desde UI;
- email;
- WhatsApp;
- SMS;
- webhooks;
- preferencias de notificacion;
- jobs programados.

## UI esperada

### Opcion recomendada

Agregar un boton/campana en topbar o layout principal:

- muestra contador de `UNREAD`;
- abre panel desplegable o modal lateral;
- lista notificaciones recientes;
- muestra severidad/categoria/status;
- permite marcar como leida;
- permite descartar;
- tiene link/boton para ver todas si decides crear pagina.

### Pagina opcional

Si conviene por simplicidad, crear `/notifications`:

- listado completo;
- filtros por `status`, `category`, `severity`;
- acciones `read`/`dismiss`;
- estados vacio/carga/error.

No sobrecargar la UI. La version MVP puede ser panel + lista simple.

## Reglas de datos

- Mostrar `title`, `summary`, categoria, severidad, fecha y estado.
- No mostrar metadata completa por defecto.
- Si muestras metadata, debe ser acotada y segura.
- No mostrar `dedupeKey` al usuario final salvo que exista una razon clara.
- No mostrar ids tecnicos salvo en contexto debug/documentado; preferir no mostrarlos.
- Si `relatedEntityType`/`relatedEntityId` existe, puedes dejarlo como pendiente para navegacion futura.

## API frontend

Agregar funciones:

- `listNotifications(token, filter?)`
- `getNotification(token, id)`
- `markNotificationRead(token, id)`
- `dismissNotification(token, id)`

Tipos:

- category;
- severity;
- status;
- notification response;
- filtros.

## Permisos

- Cualquier usuario autenticado puede ver sus notificaciones visibles.
- Si API responde `401`, redirigir como el resto.
- Si API responde `403`, mostrar mensaje claro.
- No esconder errores silenciosamente.

## Pruebas esperadas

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

QA navegador:

- login ADMIN;
- ver campana/centro de notificaciones;
- ver estado vacio si no hay notificaciones;
- crear notificacion QA por via backend interna o script seguro si hace falta;
- confirmar que aparece en UI;
- marcar como leida;
- descartar;
- responsive `390x760`;
- consola sin errores.

No dejes datos QA innecesarios si puedes limpiarlos sin romper historial relevante.

## Documentacion

Actualizar:

- `README.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

Actualizar Excel QA solo si agregas casos manuales utiles, por ejemplo:

- `H28.2-001`: ver centro vacio.
- `H28.2-002`: ver notificacion unread.
- `H28.2-003`: marcar como leida.
- `H28.2-004`: descartar.

## Cierre

Ejecutar:

```powershell
git diff --check
git status --short
```

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_28_2_FRONTEND_CENTRO_NOTIFICACIONES_HANDOFF.md
```

Formato:

```md
# Hito 28.2 - Frontend centro de notificaciones

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_28_2_FRONTEND_CENTRO_NOTIFICACIONES_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(frontend): add notification center
```
