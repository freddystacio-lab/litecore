# Hito 27.1 - Backend registry de permisos finos

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito toca seguridad y autorizacion. Debe ser incremental, compatible con `ADMIN` y `STAFF`, y no debe introducir tablas nuevas ni roles dinamicos todavia.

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
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `backend/src/auth/`
- `backend/src/users/`
- `backend/scripts/regression-suite.ts`

## Objetivo

Implementar una base backend reusable de permisos finos sin cambiar el modelo de datos:

- crear un registry tipado de permisos canonicos;
- mapear `ADMIN` y `STAFF` a permisos derivados en codigo;
- agregar helpers/servicio para consultar permisos;
- mantener `@Roles(...)` y `RolesGuard` funcionando como hasta ahora;
- no migrar Prisma;
- no agregar roles nuevos a `UserRole`;
- no cambiar masivamente controladores si no es necesario;
- agregar pruebas de regresion que validen permisos criticos actuales.

La idea es preparar LiteCore para permisos finos, no activar todavia un editor visual ni permisos persistidos en DB.

## Alcance permitido

Puedes modificar:

- `backend/src/auth/**`
- `backend/scripts/regression-suite.ts`
- documentacion relacionada

Puedes crear archivos nuevos dentro de `backend/src/auth/permissions/` o similar.

No modifiques:

- `backend/prisma/schema.prisma`
- migraciones Prisma
- frontend funcional
- `.env`
- reglas grandes de negocio

## Diseno esperado

### 1. Registry de permisos

Crear una lista central tipada de permisos canonicos. Ejemplos esperados:

- `users.read`
- `users.manage`
- `settings.manage`
- `customers.read`
- `customers.write`
- `customers.delete`
- `subjects.read`
- `subjects.write`
- `subjects.delete`
- `bookings.read`
- `bookings.write`
- `bookings.delete`
- `work_sessions.read`
- `work_sessions.manage`
- `inventory.read`
- `inventory.adjust`
- `products.manage`
- `quotes.read`
- `quotes.manage`
- `sales.read`
- `sales.create`
- `sales.confirm`
- `sales.cancel`
- `payments.read`
- `payments.create`
- `payments.void`
- `cash.read`
- `cash.open`
- `cash.close`
- `cash.movement`
- `documents.generate`
- `documents.read`
- `attachments.manage`
- `custom_fields.manage_definitions`
- `reports.view`
- `exports.personal_data`

Si ajustas nombres, mantenlos consistentes y documenta la razon.

### 2. Mapeo por rol actual

Definir permisos derivados para:

- `ADMIN`: permisos administrativos completos del MVP.
- `STAFF`: permisos operativos limitados segun lo que hoy ya puede hacer.

No inventes roles nuevos en codigo ejecutable.

### 3. Helper o servicio

Agregar una funcion/servicio reusable, por ejemplo:

- `getRolePermissions(role)`
- `roleHasPermission(role, permission)`
- `assertRolePermission(role, permission)`

El objetivo es que futuros hitos puedan migrar controles desde `@Roles` hacia permisos de forma controlada.

### 4. Integracion minima

No reemplaces todos los guards.

Integra el helper en puntos pequenos donde agregue valor inmediato, por ejemplo:

- pruebas de regresion;
- un endpoint read-only futuro no es necesario;
- documentacion Swagger no es requerida.

Si decides crear un decorador `@Permissions(...)`, debe ser no invasivo y no romper `@Roles(...)`. Si esto aumenta demasiado el alcance, no lo hagas.

### 5. Pruebas

Ampliar regression suite para validar:

- `ADMIN` contiene permisos criticos: `users.manage`, `settings.manage`, `inventory.adjust`, `cash.close`, `payments.void`.
- `STAFF` no contiene permisos administrativos: `users.manage`, `settings.manage`, `inventory.adjust`, `cash.close`, `payments.void`, `exports.personal_data`.
- `STAFF` conserva permisos operativos de lectura/uso que correspondan.
- El mapeo no expone permisos inexistentes.

Si hay helpers exportados, prueba directamente esos helpers o cubrelos via una ruta/regresion existente.

## Verificaciones obligatorias

Ejecutar:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
git diff --check
git status --short
```

Si Docker/PostgreSQL no esta disponible, documenta el bloqueo en el handoff y ejecuta al menos lint/build.

## Documentacion

Actualizar:

- `README.md`
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

No actualices Excel QA salvo que agregues casos manuales reales.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_27_1_BACKEND_REGISTRY_PERMISOS_HANDOFF.md
```

Formato:

```md
# Hito 27.1 - Backend registry de permisos finos

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_27_1_BACKEND_REGISTRY_PERMISOS_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(auth): add canonical permission registry
```
