# Hito 27.2 - Matriz read-only de roles y permisos en Equipo

## RAZONAMIENTO RECOMENDADO

MEDIO-ALTO.

Este hito toca frontend y una exposicion backend read-only de permisos. No debe permitir editar permisos, crear roles dinamicos ni modificar Prisma.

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
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/handoffs/HITO_27_1_BACKEND_REGISTRY_PERMISOS_HANDOFF.md`
- `backend/src/auth/permissions/`
- `backend/src/users/`
- `frontend/src/pages/UsersPage.tsx`
- `frontend/src/api/vetlite-api.ts`

## Objetivo

Hacer visible para el administrador la diferencia entre roles actuales sin permitir configuracion avanzada todavia.

Resultado esperado:

- La pantalla `Equipo` debe explicar claramente que:
  - `ADMIN` administra el sistema y acciones sensibles.
  - `STAFF` opera el dia a dia con restricciones.
- Debe existir una matriz read-only de permisos/capacidades basada en el registry backend.
- No debe existir editor de permisos.
- No deben existir roles nuevos reales.
- No debe cambiar `UserRole`.

## Alcance permitido

Puedes modificar:

- `backend/src/users/**`
- `backend/src/auth/permissions/**` solo si necesitas helpers de presentacion seguros.
- `backend/scripts/regression-suite.ts`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/UsersPage.tsx`
- `frontend/src/styles.css`
- documentacion.

No modifiques:

- `backend/prisma/schema.prisma`
- migraciones Prisma
- `.env`
- guards globales salvo bug claro
- permisos reales de endpoints

## Backend esperado

Agregar un endpoint read-only protegido por `ADMIN`, por ejemplo:

```text
GET /users/role-permissions
```

Debe devolver:

- roles actuales disponibles: `ADMIN`, `STAFF`;
- permisos por rol derivados desde `getRolePermissions`;
- metadata de presentacion minima:
  - key del permiso;
  - modulo o grupo;
  - label corto;
  - descripcion corta opcional.

Reglas:

- No exponer nada sensible.
- No aceptar payload.
- No permitir editar permisos.
- No devolver roles futuros como roles reales. Si se mencionan, debe ser en docs, no como dato operativo.
- `STAFF` debe recibir `403` si intenta llamar este endpoint.

## Frontend esperado

En `Equipo`:

- Agregar una seccion read-only "Roles y permisos" o equivalente.
- Mostrar tarjetas/resumen:
  - `ADMIN`
  - `STAFF`
- Mostrar matriz o tabla simple con permisos agrupados por modulo.
- Indicar que esta matriz es informativa y que la edicion fina de permisos queda planificada.
- Mantener UI profesional, compacta y legible.
- No saturar la pantalla principal: si hace falta, usar tabs, acordeon o seccion plegable.
- Respetar responsive `390x760`.
- Mantener mensajes claros para `401/403`.

## Pruebas requeridas

Backend:

- `ADMIN` puede consultar matriz.
- `STAFF` recibe `403 AUTH_ROLE_DENIED`.
- respuesta contiene permisos canonicos para `ADMIN` y `STAFF`.
- no contiene permisos no canonicos.
- no contiene secretos.

Frontend:

- login admin;
- abrir `/users`;
- ver seccion de roles/permisos;
- matriz visible;
- responsive `390x760`;
- consola sin errores.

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
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

Actualizar Excel QA solo si agregas casos manuales concretos y utiles para Jorge.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_27_2_EQUIPO_MATRIZ_PERMISOS_READONLY_HANDOFF.md
```

Formato:

```md
# Hito 27.2 - Matriz read-only de roles y permisos en Equipo

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_27_2_EQUIPO_MATRIZ_PERMISOS_READONLY_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(users): show read-only role permissions
```
