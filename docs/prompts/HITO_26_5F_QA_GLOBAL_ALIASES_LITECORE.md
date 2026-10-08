# Hito 26.5F - QA global de aliases LiteCore

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo y ejecuta el QA global descrito aqui. No implementes
features nuevas salvo correcciones pequenas y justificadas si encuentras un bug
real. El objetivo es validar que la migracion conservadora hacia LiteCore no
rompio VetLite visible.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Antes de hacer cualquier cosa, confirma:

```powershell
Get-Location
Test-Path docs/LITECORE_MIGRATION_PLAN.md
Test-Path backend/src/customers
Test-Path backend/src/subjects
Test-Path backend/src/bookings
Test-Path backend/src/subject-records
Test-Path frontend/src/api/vetlite-api.ts
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge` salvo que la ruta
obligatoria no exista.

## Lectura minima requerida

Lee solo lo necesario:

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `backend/src/customers/customers.controller.ts`
- `backend/src/subjects/subjects.controller.ts`
- `backend/src/bookings/bookings.controller.ts`
- `backend/src/subject-records/subject-records.controller.ts`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques y sin romper la experiencia
actual.

Ya existen aliases backend:

- `/customers` sobre `/tutors`;
- `/subjects` sobre `/pets`;
- `/bookings` sobre `/appointments`;
- `/subject-records` sobre `/clinical-records`.

Ya existen aliases frontend:

- `customersApi`;
- `subjectsApi`;
- `bookingsApi`;
- `subjectRecordsApi`.

Ya fueron migradas internamente estas pantallas:

- `TutorsPage.tsx` -> `customersApi`;
- `PetsPage.tsx` -> `subjectsApi`;
- `AppointmentsPage.tsx` -> `bookingsApi`;
- `ClinicalRecordsPage.tsx` -> `subjectRecordsApi`.

Las rutas y labels visibles siguen siendo VetLite:

- `/tutors`, "Tutores";
- `/pets`, "Mascotas";
- `/appointments`, "Citas";
- `/clinical-records`, "Fichas clinicas".

## Objetivo

Ejecutar un QA global de compatibilidad para confirmar que:

- las rutas nuevas LiteCore funcionan;
- las rutas antiguas VetLite siguen funcionando cuando corresponda;
- el frontend visible sigue usando labels VetLite;
- las pantallas migradas operan correctamente con los aliases;
- no se modificaron Prisma ni migraciones;
- no se expone informacion sensible nueva.

## Alcance permitido

Puedes modificar codigo solo si detectas un bug real y pequeno en:

- `frontend/src/api/vetlite-api.ts`;
- las cuatro paginas migradas;
- controllers alias backend;
- documentacion del hito.

Evitar modificar:

- `backend/prisma/schema.prisma`;
- migraciones;
- modelos de dominio;
- nombres visibles;
- rutas visibles frontend;
- `.env`;
- dependencias.

No hacer commit.

## QA requerido

### 1. Verificacion estatica

Ejecutar:

```powershell
npm.cmd run lint
npm.cmd run build
```

En `backend/`.

Ejecutar:

```powershell
npm.cmd run lint
npm.cmd run build
```

En `frontend/`.

Ejecutar:

```powershell
npx.cmd prisma validate
npx.cmd prisma migrate status
```

En `backend/`, si PostgreSQL esta disponible.

Si Docker/PostgreSQL no esta disponible, documenta el bloqueo sin forzar cambios.

### 2. Regresion automatizada

Si PostgreSQL esta disponible, ejecutar:

```powershell
npm.cmd run test:regression
npm.cmd run test:qa
```

En `backend/`.

### 3. QA HTTP de aliases

Con backend levantado y `AUTH_ENABLED=1`, validar:

- login admin;
- `GET /customers`;
- `GET /tutors`;
- `POST /customers`;
- lectura del mismo registro por `/tutors/:id` si aplica;
- `GET /subjects`;
- `GET /pets`;
- `POST /subjects` usando `customerId`;
- lectura del mismo registro por `/pets/:id` si aplica;
- `GET /bookings`;
- `GET /appointments`;
- `POST /bookings` usando `subjectId`;
- conflicto horario mantiene error esperado;
- `GET /subject-records`;
- `GET /clinical-records`;
- `POST /subject-records` usando `subjectId`;
- validacion de `subjectId`/`petId` inconsistente devuelve error claro.

No dejes datos temporales sin limpiar salvo que limpiar sea riesgoso por triggers
o relaciones terminales. Si quedan datos, documentalos.

### 4. QA frontend

Si es viable levantar frontend:

- login admin;
- navegar a Tutores;
- crear/buscar/editar/eliminar o desactivar segun flujo existente;
- navegar a Mascotas;
- crear/buscar/editar y verificar relacion con tutor;
- navegar a Citas;
- crear/editar desde formulario y calendario si corresponde;
- navegar a Fichas clinicas;
- crear/editar ficha y verificar que labels visibles sigan VetLite;
- abrir responsive 390x760 y confirmar sin overflow horizontal global;
- revisar consola sin errores.

Si no es viable hacer QA navegador por falta de Docker/API, documentarlo.

### 5. Privacidad y seguridad

Confirmar:

- notas, diagnostico y tratamiento no aparecen en `SystemEvent` ni metadata nueva;
- no se exponen `passwordHash`, JWT, `storageKey` ni secretos;
- endpoints alias mantienen `401` sin token;
- acciones sensibles mantienen `403` segun rol cuando aplique.

### 6. Cierre Git

Ejecutar:

```powershell
git diff --check
git status --short
```

## Criterios de exito

- Backend lint/build OK.
- Frontend lint/build OK.
- Si DB disponible: Prisma/migraciones/regresion/QA pasan.
- Aliases nuevos y rutas antiguas funcionan en paralelo.
- Frontend visible no cambia labels ni rutas.
- No hay cambios Prisma ni migraciones.
- No hay secretos ni datos sensibles nuevos en logs/auditoria.
- Handoff queda creado.

## Documentacion a actualizar

Actualizar solo si realmente ejecutaste QA o corregiste algo:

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
docs/handoffs/HITO_26_5F_QA_GLOBAL_ALIASES_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.5F - QA global de aliases LiteCore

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
`chore: validate LiteCore alias migration`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_5F_QA_GLOBAL_ALIASES_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
