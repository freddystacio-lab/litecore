# 10 · Enums LiteCore únicos: retirar valores legacy

- Estado: pendiente
- Fase: base (secuencial)
- Ejecutor: codex-xhigh (esquema y migración sobre datos)
- Depende de: 03
- Rama: fix/litecore-enums-canonical
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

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
- [ ] Preflight sobre la base demo (solo lectura) sin colisiones, o con colisiones resueltas y documentadas.
- [ ] Respaldo `pg_dump` de la base demo antes de aplicar (ver `LiteCore-DB-Backups`).
- [ ] 0 valores legacy en la base después del backfill; `prisma migrate diff` sin drift.
- [ ] El selector de entidad de campos personalizados no muestra "(legacy)".
- [ ] `npm run test:qa` en verde.

## Pruebas requeridas
- Regresión: crear y leer campos, adjuntos, documentos y actividad con los valores LiteCore; un valor legacy enviado a la API es rechazado (400).

## Recursos exclusivos
- `backend/prisma/schema.prisma`, `backend/prisma/migrations/`, `backend/scripts/regression-suite.ts`, base demo durante la migración.

## Contexto
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`, `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`, `docs/SAAS_ROADMAP.md` (F1, D1).

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
