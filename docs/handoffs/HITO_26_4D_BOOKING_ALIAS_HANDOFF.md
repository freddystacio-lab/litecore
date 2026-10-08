# Hito 26.4D - API alias Booking para Citas

## Que hizo
- Agrego `/bookings` como alias backend conservador de `/appointments`, sin renombrar Prisma, tablas fisicas, seeds, frontend ni `.env`.
- Creo `BookingsModule`, `BookingsController` y DTOs alias delgados que reutilizan `AppointmentsService`.
- Exporto `AppointmentsService` desde `AppointmentsModule` y registro `BookingsModule` en `AppModule`.
- En `POST /bookings` y `PATCH /bookings/:id`, `subjectId` se acepta como alias temporal de `petId`; si `subjectId` y `petId` vienen juntos y son distintos, se rechaza con `400 VALIDATION_ERROR`.
- Mantiene respuestas, auditoria, ActivityLog, reglas de conflicto horario, proteccion por modulo `agenda`, JWT/RBAC y errores heredados de `AppointmentsService`.
- Actualizo regresion minima para Swagger, bloqueo de modulo agenda y CRUD alias de bookings.
- Actualizo documentacion del giro LiteCore y deja claro que `Appointment`/`petId` siguen siendo el modelo fisico durante esta fase.

## Archivos modificados
- `backend/src/bookings/bookings.module.ts`
- `backend/src/bookings/bookings.controller.ts`
- `backend/src/bookings/dto/booking-id-param.dto.ts`
- `backend/src/bookings/dto/booking-response.dto.ts`
- `backend/src/bookings/dto/create-booking.dto.ts`
- `backend/src/bookings/dto/list-bookings-query.dto.ts`
- `backend/src/bookings/dto/update-booking.dto.ts`
- `backend/src/appointments/appointments.module.ts`
- `backend/src/app.module.ts`
- `backend/scripts/regression-suite.ts`
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/DOMAIN_MODEL.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_4D_BOOKING_ALIAS_HANDOFF.md`

## Comandos ejecutados
- `Get-Location; Test-Path backend/src/appointments; Test-Path backend/src/subjects; Test-Path docs/LITECORE_MIGRATION_PLAN.md`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run db:check`
- `git diff --check`
- `git status --short`
- `git diff --stat`

## Resultados/pruebas
- `npm.cmd run lint`: OK.
- `npm.cmd run build`: OK.
- `npm.cmd run db:check`: fallo porque PostgreSQL no responde en `127.0.0.1:5433`.
- `npm.cmd run test:regression`: no ejecutado porque `db:check` confirmo DB no disponible.
- `npm.cmd run test:qa`: no ejecutado porque depende de DB y regression suite.
- `git diff --check`: OK, solo advertencias CRLF/LF de Git en Windows.
- No se modifico `backend/prisma/schema.prisma` ni se agregaron migraciones.

## Problemas o dudas
- Falto validar runtime con `test:regression` y `test:qa` por PostgreSQL/Docker no disponible en el entorno actual.
- `docs/prompts/HITO_26_4D_BOOKING_ALIAS.md` aparece como archivo sin seguimiento en `git status`; fue el prompt de entrada del hito y no se modifico.

## Commit sugerido
`feat(api): add bookings alias for appointments`
