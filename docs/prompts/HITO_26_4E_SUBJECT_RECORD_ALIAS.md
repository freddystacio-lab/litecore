# Hito 26.4E - API alias SubjectRecord para Fichas clinicas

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
Test-Path backend/src/clinical-records
Test-Path backend/src/subjects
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
- `backend/src/clinical-records/clinical-records.module.ts`
- `backend/src/clinical-records/clinical-records.controller.ts`
- `backend/src/clinical-records/clinical-records.service.ts`
- `backend/src/clinical-records/dto/*`
- `backend/src/subjects/*`
- `backend/src/app.module.ts`
- `backend/scripts/regression-suite.ts`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques, sin romper funcionalidad existente.

Ya existe:

- preset VET;
- labels LiteCore resueltos;
- alias backend `/customers` sobre `TutorsService`;
- alias backend `/subjects` sobre `PetsService`;
- alias backend `/bookings` sobre `AppointmentsService`;
- rutas antiguas siguen funcionando;
- Prisma no fue modificado en esos alias.

Ahora queremos preparar `ClinicalRecord -> SubjectRecord`.

## Objetivo

Agregar `/subject-records` como alias backend de `/clinical-records`, sin
renombrar tablas fisicas ni romper `/clinical-records`.

En simple:

- `ClinicalRecord` sigue siendo modelo Prisma y tabla fisica.
- `/clinical-records` sigue funcionando igual.
- `/subject-records` funciona como alias LiteCore.
- El usuario visible VetLite sigue viendo "Fichas clinicas".
- No cambiar frontend todavia.
- No crear migraciones Prisma.

## Decision tecnica esperada

Para avanzar hacia LiteCore sin romper VetLite:

- En `/subject-records`, aceptar `subjectId` como alias de `petId` cuando se cree o edite un record.
- Mantener compatibilidad con `petId` si ya viene en DTO heredado.
- Internamente seguir llamando a `ClinicalRecordsService` y guardar `petId`.
- Documentar que `subjectId -> petId` es una capa temporal de migracion.

Si esto resulta demasiado riesgoso, implementar solo alias heredado y documentar
por que se posterga `subjectId`.

## Implementacion esperada

Preferir una capa delgada, parecida a los alias anteriores:

- Crear `backend/src/subject-records/`.
- Crear `SubjectRecordsModule`.
- Crear `SubjectRecordsController`.
- Crear DTOs alias en `backend/src/subject-records/dto/`.
- Importar `ClinicalRecordsModule` y reutilizar `ClinicalRecordsService`.
- Exportar `ClinicalRecordsService` desde `ClinicalRecordsModule` si todavia no esta exportado.
- Registrar `SubjectRecordsModule` en `AppModule`.
- Agregar casos de regresion minimos para `/subject-records` si la suite esta disponible.

No reimplementar logica de fichas clinicas dentro de `subject-records`.

## Alcance tecnico

Crear modulo backend `subject-records` o equivalente.

Endpoints esperados:

- `GET /subject-records`
- `GET /subject-records/:id`
- `POST /subject-records`
- `PATCH /subject-records/:id`
- `DELETE /subject-records/:id`

Si `/clinical-records` tiene otros endpoints relevantes, mantener el alias
equivalente solo si es de bajo riesgo y documentarlo.

Reutilizar:

- `ClinicalRecordsService`
- validaciones existentes
- protecciones de WorkSession/ficha terminal
- permisos JWT/RBAC
- Swagger
- auditoria
- ActivityLog
- errores existentes

Mantener:

- `/clinical-records`
- modelo Prisma `ClinicalRecord`
- columna `petId`
- protecciones de contenido clinico
- seeds
- frontend actual

## Reglas importantes

- No modificar `backend/prisma/schema.prisma`.
- No crear migraciones.
- No cambiar rutas frontend.
- No tocar `.env`.
- No duplicar reglas de negocio.
- No hacer commit.
- Si `subjectId` y `petId` vienen juntos y son distintos, devolver `400 VALIDATION_ERROR` o error claro equivalente.
- Mantener codigos de error actuales cuando vengan desde `ClinicalRecordsService`.
- No guardar notas, diagnostico, tratamiento ni contenido clinico completo en `SystemEvent`, `ActivityLog`, logs tecnicos o metadata nueva.
- Si agregas mensajes Swagger usando "SubjectRecord", documenta que el modelo fisico sigue siendo `ClinicalRecord`.

## Verificaciones requeridas

Ejecutar si el entorno lo permite:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
git diff --check
git status --short
```

Si Docker/PostgreSQL no esta disponible:

- no inventar resultados;
- ejecutar al menos lint/build;
- dejar documentado que faltaron pruebas runtime.

## Criterios de exito

- `/clinical-records` sigue funcionando sin cambios.
- `/subject-records` permite listar, consultar, crear, editar y borrar usando la misma persistencia.
- Crear subject record con `subjectId` funciona igual que crear clinical record con `petId`.
- Si `subjectId` y `petId` son distintos, se rechaza.
- Protecciones de contenido clinico siguen intactas.
- Protecciones de WorkSession/fichas terminales siguen intactas.
- No hay cambios Prisma.
- No hay migraciones nuevas.
- Swagger compila.
- Lint/build pasan.
- Tests runtime se ejecutan si DB/Docker estan disponibles; si no, queda documentado.

## Documentacion a actualizar

Actualizar:

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_4E_SUBJECT_RECORD_ALIAS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.4E - API alias SubjectRecord para Fichas clinicas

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
`feat(api): add subject-records alias for clinical records`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_4E_SUBJECT_RECORD_ALIAS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
