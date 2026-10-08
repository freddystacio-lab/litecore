# Hito 26.4D - API alias Booking para Citas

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
Test-Path backend/src/appointments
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
- `backend/src/appointments/appointments.module.ts`
- `backend/src/appointments/appointments.controller.ts`
- `backend/src/appointments/appointments.service.ts`
- `backend/src/appointments/dto/*`
- `backend/src/subjects/*`
- `backend/src/app.module.ts`
- `backend/scripts/regression-suite.ts`

## Contexto

Estamos migrando VetLite hacia LiteCore por bloques, sin romper funcionalidad existente.

Ya existe:

- preset VET;
- labels LiteCore resueltos;
- navegacion con ids internos futuros;
- alias backend `/customers` sobre `TutorsService`;
- alias backend `/subjects` sobre `PetsService`;
- `/tutors`, `/customers`, `/pets` y `/subjects` siguen funcionando;
- Prisma no fue modificado en esos alias.

Ahora queremos preparar `Appointment -> Booking`.

## Objetivo

Agregar `/bookings` como alias backend de `/appointments`, sin renombrar tablas
fisicas ni romper `/appointments`.

En simple:

- `Appointment` sigue siendo modelo Prisma y tabla fisica.
- `/appointments` sigue funcionando igual.
- `/bookings` funciona como alias LiteCore.
- El usuario visible VetLite sigue viendo "Citas".
- No cambiar frontend todavia.
- No crear migraciones Prisma.

## Decision tecnica esperada

Para avanzar hacia LiteCore sin romper VetLite:

- En `/bookings`, aceptar `subjectId` como alias de `petId` cuando se cree o edite un booking.
- Mantener compatibilidad con `petId` si ya viene en DTO heredado.
- Internamente seguir llamando a `AppointmentsService` y guardar `petId`.
- Documentar que `subjectId -> petId` es una capa temporal de migracion.

Si esto resulta demasiado riesgoso, implementar solo alias heredado y documentar
por que se posterga `subjectId`.

## Implementacion esperada

Preferir una capa delgada, parecida a Hito 26.4B y 26.4C:

- Crear `backend/src/bookings/`.
- Crear `BookingsModule`.
- Crear `BookingsController`.
- Crear DTOs alias en `backend/src/bookings/dto/`.
- Importar `AppointmentsModule` y reutilizar `AppointmentsService`.
- Exportar `AppointmentsService` desde `AppointmentsModule` si todavia no esta exportado.
- Registrar `BookingsModule` en `AppModule`.
- Agregar casos de regresion minimos para `/bookings` si la suite esta disponible.

No reimplementar logica de citas dentro de `bookings`.

## Alcance tecnico

Crear modulo backend `bookings` o equivalente.

Endpoints:

- `GET /bookings`
- `GET /bookings/:id`
- `POST /bookings`
- `PATCH /bookings/:id`
- `DELETE /bookings/:id`

Reutilizar:

- `AppointmentsService`
- validaciones existentes
- reglas de conflicto horario
- permisos JWT/RBAC
- Swagger
- auditoria
- ActivityLog
- errores existentes

Mantener:

- `/appointments`
- modelo Prisma `Appointment`
- columna `petId`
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
- Mantener codigos de error actuales cuando vengan desde `AppointmentsService`, por ejemplo `PET_NOT_FOUND`, `APPOINTMENT_NOT_FOUND`, `APPOINTMENT_TIME_CONFLICT` o `APPOINTMENT_HAS_REMINDERS`, salvo que cambiar el codigo sea inevitable y quede documentado.
- Si agregas mensajes Swagger usando "Booking", documenta que el modelo fisico sigue siendo `Appointment`.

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

- `/appointments` sigue funcionando sin cambios.
- `/bookings` permite listar, consultar, crear, editar y borrar usando la misma persistencia.
- Crear booking con `subjectId` funciona igual que crear appointment con `petId`.
- Si `subjectId` y `petId` son distintos, se rechaza.
- Conflictos horarios siguen protegidos.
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
docs/handoffs/HITO_26_4D_BOOKING_ALIAS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.4D - API alias Booking para Citas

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
`feat(api): add bookings alias for appointments`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_4D_BOOKING_ALIAS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
