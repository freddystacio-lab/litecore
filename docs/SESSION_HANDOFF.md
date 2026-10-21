# Session handoff — LiteCore / VetLite

## Instantánea — 2026-10-20 (cierre)

- `main` incluye las tarjetas 01–04 de `docs/tasks/`, el fix de 2FA/CAPTCHA (`e30fa6c`) que solo existía sin commit en la copia original, y `9e2ad27` (ver abajo). Sin push: `origin` no tiene estos commits.
- `9e2ad27`, integrado por fast-forward desde `fix/db-integrity-and-business-day`: correcciones de prioridad alta de la revisión de base de datos.
  - Migración `20261020120000_add_money_integrity_and_agenda_guards`:
    - Índices: `Appointment(startAt)`, `Appointment(petId, startAt)`, `Pet(tutorId)`, `ClinicalRecord(petId, createdAt)`, `Reminder(status, dueAt)`, `Reminder(petId, dueAt)`.
    - CHECK en `Sale`, `SaleItem`, `Payment`, `CashSession` y `CashMovement`, que replican las reglas que ya aplican los servicios.
    - `Appointment_time_range_check` y la exclusión `Appointment_pet_no_overlap` (requiere `btree_gist`): no puede haber citas activas superpuestas para la misma mascota; `CANCELLED` y `NO_SHOW` no bloquean.
  - `appointments.service.ts` traduce la violación de esa exclusión al mismo `409 APPOINTMENT_TIME_CONFLICT` cuando dos peticiones simultáneas pasan la revisión previa.
  - `reports.service.ts` calcula el día del panel en `BusinessSettings.timeZone` (America/Santiago) con `src/common/time/business-day.ts`; antes era el día UTC.
  - Scripts nuevos: `npm run preflight:integrity-constraints` (solo lectura, lista las filas que bloquearían la migración) y `npm run test:business-day` (sin base de datos; `test:qa` también lo ejecuta).
  - Regresión: pruebas `INT-001`–`INT-006`. Se corrigieron fixtures de ventas y caja que no cumplían las reglas (confirmadas sin usuario, cancelada sin motivo, totales sin subtotal, caja cerrada antes de abrir), sin cambiar los montos.
- `13e754b`, integrado en `main` por fast-forward desde `fix/document-numbers-business-date`: los números de venta (`S-AAAAMMDD-…`) y cotización (`Q-AAAAMMDD-…`) usan la fecha del negocio (`businessDatePart` + `resolveBusinessTimeZone` en `src/common/time/business-day.ts`) en vez de la fecha UTC. Prueba de regresión `INT-007`. La fecha que usa el cierre de atenciones (`work-sessions.service.ts`, `closedAt.toISOString()`) sigue en UTC.
- Recorrido inicial de QA manual R01–R12 ejecutado y registrado en `docs/handoffs/QA_MANUAL_RECORRIDO_INICIAL_2026_10_20.md` (12/12 ejecutados, 2 con observaciones).
- Entorno: Docker Desktop no arrancaba porque los sockets AF_UNIX `Docker\run\dockerInference` y `docker-secrets-engine\engine.sock` quedaron inaccesibles tras un cierre abrupto. Se renombraron las carpetas a `*.stale-*` en `%LOCALAPPDATA%` (no se borró nada) y Docker volvió a arrancar. No usar "Reset to factory defaults": borra los volúmenes, incluida la base demo.

## Verificaciones (2026-10-20)

- `npm run preflight:integrity-constraints` sobre la base demo `vetlite` (solo lectura) → 0 violaciones en las 18 restricciones, antes y justo antes de migrar.
- Respaldo previo de la base demo: `C:\Users\jorge\Documents\Codex\LiteCore-DB-Backups\vetlite-demo-before-integrity-20261020-214059.dump` (`pg_dump -Fc`, 34 tablas con datos; se restaura con `pg_restore`).
- `npx prisma migrate deploy` sobre la base demo → migración aplicada; `migrate status` al día. Catálogo de PostgreSQL: 17 CHECK + 1 EXCLUDE, 6/6 índices, `btree_gist` 1.7. Datos intactos (9 ventas, 8 pagos, 13 citas).
- `npm run test:qa` (base temporal `litecore_qa_*`, eliminada al terminar) → todas las comprobaciones OK:
  - las 32 migraciones se aplican;
  - lint y build de backend y frontend;
  - `test:business-day` 6/6;
  - regresión 224/224, incluidas `INT-001`–`INT-006`;
  - configuración segura 7/7.
- `prisma migrate diff --from-migrations … --to-schema-datamodel …` con base sombra temporal → migración vacía: no hay drift, y Prisma no intentará borrar la exclusión ni los CHECK.

## Siguiente paso

1. Verificación de `13e754b`: `test:qa` en la rama OK (regresión 225/225, `test:business-day` 8/8, configuración segura 7/7); `INT-007` corrió a las 23:42 de Chile (02:42 UTC del día siguiente) y generó `S-20261020-…` y `Q-20261020-…`. Sobre `main` integrado: lint, build y `test:business-day` OK. Pendiente: usar también la fecha del negocio en el cierre de atenciones.
2. Revisar las observaciones de UX del recorrido manual (ver el informe en `docs/handoffs/`) y continuar con la matriz A–D en sesiones cortas.
3. Continuar con las tarjetas 05, 06 y 08 de `docs/tasks/README.md` (05 tiene el inventario hecho y requiere autorización para el respaldo y la nota de retiro).

## Lectura recomendada

`README.md` → `AGENTS.md` → `docs/tasks/README.md` → `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md` → `docs/ARCHITECTURE.md` → este handoff. Para coordinación especializada, seguir `docs/CHAT_HANDOFF.md` y validar rama/SHA antes de aceptar un handoff.

## Al cerrar la próxima sesión

Reemplaza esta instantánea con el objetivo, cambios, comandos/pruebas y resultados, bloqueos y siguiente paso concreto. No dupliques el historial de hitos aquí.
