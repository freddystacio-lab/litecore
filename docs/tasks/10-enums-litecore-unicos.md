# 10 · Enums LiteCore únicos: retirar valores legacy

- Estado: integrada en `main` por fast-forward (`8730a4a` + `fb2657a`, sin push)
- Fase: base (secuencial)
- Ejecutor: codex-xhigh (esquema y migración sobre datos)
- Depende de: 03
- Rama: fix/litecore-enums-canonical
- SHA base: `d26e6bb`
- Asignada a: Claude Code (sesión 2026-10-21)

## Objetivo
Cada entidad tiene un solo valor de enum (`CUSTOMER`, `SUBJECT`, `BOOKING`, `SUBJECT_RECORD`), base del producto multi-rubro (D1). La interfaz deja de ofrecer opciones "(legacy)".

## Alcance
- `backend/prisma/schema.prisma` y una migración nueva que retira `TUTOR`, `PET`, `APPOINTMENT` y `CLINICAL_RECORD` de `CustomFieldEntityType`, `AttachmentEntityType`, `DocumentEntityType` y `ActivityLogEntityType`. PostgreSQL no borra valores de un enum: recrear el tipo y convertir las columnas en la misma migración.
- Backfill previo con los scripts existentes: `npm run preflight:litecore-enum-backfill`, luego `backfill:litecore-enum -- --dry-run` y `-- --apply`. Ejecutarlo dentro de la migración o documentarlo como paso obligatorio previo.
- Servicios que hoy consultan ambos valores: `attachments.service.ts`, `activity-logs.service.ts`, `documents.service.ts`, `privacy-requests.service.ts` y cualquier otro que liste pares legacy/LiteCore (`grep -rn "TUTOR, .*CUSTOMER"`).
- `frontend/src/pages/custom-fields-ui.tsx`: quitar las opciones "(legacy)".
- `backend/scripts/regression-suite.ts`: adaptar los fixtures que usen valores legacy.

## Fuera de alcance (no tocar)
- Renombrar modelos o tablas (`Tutor` → `Customer`, etc.): lo define la spec de la tarjeta 18 y se migra en la F2.
- Etiquetas visibles y presets.

## Criterios de aceptación
- [x] Preflight sobre la base demo (solo lectura) sin colisiones, o con colisiones resueltas y documentadas.
- [x] Respaldo `pg_dump` de la base demo antes de aplicar (ver `LiteCore-DB-Backups`).
- [x] 0 valores legacy en la base después del backfill; `prisma migrate diff` sin drift.
- [x] El selector de entidad de campos personalizados no muestra "(legacy)".
- [x] `npm run test:qa` en verde.

## Pruebas requeridas
- Regresión: crear y leer campos, adjuntos, documentos y actividad con los valores LiteCore; un valor legacy enviado a la API es rechazado (400).

## Recursos exclusivos
- `backend/prisma/schema.prisma`, `backend/prisma/migrations/`, `backend/scripts/regression-suite.ts`, base demo durante la migración.

## Contexto
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`, `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`, `docs/SAAS_ROADMAP.md` (F1, D1).

## Entrega (la completa el trabajador)
- SHA final: `8730a4a` (código y migración) en `fix/litecore-enums-canonical`.
- Archivos tocados:
  - `backend/prisma/schema.prisma` y la migración `20261021120000_drop_legacy_entity_type_values` (recrea los cuatro enums; la conversión de columnas mapea filas legacy a LiteCore, así que incluye el backfill y falla completa si un par choca con un índice único).
  - Servicios y DTOs de `activity-logs`, `attachments`, `custom-fields`, `documents`, `privacy-requests`, `tutors`, `pets`, `appointments`, `clinical-records`, `quotes` y `work-sessions`: escriben y consultan solo valores LiteCore; se retiraron las consultas duales (`compatibleEntityTypes`).
  - `backend/scripts/litecore-enum-legacy-sql.ts` (nuevo) y los scripts de preflight y backfill: comparan como texto y funcionan antes y después de la migración.
  - `backend/scripts/regression-suite.ts`: fixtures con `SUBJECT`/`SUBJECT_RECORD`/`CUSTOMER`/`BOOKING`; nueva prueba `ENUM-001` (8 peticiones con valores legacy → `400 VALIDATION_ERROR`).
  - Frontend: tipos de `vetlite-api.ts`, `custom-fields-ui.tsx` (sin "(legacy)" ni lectura/guardado dual), páginas de Tutores, Mascotas, Citas y Fichas; `QuotesPage` invalida la actividad `CUSTOMER`/`SUBJECT` (antes `TUTOR`/`PET`, que ya no se escribían).
  - `docs/LITECORE_ENUM_MIGRATION_AUDIT.md` (hito 26.6H cerrado).
- Comandos ejecutados y resultado (2026-10-21):
  - `npm run preflight:litecore-enum-backfill` sobre la base demo, antes de cambiar código: 0 legacy en campos, valores, adjuntos y documentos; 48 filas legacy en `ActivityLog.entityType`; sin colisiones ni conflictos de foto primaria.
  - `npm run lint` en backend y frontend: OK.
  - `npm run test:qa` (base temporal, eliminada): 32 migraciones aplicadas, lint y build de backend y frontend OK, regresión 226/226 (incluida `ENUM-001`), configuración segura 7/7.
  - `npm run test:business-day`: 8/8.
  - Respaldo: `C:\Users\jorge\Documents\Codex\LiteCore-DB-Backups\vetlite-demo-before-enum-canonical-20261021-132559.dump` (`pg_dump -Fc`, 34 tablas con datos).
  - `npx prisma migrate deploy` sobre la base demo: migración aplicada; `migrate status` al día. Postflight: 0 legacy en las seis columnas; los enums en PostgreSQL ya no tienen los valores legacy; `ActivityLog` conserva 475 filas (mismo total que antes); 10 ventas y 14 citas sin cambios.
  - `prisma migrate diff --from-url <demo> --to-schema-datamodel prisma/schema.prisma --exit-code`: sin drift.
  - No se ejecutó `backfill:litecore-enum -- --apply`: lo hace la propia migración.
- Riesgos, dudas y decisiones pendientes:
  - Clientes externos que todavía envíen `TUTOR`/`PET`/`APPOINTMENT`/`CLINICAL_RECORD` reciben 400. El frontend del repositorio ya no los envía.
  - Sin cambios, a propósito: acciones históricas (`pet.created`…), `SystemEvent`, snapshots de documentos, códigos de error (`PET_NOT_FOUND`…), rutas `/tutors`, `/pets`… y modelos Prisma (tarjeta 18 / F2).
  - Rollback: restaurar el respaldo con `pg_restore` y volver a `main`; la migración no tiene reversa automática.
  - Fuera de alcance, visto en el preflight: 7 adjuntos PDF de junio–julio cuyo archivo no está en `backend/uploads` (ya existía antes de esta tarjeta).
  - No se hizo QA manual en navegador; queda cubierto por regresión HTTP y build.
