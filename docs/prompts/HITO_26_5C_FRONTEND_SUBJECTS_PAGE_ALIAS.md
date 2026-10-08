# Hito 26.5C - Frontend Mascotas usando subjectsApi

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
Test-Path frontend/src/pages/PetsPage.tsx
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
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/hooks/useBusinessLabels.ts`
- `frontend/src/config/navigation-registry.ts`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques, sin romper funcionalidad existente.

Ya existe:

- backend `/subjects` como alias de `/pets`;
- frontend `subjectsApi` y tipo `Subject` como alias compatible de `Pet`;
- frontend `customersApi` ya usado internamente por `TutorsPage.tsx`;
- UI visible VetLite con label "Mascotas";
- ruta frontend actual `/pets`;
- navegacion interna con id `subjects` pero path `/pets`.

Ahora queremos que la pantalla actual de Mascotas consuma internamente el alias
LiteCore, sin cambiar su experiencia visible.

## Objetivo

Actualizar `PetsPage.tsx` para usar `subjectsApi` o funciones equivalentes de
`vetlite-api.ts` en vez de llamar directamente a funciones legacy de mascotas.

En simple:

- La pantalla visible sigue siendo "Mascotas".
- La ruta sigue siendo `/pets`.
- Los formularios siguen luciendo igual.
- Las validaciones y mensajes siguen funcionando.
- Las relaciones visibles con Tutores se mantienen.
- Internamente las llamadas HTTP de mascotas deben ir a `/subjects`.
- No cambiar backend ni Prisma.

## Alcance permitido

Puedes modificar:

- `frontend/src/pages/PetsPage.tsx`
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
- No cambiar ruta `/pets`.
- No renombrar el archivo `PetsPage.tsx` todavia.
- No cambiar textos visibles de "Mascotas" a "Subjects".
- No tocar `.env`.
- No hacer commit.
- Mantener compatibilidad con tipos existentes si otras paginas aun importan `Pet`.
- Si el formulario hoy envia `tutorId`, puedes mantenerlo como legacy compatible o mapearlo cuidadosamente a `customerId`; prioriza bajo riesgo.

## Implementacion esperada

Preferencia de bajo riesgo:

- Cambiar imports de API en `PetsPage.tsx` para usar:
  - `subjectsApi.list`
  - `subjectsApi.create`
  - `subjectsApi.update`
  - `subjectsApi.delete`
  - tipo `Subject` si corresponde.
- Mantener query keys actuales si cambiarlas puede afectar cache o pruebas.
- Si cambias query keys a un nombre LiteCore, documentarlo y revisar que no rompa invalidaciones.
- Mantener los payloads de formulario funcionando. `SubjectLegacyInput` permite seguir usando `tutorId`; `SubjectInput` permite `customerId`.
- No cambiar llamadas de Tutores salvo que sea estrictamente necesario. Si se usan tutores para selector, pueden seguir viniendo de la capa actual o `customersApi` si ya esta disponible y es de bajo riesgo.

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
- `PetsPage.tsx` compila usando `subjectsApi` o alias equivalente.
- UI visible sigue mostrando labels VetLite.
- Ruta `/pets` no cambia.
- Formularios siguen usando tutor/customer de forma compatible.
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
docs/handoffs/HITO_26_5C_FRONTEND_SUBJECTS_PAGE_ALIAS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.5C - Frontend Mascotas usando subjectsApi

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
`feat(frontend): route pets page through subjects API`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_5C_FRONTEND_SUBJECTS_PAGE_ALIAS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
