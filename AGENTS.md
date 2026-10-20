# VetLite / LiteCore

Trabaja desde la raiz Git de este proyecto. No dependas de una ruta absoluta.

## Fuentes de verdad

- Producto y alcance: `docs/PROJECT_BRIEF.md` y `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`.
- Arquitectura: `docs/ARCHITECTURE.md`, `docs/DOMAIN_MODEL.md` y `docs/adr/`.
- Seguridad y privacidad: `docs/SECURITY_CHECKLIST.md` y documentos `docs/PRIVACY_*`.
- Operacion y coordinacion: `docs/DOCUMENTATION_GUIDE.md`, `docs/SESSION_HANDOFF.md` (estado vigente) y `docs/CHAT_HANDOFF.md` (protocolo/historial entre chats).
- Los specs y ADR versionados prevalecen sobre mensajes de chat o memorias externas.

## Cambios

- Para implementar o corregir una funcionalidad de principio a fin, aplica `development-loop`.
- Usa OpenSpec para features, cambios de comportamiento y refactors con riesgo cuando `openspec/` exista.
- Para UI, autenticacion o Docker aplica `web-app-standards` y carga solo la referencia pertinente.
- No crees un ADR para cambios triviales. Crealo para decisiones tecnicas costosas de revertir y enlaza el identificador OpenSpec.
- No cambies Prisma, dependencias, migraciones ni datos compartidos en paralelo sin un propietario explicito.
- Preserva los labels visibles de VetLite salvo que exista una migracion aprobada hacia LiteCore.

## Verificacion

- Backend: `npm.cmd run lint` y `npm.cmd run build` en `backend/`.
- Frontend: `npm.cmd run lint` y `npm.cmd run build` en `frontend/`.
- Usa `npm.cmd run test:qa` solo cuando Docker/PostgreSQL esten disponibles y el cambio justifique la suite aislada completa.
- Para cambios UI, aplica la skill `verify-change` y Playwright cuando este configurado.
- Para commits, revisiones, push o PR aplica `git-delivery`; commit no implica publicacion.

## Agentes y worktrees

- Aplica `worktree-handoff` para tareas paralelas.
- El flujo objetivo usa Herdr como cockpit y orquestador local. Cuando `HERDR_ENV=1`, usa Herdr para crear/observar agentes y worktrees; fuera de Herdr no simules que controlas una sesion.
- Git, el SHA del commit y el handoff versionado son la autoridad; los mensajes entre agentes son avisos.
- El usuario conserva aprobacion final sobre instalaciones, publicaciones, contacto externo y compromisos.
