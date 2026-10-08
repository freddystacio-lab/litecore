# LiteCore Enum Backfill Preflight

## Resumen

Este preflight prepara el futuro backfill de enums transversales LiteCore sin
modificar datos. El mapeo objetivo sigue siendo:

| Legacy | LiteCore |
| --- | --- |
| `TUTOR` | `CUSTOMER` |
| `PET` | `SUBJECT` |
| `APPOINTMENT` | `BOOKING` |
| `CLINICAL_RECORD` | `SUBJECT_RECORD` |

Tablas revisadas:

- `CustomFieldDefinition`
- `CustomFieldValue`
- `Attachment`
- `GeneratedDocument`
- `ActivityLog`

`SystemEvent` queda fuera del backfill obligatorio porque `entityType` es string
tecnico/historico y `action` no debe reescribirse.

## Script de diagnostico

Comando:

```powershell
cd backend
npm.cmd run preflight:litecore-enum-backfill
```

El script `backend/scripts/litecore-enum-backfill-preflight.ts` es de solo
lectura. Usa conteos Prisma, consultas SQL `select` y revision local de
archivos en `backend/uploads`; no ejecuta `update`, `delete`, `create`,
`upsert` ni SQL mutante.

El output reporta:

- conteos legacy por tabla;
- conteos por `entityType` y `relatedEntityType`;
- colisiones `CustomFieldDefinition` por `entityType + key`;
- duplicados potenciales de `CustomFieldValue`;
- adjuntos legacy por categoria;
- conflictos de mas de una foto primaria entre `PET/SUBJECT`;
- archivos de `Attachment.storageKey` faltantes en `uploads`;
- documentos con `entityType` o `relatedEntityType` legacy;
- actividad legacy por `entityType` y por `action`.

## Resultado local 2026-07-01

Resumen del comando `npm.cmd run preflight:litecore-enum-backfill` contra la
base local `vetlite`:

| Tabla/columna | Legacy detectado |
| --- | ---: |
| `CustomFieldDefinition` | 1 |
| `CustomFieldValue` | 1 |
| `Attachment` | 0 |
| `GeneratedDocument.entityType` | 0 |
| `GeneratedDocument.relatedEntityType` | 0 |
| `ActivityLog` | 152 |

Riesgos concretos detectados:

- `CustomFieldDefinition`: 1 definicion `PET` con key `hito13_035711` y 1
  valor asociado. No hay colision `PET -> SUBJECT` por la misma `key`.
- `CustomFieldValue`: 1 valor `PET`. No hay valores sin definicion ni
  duplicados que choquen al cambiar a `SUBJECT`.
- `Attachment`: no hay adjuntos legacy en `TUTOR/PET/APPOINTMENT/CLINICAL_RECORD`;
  no hay conflictos de foto primaria `PET/SUBJECT` y no hay archivos faltantes
  en `backend/uploads` para los adjuntos actuales.
- `GeneratedDocument`: no hay documentos legacy en columnas consultables. Hay
  documentos actuales en `QUOTE` y `SUBJECT`, con relaciones `WORK_SESSION` y
  `SUBJECT_RECORD`.
- `ActivityLog`: hay 152 filas legacy (`TUTOR`, `PET`, `APPOINTMENT` y
  `CLINICAL_RECORD`). Las acciones historicas incluyen `tutor.*`, `pet.*`,
  `appointment.*`, `clinical_record.*`, `quote.*`, `attachment.*` y
  `custom_field_values.updated`.

Conclusion local: un backfill futuro de `CustomFieldDefinition` y
`CustomFieldValue` parece desbloqueado para los datos actuales, pero debe
mantenerse transaccional. `Attachment` y `GeneratedDocument` no requieren
backfill local obligatorio hoy. `ActivityLog.entityType` puede migrarse si se
quiere limpiar consulta LiteCore, pero `ActivityLog.action` debe permanecer
historica.

## Resultado post backfill 2026-07-01

Comando ejecutado:

```powershell
cd backend
npm.cmd run backfill:litecore-enum -- --apply
npm.cmd run preflight:litecore-enum-backfill
```

El backfill real corrio dentro de una transaccion y actualizo:

| Tabla/columna | Filas actualizadas |
| --- | ---: |
| `CustomFieldDefinition.entityType` | 1 |
| `CustomFieldValue.entityType` | 1 |
| `Attachment.entityType` | 0 |
| `GeneratedDocument.entityType` | 0 |
| `GeneratedDocument.relatedEntityType` | 0 |
| `ActivityLog.entityType` | 152 |

El postflight quedo en cero legacy para todas las columnas migradas:

| Tabla/columna | Legacy post-apply |
| --- | ---: |
| `CustomFieldDefinition` | 0 |
| `CustomFieldValue` | 0 |
| `Attachment` | 0 |
| `GeneratedDocument.entityType` | 0 |
| `GeneratedDocument.relatedEntityType` | 0 |
| `ActivityLog` | 0 |

Se preservaron `GeneratedDocument.snapshot`, `ActivityLog.action`,
`ActivityLog.title`, `ActivityLog.description`, `ActivityLog.metadata` y
`SystemEvent`.

## Consultas base

### Conteos generales

```sql
select "entityType", count(*)
from "CustomFieldDefinition"
group by "entityType"
order by "entityType";

select "entityType", count(*)
from "CustomFieldValue"
group by "entityType"
order by "entityType";

select "entityType", count(*)
from "Attachment"
group by "entityType"
order by "entityType";

select "entityType", count(*)
from "GeneratedDocument"
group by "entityType"
order by "entityType";

select "relatedEntityType", count(*)
from "GeneratedDocument"
group by "relatedEntityType"
order by "relatedEntityType";

select "entityType", count(*)
from "ActivityLog"
group by "entityType"
order by "entityType";
```

### Colisiones de definiciones custom fields

```sql
select legacy."entityType", litecore."entityType", legacy.key
from "CustomFieldDefinition" legacy
join "CustomFieldDefinition" litecore
  on litecore.key = legacy.key
 and (
   (legacy."entityType" = 'TUTOR' and litecore."entityType" = 'CUSTOMER') or
   (legacy."entityType" = 'PET' and litecore."entityType" = 'SUBJECT') or
   (legacy."entityType" = 'APPOINTMENT' and litecore."entityType" = 'BOOKING') or
   (legacy."entityType" = 'CLINICAL_RECORD' and litecore."entityType" = 'SUBJECT_RECORD')
 );
```

Si esta consulta devuelve filas, un `UPDATE` directo de
`CustomFieldDefinition.entityType` violaria `@@unique([entityType, key])`. La
estrategia recomendada es resolver manualmente cada par antes del backfill:
conservar una definicion canonica, reasignar valores solo si no se pierden
datos y desactivar o renombrar la definicion duplicada segun contrato de UI.

### Duplicados de valores custom fields

```sql
select legacy."fieldDefinitionId", legacy."entityId", legacy."entityType",
       litecore."entityType"
from "CustomFieldValue" legacy
join "CustomFieldValue" litecore
  on litecore."fieldDefinitionId" = legacy."fieldDefinitionId"
 and litecore."entityId" = legacy."entityId"
 and (
   (legacy."entityType" = 'TUTOR' and litecore."entityType" = 'CUSTOMER') or
   (legacy."entityType" = 'PET' and litecore."entityType" = 'SUBJECT') or
   (legacy."entityType" = 'APPOINTMENT' and litecore."entityType" = 'BOOKING') or
   (legacy."entityType" = 'CLINICAL_RECORD' and litecore."entityType" = 'SUBJECT_RECORD')
 );
```

Si devuelve filas, cambiar `CustomFieldValue.entityType` chocaria con
`@@unique([fieldDefinitionId, entityType, entityId])`. No ejecutar backfill de
valores hasta decidir si el valor legacy o LiteCore es canonico.

## Script de backfill controlado

El backfill quedo implementado en:

```text
backend/scripts/litecore-enum-backfill.ts
```

Comandos:

```powershell
cd backend
npm.cmd run backfill:litecore-enum -- --dry-run
npm.cmd run backfill:litecore-enum -- --apply
```

Sin `--apply`, el script funciona como dry-run. En modo apply revalida
colisiones dentro de una transaccion `Serializable`, actualiza solo columnas
consultables y luego imprime conteos antes/despues.

SQL equivalente ya ejecutado por el script:

```sql
begin;

update "CustomFieldDefinition"
set "entityType" = case "entityType"
  when 'TUTOR' then 'CUSTOMER'::"CustomFieldEntityType"
  when 'PET' then 'SUBJECT'::"CustomFieldEntityType"
  when 'APPOINTMENT' then 'BOOKING'::"CustomFieldEntityType"
  when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"CustomFieldEntityType"
  else "entityType"
end
where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD');

update "CustomFieldValue"
set "entityType" = case "entityType"
  when 'TUTOR' then 'CUSTOMER'::"CustomFieldEntityType"
  when 'PET' then 'SUBJECT'::"CustomFieldEntityType"
  when 'APPOINTMENT' then 'BOOKING'::"CustomFieldEntityType"
  when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"CustomFieldEntityType"
  else "entityType"
end
where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD');

update "Attachment"
set "entityType" = case "entityType"
  when 'TUTOR' then 'CUSTOMER'::"AttachmentEntityType"
  when 'PET' then 'SUBJECT'::"AttachmentEntityType"
  when 'APPOINTMENT' then 'BOOKING'::"AttachmentEntityType"
  when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"AttachmentEntityType"
  else "entityType"
end
where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD');

-- Opcional: solo columnas consultables, nunca snapshot.
update "GeneratedDocument"
set "entityType" = case "entityType"
  when 'TUTOR' then 'CUSTOMER'::"DocumentEntityType"
  when 'PET' then 'SUBJECT'::"DocumentEntityType"
  when 'APPOINTMENT' then 'BOOKING'::"DocumentEntityType"
  when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"DocumentEntityType"
  else "entityType"
end
where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD');

update "GeneratedDocument"
set "relatedEntityType" = case "relatedEntityType"
  when 'TUTOR' then 'CUSTOMER'::"DocumentEntityType"
  when 'PET' then 'SUBJECT'::"DocumentEntityType"
  when 'APPOINTMENT' then 'BOOKING'::"DocumentEntityType"
  when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"DocumentEntityType"
  else "relatedEntityType"
end
where "relatedEntityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD');

-- Opcional: migrar solo entityType consultable; no tocar action.
update "ActivityLog"
set "entityType" = case "entityType"
  when 'TUTOR' then 'CUSTOMER'::"ActivityLogEntityType"
  when 'PET' then 'SUBJECT'::"ActivityLogEntityType"
  when 'APPOINTMENT' then 'BOOKING'::"ActivityLogEntityType"
  when 'CLINICAL_RECORD' then 'SUBJECT_RECORD'::"ActivityLogEntityType"
  else "entityType"
end
where "entityType" in ('TUTOR', 'PET', 'APPOINTMENT', 'CLINICAL_RECORD');

commit;
```

## Recomendacion por tabla

| Tabla | Recomendacion |
| --- | --- |
| `CustomFieldDefinition` | Migrar en el backfill real solo si no hay colisiones `legacy/key` contra `LiteCore/key`. Si hay colision, resolver manualmente antes. |
| `CustomFieldValue` | Migrar coordinado con definiciones. No convertir valores si ya existe la misma combinacion `fieldDefinitionId + LiteCore entityType + entityId`. |
| `Attachment` | Migrar `PET -> SUBJECT` y demas pares si no hay conflictos de `isPrimary`; mantener archivos fisicos intactos. |
| `GeneratedDocument` | Preferir mantener historico. Si se migra, tocar solo `entityType` y `relatedEntityType` para consulta; nunca `snapshot`. |
| `ActivityLog` | Se puede migrar `entityType` para consultas LiteCore si las APIs ya leen dual. No tocar `action`, `title`, `description` ni metadata historica. |
| `SystemEvent` | No migrar en este bloque; conservar como auditoria tecnica historica. |

## Criterios antes de reejecutar backfill

- Respaldo de base de datos local/export disponible.
- `npm.cmd run preflight:litecore-enum-backfill` sin colisiones bloqueantes o
  con resolucion manual aprobada.
- `docker compose up -d`, `npm.cmd run db:check` y
  `npx.cmd prisma migrate status` OK.
- `npx.cmd prisma validate`, backend lint/build y frontend lint/build OK.
- Pruebas dirigidas de custom fields, adjuntos/foto principal, documentos y
  activity timeline con valores legacy y LiteCore.

## Pruebas post backfill

- Ejecutar nuevamente el preflight y confirmar conteos legacy esperados en cero
  para tablas migradas.
- `npm.cmd run test:regression`.
- `npm.cmd run test:qa`.
- QA manual: Tutores, Mascotas, Citas, Fichas clinicas, custom fields,
  galeria/foto principal, documentos/receta e historial visible.
- Confirmar que `GeneratedDocument.snapshot`, `ActivityLog.action` y
  `SystemEvent` no fueron reescritos.

Resultado 2026-07-01:

- `npm.cmd run preflight:litecore-enum-backfill`: OK, 0 legacy post-apply.
- Segunda ejecucion de `npm.cmd run backfill:litecore-enum -- --apply`: OK,
  0 filas actualizadas.
- `npm.cmd run test:regression`: 138/138.
- `npm.cmd run test:qa`: OK, regresion 138/138 y config safety 5/5.
- No se hizo QA navegador en este hito porque no hubo cambios de UI ni de API
  funcional; el alcance fue script/datos locales y quedo cubierto por
  preflight, lint/build, regresion y test:qa.

Resultado QA runtime post-backfill 2026-07-01:

- `npm.cmd run preflight:litecore-enum-backfill`: OK, 0 legacy en
  `CustomFieldDefinition`, `CustomFieldValue`, `Attachment`,
  `GeneratedDocument.entityType`, `GeneratedDocument.relatedEntityType` y
  `ActivityLog`; sin colisiones bloqueantes.
- `npm.cmd run test:regression`: 138/138.
- `npm.cmd run test:qa`: OK, regresion 138/138 y config safety 5/5.
- QA HTTP con API temporal en `3100`: aliases LiteCore y rutas legacy
  respondieron 200 con token ADMIN.
- QA navegador con frontend temporal en `5174`: Dashboard, Tutores, Mascotas,
  Citas, Fichas clinicas, Configuracion, Campos personalizados y Documentos
  cargaron; historial de Luna mostro actividad migrada, galeria multimedia no
  rompio sin adjuntos actuales, Documentos mostro receta generada, responsive
  `390x760` sin overflow horizontal global y consola sin errores.
- No se ejecuto `backfill:litecore-enum -- --apply` en esta QA.
