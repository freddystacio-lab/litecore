# Hito 26.5A - Frontend API LiteCore aliases

**RAZONAMIENTO RECOMENDADO: ALTO**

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
Test-Path frontend/src/api/vetlite-api.ts
Test-Path frontend/src/config/navigation-registry.ts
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
- `frontend/src/config/presets.ts`
- `frontend/src/config/navigation-registry.ts`
- `frontend/src/hooks/useBusinessLabels.ts`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `frontend/src/App.tsx`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques, sin romper funcionalidad existente.

Ya existe en backend:

- `/customers` como alias de `/tutors`;
- `/subjects` como alias de `/pets`;
- `/bookings` como alias de `/appointments`;
- `/subject-records` como alias de `/clinical-records`;
- rutas antiguas siguen funcionando;
- Prisma no fue modificado.

En frontend ya existe:

- `navigation-registry.ts` con ids internos `customers`, `subjects`,
  `bookings` y `subject-records`;
- UI visible VetLite con labels Tutores, Mascotas, Citas y Fichas clinicas;
- `useBusinessLabels` y preset VET.

Ahora queremos preparar el cliente API/frontend para hablar con aliases LiteCore
sin cambiar todavia la experiencia visible.

## Objetivo

Agregar una capa frontend de API/types LiteCore compatible, sin renombrar
pantallas ni rutas visibles.

En simple:

- Mantener pantallas actuales: Tutores, Mascotas, Citas y Fichas clinicas.
- Mantener rutas frontend actuales: `/tutors`, `/pets`, `/appointments`,
  `/clinical-records`.
- Agregar funciones API neutrales que usen endpoints nuevos:
  - `customersApi` o equivalente -> `/customers`;
  - `subjectsApi` o equivalente -> `/subjects`;
  - `bookingsApi` o equivalente -> `/bookings`;
  - `subjectRecordsApi` o equivalente -> `/subject-records`.
- Mantener compatibilidad con funciones antiguas si existen.
- No tocar Prisma ni backend.

## Decision tecnica esperada

La migracion debe ser gradual:

- No renombrar paginas todavia.
- No cambiar labels visibles.
- No cambiar rutas frontend todavia.
- Preferir adaptar `frontend/src/api/vetlite-api.ts` para exponer aliases
  LiteCore reutilizando tipos existentes o tipos alias.
- Si una pantalla se actualiza para usar el alias API nuevo, su comportamiento
  visible debe quedar igual.
- Si cambiar todas las pantallas en un solo bloque aumenta riesgo, actualizar
  solo el cliente API y documentar que las pantallas aun usan wrappers legacy.

## Implementacion esperada

Preferencia de menor riesgo:

1. En `vetlite-api.ts`, agregar tipos alias:
   - `Customer` como alias compatible de `Tutor`;
   - `Subject` como alias compatible de `Pet`;
   - `Booking` como alias compatible de `Appointment`;
   - `SubjectRecord` como alias compatible de `ClinicalRecord`.

2. Agregar funciones o namespaces API neutrales:
   - listar/crear/editar/borrar customers;
   - listar/crear/editar/borrar subjects;
   - listar/crear/editar/borrar bookings;
   - listar/crear/editar/borrar subject records.

3. Mantener funciones legacy existentes para no romper imports.

4. Opcional, si es seguro:
   - actualizar paginas actuales para llamar a aliases LiteCore internamente,
     conservando nombres visibles y rutas actuales.

5. Si actualizas paginas, probar que:
   - Tutores sigue mostrando Tutores;
   - Mascotas sigue mostrando Mascotas;
   - Citas sigue mostrando Citas;
   - Fichas clinicas sigue mostrando Fichas clinicas;
   - formularios siguen enviando `tutorId`/`petId` o aliases compatibles segun
     corresponda.

## Alcance permitido

Puedes modificar:

- `frontend/src/api/vetlite-api.ts`
- paginas actuales si el cambio es de bajo riesgo:
  - `TutorsPage.tsx`
  - `PetsPage.tsx`
  - `AppointmentsPage.tsx`
  - `ClinicalRecordsPage.tsx`
- utilidades frontend si hace falta.
- documentacion indicada abajo.

Evitar modificar:

- backend;
- Prisma;
- migraciones;
- rutas visibles del frontend;
- layout general;
- estilos visuales salvo ajuste minimo inevitable;
- labels visibles.

## Reglas importantes

- No modificar `backend/prisma/schema.prisma`.
- No crear migraciones.
- No cambiar endpoints backend.
- No cambiar rutas frontend visibles.
- No tocar `.env`.
- No hacer commit.
- No romper imports existentes.
- No cambiar textos visibles de VetLite a LiteCore todavia.
- Si hay duda entre renombrar mucho o mantener compatibilidad, mantener compatibilidad.

## Verificaciones requeridas

Ejecutar si el entorno lo permite:

```powershell
npm.cmd run lint
npm.cmd run build
git diff --check
git status --short
```

En backend, ejecutar solo si modificaste algo backend, cosa que en principio no
deberia ocurrir:

```powershell
npm.cmd run lint
npm.cmd run build
```

Si Docker/PostgreSQL no esta disponible:

- no inventar resultados;
- no es bloqueante si el hito solo toca frontend/API client;
- dejar documentado que no hubo QA runtime con backend vivo.

## Criterios de exito

- Frontend lint/build pasan.
- `vetlite-api.ts` expone aliases LiteCore sin romper llamadas existentes.
- UI visible sigue usando labels VetLite.
- No hay cambios Prisma.
- No hay migraciones nuevas.
- No hay cambios backend salvo que sean justificados y documentados.
- Si se tocaron paginas, siguen compilando y mantienen comportamiento esperado.

## Documentacion a actualizar

Actualizar:

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/CHAT_HANDOFF.md`

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_5A_FRONTEND_LITECORE_API_ALIASES_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.5A - Frontend API LiteCore aliases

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
`feat(frontend): add LiteCore API aliases`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_5A_FRONTEND_LITECORE_API_ALIASES_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
