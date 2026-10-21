# Session handoff — LiteCore / VetLite

## Instantánea — 2026-10-20 (cierre)

- `main` = `8efc337`, con las tarjetas 01–04 de `docs/tasks/` integradas. Incluye el fix de 2FA/CAPTCHA (`e30fa6c`) que solo existía sin commit en la copia original. Sin push: `origin` no tiene estos commits.
- Rama `fix/db-integrity-and-business-day` (sin integrar en `main`): correcciones de prioridad alta de la revisión de base de datos.
  - Migración `20261020120000_add_money_integrity_and_agenda_guards`:
    - Índices: `Appointment(startAt)`, `Appointment(petId, startAt)`, `Pet(tutorId)`, `ClinicalRecord(petId, createdAt)`, `Reminder(status, dueAt)`, `Reminder(petId, dueAt)`.
    - CHECK en `Sale`, `SaleItem`, `Payment`, `CashSession` y `CashMovement`, que replican las reglas que ya aplican los servicios.
    - `Appointment_time_range_check` y la exclusión `Appointment_pet_no_overlap` (requiere `btree_gist`): no puede haber citas activas superpuestas para la misma mascota; `CANCELLED` y `NO_SHOW` no bloquean.
  - `appointments.service.ts` traduce la violación de esa exclusión al mismo `409 APPOINTMENT_TIME_CONFLICT` cuando dos peticiones simultáneas pasan la revisión previa.
  - `reports.service.ts` calcula el día del panel en `BusinessSettings.timeZone` (America/Santiago) con `src/common/time/business-day.ts`; antes era el día UTC.
  - Scripts nuevos: `npm run preflight:integrity-constraints` (solo lectura, lista las filas que bloquearían la migración) y `npm run test:business-day` (sin base de datos; `test:qa` también lo ejecuta).
  - Regresión: pruebas `INT-001`–`INT-006`. Se corrigieron fixtures de ventas y caja que no cumplían las reglas (confirmadas sin usuario, cancelada sin motivo, totales sin subtotal, caja cerrada antes de abrir), sin cambiar los montos.
- Las fechas de los números de venta y cotización (`datePart`) y de cierre de atenciones siguen en UTC: queda pendiente usar la zona del negocio también ahí.
- Entorno: Docker Desktop no arrancaba porque los sockets AF_UNIX `Docker\run\dockerInference` y `docker-secrets-engine\engine.sock` quedaron inaccesibles tras un cierre abrupto. Se renombraron las carpetas a `*.stale-*` en `%LOCALAPPDATA%` (no se borró nada) y Docker volvió a arrancar. No usar "Reset to factory defaults": borra los volúmenes, incluida la base demo.

## Verificaciones (2026-10-20, rama `fix/db-integrity-and-business-day`)

- `npm run preflight:integrity-constraints` sobre la base demo `vetlite` (solo lectura) → 0 violaciones en las 18 restricciones. La migración **no** se aplicó a la base demo.
- `npm run test:qa` (base temporal `litecore_qa_*`, eliminada al terminar) → todas las comprobaciones OK:
  - las 32 migraciones se aplican;
  - lint y build de backend y frontend;
  - `test:business-day` 6/6;
  - regresión 224/224, incluidas `INT-001`–`INT-006`;
  - configuración segura 7/7.
- `prisma migrate diff --from-migrations … --to-schema-datamodel …` con base sombra temporal → migración vacía: no hay drift, y Prisma no intentará borrar la exclusión ni los CHECK.

## Siguiente paso

1. Revisar e integrar `fix/db-integrity-and-business-day` en `main` (requiere autorización).
2. Aplicar la migración a la base demo con `npx prisma migrate deploy` en `backend/` (requiere autorización; el preflight ya dio 0 violaciones).
3. Recorrido manual de `docs/QA_MANUAL_ESTABILIZACION.md` y continuar con las tarjetas 05, 06 y 08 de `docs/tasks/README.md`.

## Lectura recomendada

`README.md` → `AGENTS.md` → `docs/tasks/README.md` → `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md` → `docs/ARCHITECTURE.md` → este handoff. Para coordinación especializada, seguir `docs/CHAT_HANDOFF.md` y validar rama/SHA antes de aceptar un handoff.

## Al cerrar la próxima sesión

Reemplaza esta instantánea con el objetivo, cambios, comandos/pruebas y resultados, bloqueos y siguiente paso concreto. No dupliques el historial de hitos aquí.
