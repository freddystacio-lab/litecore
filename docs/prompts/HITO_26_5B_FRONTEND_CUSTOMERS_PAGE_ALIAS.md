# Hito 26.5B - Frontend Tutores usando customersApi

**RAZONAMIENTO RECOMENDADO: MEDIO**

## Instruccion corta

Lee este archivo completo y ejecuta el hito descrito aqui. No necesitas leer
otros chats ni reconstruir contexto desde cero. Si falta algo, usa primero los
documentos indicados abajo.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Antes de modificar codigo, confirma:

```powershell
Get-Location
Test-Path frontend/src/pages/TutorsPage.tsx
Test-Path frontend/src/api/vetlite-api.ts
Test-Path docs/LITECORE_MIGRATION_PLAN.md
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa
ruta. No hagas busquedas amplias por todo `C:\Users\jorge` salvo que la ruta
obligatoria no exista.

## Lectura minima requerida

Antes de modificar codigo, lee solo lo necesario:

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/hooks/useBusinessLabels.ts`
- `frontend/src/config/navigation-registry.ts`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques, sin romper funcionalidad existente.

Ya existe:

- backend `/customers` como alias de `/tutors`;
- frontend `customersApi` y tipo `Customer` como alias compatible de `Tutor`;
- UI visible VetLite con label "Tutores";
- ruta frontend actual `/tutors`;
- navegacion interna con id `customers` pero path `/tutors`.

Ahora queremos que la pantalla actual de Tutores consuma internamente el alias
LiteCore, sin cambiar su experiencia visible.

## Objetivo

Actualizar `TutorsPage.tsx` para usar `customersApi` o funciones equivalentes
de `vetlite-api.ts` en vez de llamar directamente a funciones legacy de tutores.

En simple:

- La pantalla visible sigue siendo "Tutores".
- La ruta sigue siendo `/tutors`.
- Los formularios siguen luciendo igual.
- Las validaciones y mensajes siguen funcionando.
- Internamente las llamadas HTTP deben ir a `/customers`.
- No cambiar backend ni Prisma.

## Alcance permitido

Puedes modificar:

- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/api/vetlite-api.ts` solo si falta algun alias pequeño o tipo necesario.
- documentacion indicada abajo.

Evitar modificar:

- backend;
- Prisma;
- migraciones;
- rutas visibles;
- labels visibles;
- estilos visuales salvo ajuste minimo inevitable.

## Reglas importantes

- No modificar `backend/prisma/schema.prisma`.
- No crear migraciones.
- No cambiar backend.
- No cambiar ruta `/tutors`.
- No renombrar el archivo `TutorsPage.tsx` todavia.
- No cambiar textos visibles de "Tutores" a "Clientes" o "Customers".
- No tocar `.env`.
- No hacer commit.
- Mantener compatibilidad con tipos existentes si otras paginas aun importan `Tutor`.

## Implementacion esperada

Preferencia de bajo riesgo:

- Cambiar imports de API en `TutorsPage.tsx` para usar:
  - `customersApi.list`
  - `customersApi.create`
  - `customersApi.update`
  - `customersApi.delete`
  - tipo `Customer` si corresponde.
- Mantener query keys actuales si cambiarlas puede afectar cache o pruebas.
- Si cambias query keys a un nombre LiteCore, documentarlo y revisar que no rompa invalidaciones.
- Mantener los DTO/payloads iguales porque `CustomerInput` es compatible con `TutorInput`.

## Verificaciones requeridas

Ejecutar:

```powershell
npm.cmd run lint
npm.cmd run build
git diff --check
git status --short
```

Desde `frontend/` para lint/build.

Si no hay backend vivo, no es bloqueante porque este hito no cambia backend ni
pantallas visibles, pero documenta que no hubo QA navegador/runtime.

## Criterios de exito

- Frontend lint/build pasan.
- `TutorsPage.tsx` compila usando `customersApi` o alias equivalente.
- UI visible sigue mostrando labels VetLite.
- No se cambian rutas frontend.
- No hay cambios backend.
- No hay cambios Prisma.
- No hay migraciones nuevas.

## Documentacion a actualizar

Actualizar:

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/CHAT_HANDOFF.md`

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_5B_FRONTEND_CUSTOMERS_PAGE_ALIAS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.5B - Frontend Tutores usando customersApi

## Que hizo
- ...

## Archivos modificados
- ...

## Comandos ejecutados
- ...

## Resultados/pruebas
- ...

## Problemas o dudas
- ...

## Commit sugerido
`feat(frontend): route tutors page through customers API`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_5B_FRONTEND_CUSTOMERS_PAGE_ALIAS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
