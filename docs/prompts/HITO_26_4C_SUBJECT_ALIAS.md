# Hito 26.4C - API alias Subject para Mascotas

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
Test-Path backend/src/pets
Test-Path backend/src/customers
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
- `backend/src/pets/pets.module.ts`
- `backend/src/pets/pets.controller.ts`
- `backend/src/pets/pets.service.ts`
- `backend/src/pets/dto/*`
- `backend/src/customers/*`
- `backend/src/app.module.ts`
- `backend/scripts/regression-suite.ts`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques, sin romper funcionalidad existente.

Ya existe:

- preset VET;
- labels LiteCore resueltos;
- navegacion con ids internos futuros;
- alias backend `/customers` sobre `TutorsService`;
- `/tutors` sigue funcionando;
- Prisma no fue modificado.

Ahora queremos preparar `Pet -> Subject`.

## Objetivo

Agregar `/subjects` como alias backend de `/pets`, sin renombrar tablas fisicas ni romper `/pets`.

En simple:

- `Pet` sigue siendo modelo Prisma y tabla fisica.
- `/pets` sigue funcionando igual.
- `/subjects` funciona como alias LiteCore.
- El usuario visible VetLite sigue viendo "Mascotas".
- No cambiar frontend todavia.
- No crear migraciones Prisma.

## Decision tecnica esperada

Para avanzar hacia LiteCore sin romper VetLite:

- En `/subjects`, aceptar `customerId` como alias de `tutorId` cuando se cree o edite un subject.
- Mantener compatibilidad con `tutorId` si ya viene en DTO heredado.
- Internamente seguir llamando a `PetsService` y guardar `tutorId`.
- Documentar que `customerId -> tutorId` es una capa temporal de migracion.

Si esto resulta demasiado riesgoso, implementar solo alias heredado y documentar por que se posterga `customerId`.

## Implementacion esperada

Preferir una capa delgada, parecida al hito 26.4B:

- Crear `backend/src/subjects/`.
- Crear `SubjectsModule`.
- Crear `SubjectsController`.
- Crear DTOs alias en `backend/src/subjects/dto/`.
- Importar `PetsModule` y reutilizar `PetsService`.
- Exportar `PetsService` desde `PetsModule` si todavia no esta exportado.
- Registrar `SubjectsModule` en `AppModule`.
- Agregar casos de regresion minimos para `/subjects` si la suite esta disponible.

No reimplementar logica de mascotas dentro de `subjects`.

## Alcance tecnico

Crear modulo backend `subjects` o equivalente.

Endpoints:

- `GET /subjects`
- `GET /subjects/:id`
- `POST /subjects`
- `PATCH /subjects/:id`
- `DELETE /subjects/:id`

Reutilizar:

- `PetsService`
- validaciones existentes
- permisos JWT/RBAC
- Swagger
- auditoria
- ActivityLog
- errores existentes

Mantener:

- `/pets`
- modelo Prisma `Pet`
- columna `tutorId`
- seeds
- frontend actual

## Reglas importantes

- No modificar `backend/prisma/schema.prisma`.
- No crear migraciones.
- No cambiar rutas frontend.
- No tocar `.env`.
- No duplicar reglas de negocio.
- No hacer commit.
- Si `customerId` y `tutorId` vienen juntos y son distintos, devolver `400 VALIDATION_ERROR` o error claro equivalente.
- Mantener codigos de error actuales cuando vengan desde `PetsService`, por ejemplo `TUTOR_NOT_FOUND`, `PET_NOT_FOUND` o `PET_HAS_RELATIONS`, salvo que cambiar el codigo sea inevitable y quede documentado.
- Si agregas mensajes Swagger usando "Subject", documenta que el modelo fisico sigue siendo `Pet`.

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

- `/pets` sigue funcionando sin cambios.
- `/subjects` permite listar, consultar, crear, editar y borrar usando la misma persistencia.
- Crear subject con `customerId` funciona igual que crear pet con `tutorId`.
- Si `customerId` y `tutorId` son distintos, se rechaza.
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
- `docs/CHAT_HANDOFF.md`

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_4C_SUBJECT_ALIAS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.4C - API alias Subject para Mascotas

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
`feat(api): add subjects alias for pets`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_4C_SUBJECT_ALIAS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
