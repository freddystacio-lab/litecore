# Hito 26.5D - Frontend Citas usando bookingsApi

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
Test-Path frontend/src/pages/AppointmentsPage.tsx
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
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/hooks/useBusinessLabels.ts`
- `frontend/src/config/navigation-registry.ts`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques, sin romper funcionalidad existente.

Ya existe:

- backend `/bookings` como alias de `/appointments`;
- frontend `bookingsApi` y tipo `Booking` como alias compatible de `Appointment`;
- `TutorsPage.tsx` ya usa `customersApi`;
- `PetsPage.tsx` ya usa `subjectsApi`;
- UI visible VetLite con label "Citas";
- ruta frontend actual `/appointments`;
- navegacion interna con id `bookings` pero path `/appointments`.

Ahora queremos que la pantalla actual de Citas consuma internamente el alias
LiteCore, sin cambiar su experiencia visible.

## Objetivo

Actualizar `AppointmentsPage.tsx` para usar `bookingsApi` o funciones
equivalentes de `vetlite-api.ts` en vez de llamar directamente a funciones
legacy de citas.

En simple:

- La pantalla visible sigue siendo "Citas".
- La ruta sigue siendo `/appointments`.
- El calendario sigue funcionando igual.
- Drag and drop y resize deben seguir llamando al update correspondiente.
- Las validaciones y mensajes siguen funcionando.
- Las relaciones visibles con Mascotas se mantienen.
- Internamente las llamadas HTTP de citas deben ir a `/bookings`.
- No cambiar backend ni Prisma.

## Alcance permitido

Puedes modificar:

- `frontend/src/pages/AppointmentsPage.tsx`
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
- No cambiar ruta `/appointments`.
- No renombrar el archivo `AppointmentsPage.tsx` todavia.
- No cambiar textos visibles de "Citas" a "Bookings".
- No tocar `.env`.
- No hacer commit.
- Mantener compatibilidad con tipos existentes si otras paginas aun importan `Appointment`.
- Si el formulario hoy envia `petId`, puedes mantenerlo como legacy compatible o mapearlo cuidadosamente a `subjectId`; prioriza bajo riesgo.
- No romper FullCalendar, drag/drop, resize ni filtros por rango.

## Implementacion esperada

Preferencia de bajo riesgo:

- Cambiar imports de API en `AppointmentsPage.tsx` para usar:
  - `bookingsApi.list`
  - `bookingsApi.create`
  - `bookingsApi.update`
  - `bookingsApi.delete`
  - tipo `Booking` si corresponde.
- Mantener query keys actuales si cambiarlas puede afectar cache o pruebas.
- Si cambias query keys a un nombre LiteCore, documentarlo y revisar que no rompa invalidaciones.
- Mantener payloads de formulario funcionando. `BookingLegacyInput` permite seguir usando `petId`; `BookingInput` permite `subjectId`.
- No cambiar llamadas de Mascotas salvo que sea estrictamente necesario. Si se usan mascotas para selector, pueden seguir viniendo de la capa actual o `subjectsApi` si ya esta disponible y es de bajo riesgo.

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
- `AppointmentsPage.tsx` compila usando `bookingsApi` o alias equivalente.
- UI visible sigue mostrando labels VetLite.
- Ruta `/appointments` no cambia.
- Calendario, tabla, formularios, drag/drop y resize siguen compilando.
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
docs/handoffs/HITO_26_5D_FRONTEND_BOOKINGS_PAGE_ALIAS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.5D - Frontend Citas usando bookingsApi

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
`feat(frontend): route appointments page through bookings API`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_5D_FRONTEND_BOOKINGS_PAGE_ALIAS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
