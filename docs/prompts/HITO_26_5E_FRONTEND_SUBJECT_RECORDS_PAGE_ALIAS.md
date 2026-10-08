# Hito 26.5E - Frontend Fichas clinicas usando subjectRecordsApi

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
Test-Path frontend/src/pages/ClinicalRecordsPage.tsx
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
- `docs/SECURITY_CHECKLIST.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/hooks/useBusinessLabels.ts`
- `frontend/src/config/navigation-registry.ts`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques, sin romper funcionalidad existente.

Ya existe:

- backend `/subject-records` como alias de `/clinical-records`;
- frontend `subjectRecordsApi` y tipo `SubjectRecord` como alias compatible de `ClinicalRecord`;
- `TutorsPage.tsx` ya usa `customersApi`;
- `PetsPage.tsx` ya usa `subjectsApi`;
- `AppointmentsPage.tsx` ya usa `bookingsApi`;
- UI visible VetLite con label "Fichas clinicas";
- ruta frontend actual `/clinical-records`;
- navegacion interna con id `subject-records` pero path `/clinical-records`.

Ahora queremos que la pantalla actual de Fichas clinicas consuma internamente
el alias LiteCore, sin cambiar su experiencia visible.

## Objetivo

Actualizar `ClinicalRecordsPage.tsx` para usar `subjectRecordsApi` o funciones
equivalentes de `vetlite-api.ts` en vez de llamar directamente a funciones
legacy de fichas clinicas.

En simple:

- La pantalla visible sigue siendo "Fichas clinicas".
- La ruta sigue siendo `/clinical-records`.
- Los formularios siguen luciendo igual.
- Las validaciones y mensajes siguen funcionando.
- Las relaciones visibles con Mascotas se mantienen.
- Internamente las llamadas HTTP de fichas clinicas deben ir a `/subject-records`.
- No cambiar backend ni Prisma.

## Alcance permitido

Puedes modificar:

- `frontend/src/pages/ClinicalRecordsPage.tsx`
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
- No cambiar ruta `/clinical-records`.
- No renombrar el archivo `ClinicalRecordsPage.tsx` todavia.
- No cambiar textos visibles de "Fichas clinicas" a "Subject records".
- No tocar `.env`.
- No hacer commit.
- Mantener compatibilidad con tipos existentes si otras paginas aun importan `ClinicalRecord`.
- Si el formulario hoy envia `petId`, puedes mantenerlo como legacy compatible o mapearlo cuidadosamente a `subjectId`; prioriza bajo riesgo.
- No agregar nuevos lugares donde se muestren notas, diagnostico o tratamiento completos fuera de la pantalla/formulario que ya los maneja.
- No guardar notas, diagnostico ni tratamiento en logs, SystemEvent, ActivityLog, documentacion de pruebas o metadata nueva.

## Implementacion esperada

Preferencia de bajo riesgo:

- Cambiar imports de API en `ClinicalRecordsPage.tsx` para usar:
  - `subjectRecordsApi.list`
  - `subjectRecordsApi.create`
  - `subjectRecordsApi.update`
  - `subjectRecordsApi.delete`
  - tipo `SubjectRecord` si corresponde.
- Mantener query keys actuales si cambiarlas puede afectar cache o pruebas.
- Si cambias query keys a un nombre LiteCore, documentarlo y revisar que no rompa invalidaciones.
- Mantener payloads de formulario funcionando. `SubjectRecordLegacyInput` permite seguir usando `petId`; `SubjectRecordInput` permite `subjectId`.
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
- `ClinicalRecordsPage.tsx` compila usando `subjectRecordsApi` o alias equivalente.
- UI visible sigue mostrando labels VetLite.
- Ruta `/clinical-records` no cambia.
- Formularios siguen usando mascota/subject de forma compatible.
- No hay cambios backend.
- No hay cambios Prisma.
- No hay migraciones nuevas.
- No se agregan exposiciones nuevas de contenido clinico sensible.

## Documentacion a actualizar

Actualizar:

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_5E_FRONTEND_SUBJECT_RECORDS_PAGE_ALIAS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.5E - Frontend Fichas clinicas usando subjectRecordsApi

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
`feat(frontend): route clinical records page through subject-records API`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_5E_FRONTEND_SUBJECT_RECORDS_PAGE_ALIAS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
