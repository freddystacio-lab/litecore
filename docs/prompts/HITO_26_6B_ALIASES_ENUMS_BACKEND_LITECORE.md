# Hito 26.6B - Aliases de enums backend LiteCore

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa el primer paso seguro de migracion de
enums LiteCore: agregar aliases nuevos a enums backend/Prisma y hacer que la
API acepte valores legacy y LiteCore, sin retirar valores antiguos y sin hacer
backfill de datos.

No cambies el frontend por defecto. No cambies labels visibles VetLite. No
renombres tablas fisicas.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/LITECORE_ENUM_MIGRATION_AUDIT.md
Test-Path backend/prisma/schema.prisma
Test-Path backend/src/custom-fields
Test-Path backend/src/attachments
Test-Path backend/src/activity-logs
Test-Path backend/src/documents
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `backend/src/custom-fields/custom-fields.service.ts`
- `backend/src/attachments/attachments.service.ts`
- `backend/src/activity-logs/activity-logs.service.ts`
- `backend/src/documents/documents.service.ts`
- `backend/scripts/regression-suite.ts`

## Contexto

El Hito 26.6A diagnostico que los valores VetLite en enums transversales estan
persistidos en tablas polimorficas. Por eso no conviene reemplazarlos directo.

Pares objetivo:

| Legacy VetLite | Alias LiteCore |
| --- | --- |
| `TUTOR` | `CUSTOMER` |
| `PET` | `SUBJECT` |
| `APPOINTMENT` | `BOOKING` |
| `CLINICAL_RECORD` | `SUBJECT_RECORD` |

## Objetivo

Implementar compatibilidad backend para que los endpoints que reciben
`entityType` acepten valores legacy y LiteCore.

Este hito debe:

- agregar valores LiteCore a enums Prisma;
- crear migracion segura que agregue valores enum en PostgreSQL;
- regenerar Prisma Client;
- actualizar validaciones/servicios backend para aceptar y resolver ambos
  vocabularios;
- mantener valores legacy existentes y rutas actuales;
- agregar regresion para casos nuevos;
- no migrar datos existentes;
- no retirar valores legacy;
- no cambiar frontend por defecto.

## Enums Prisma a actualizar

Actualizar `backend/prisma/schema.prisma`:

### `CustomFieldEntityType`

Agregar:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SUBJECT_RECORD`

Mantener:

- `TUTOR`
- `PET`
- `APPOINTMENT`
- `CLINICAL_RECORD`

### `AttachmentEntityType`

Agregar:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SUBJECT_RECORD`

Mantener legacy y los otros valores actuales.

### `ActivityLogEntityType`

Agregar:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SUBJECT_RECORD`

Mantener legacy y los otros valores actuales.

### `DocumentEntityType`

Agregar:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SUBJECT_RECORD`

Mantener legacy y los otros valores actuales.

## Migracion esperada

Crear migracion Prisma/SQL nueva. Si Prisma genera `ALTER TYPE ... ADD VALUE`,
revisar que solo agregue valores y no recree tablas ni borre valores.

Nombre sugerido:

`add_litecore_enum_aliases`

Regla:

- No backfill.
- No update masivo de filas.
- No retirar valores enum legacy.
- No tocar snapshots.

## Backend esperado

### Custom fields

Actualizar validacion/resolucion para que:

- `CUSTOMER` se resuelva contra `Tutor`;
- `SUBJECT` se resuelva contra `Pet`;
- `BOOKING` se resuelva contra `Appointment`;
- `SUBJECT_RECORD` se resuelva contra `ClinicalRecord`.

Mantener `TUTOR`, `PET`, `APPOINTMENT`, `CLINICAL_RECORD` funcionando.

Si hay mapeo a `ActivityLogEntityType`, mapear los nuevos valores a los nuevos
aliases si ya existen. No reescribir logs antiguos.

### Attachments

Actualizar validacion/resolucion para que:

- `CUSTOMER` se resuelva contra `Tutor`;
- `SUBJECT` se resuelva contra `Pet`;
- `BOOKING` se resuelva contra `Appointment`;
- `SUBJECT_RECORD` se resuelva contra `ClinicalRecord`.

Mantener endpoints legacy:

- `/attachments/pets/:id/main-photo`

Opcional, solo si es pequeño y coherente:

- agregar alias `/attachments/subjects/:id/main-photo` delegando al mismo flujo.

Si lo agregas, probarlo. Si no, documentar que queda para frontend/attachments
posterior.

### Activity logs

Actualizar lectura/validacion para aceptar `CUSTOMER`, `SUBJECT`, `BOOKING` y
`SUBJECT_RECORD`.

No migrar acciones historicas `tutor.*`, `pet.*`, `appointment.*`,
`clinical_record.*`.

No reescribir `ActivityLog.action`.

### Documents

Actualizar generacion/listado para aceptar:

- `SUBJECT` como alias de `PET`;
- `SUBJECT_RECORD` como alias de `CLINICAL_RECORD`;
- `CUSTOMER` como alias de `TUTOR` si el endpoint/listado por entidad lo usa;
- `BOOKING` como alias de `APPOINTMENT` si el endpoint/listado por entidad lo usa.

Mantener recetas VET funcionando con `PET` y `CLINICAL_RECORD`.

No reescribir `GeneratedDocument.snapshot`.

### SystemEvent

No requiere cambio de enum porque `entityType` es string libre. No hacer backfill.

## Regression requerida

Agregar casos especificos a `backend/scripts/regression-suite.ts` o suite
equivalente para cubrir al menos:

1. Custom field definition con `SUBJECT`.
2. Custom field value con `SUBJECT` para una mascota existente.
3. Attachment por `SUBJECT` en endpoint generico.
4. Activity log consultable por `SUBJECT` si se crea actividad nueva con alias.
5. Documento/listado o generacion que acepte `SUBJECT`/`SUBJECT_RECORD` como
   alias, si el flujo actual lo permite sin sobredimensionar.
6. Legacy `PET` sigue funcionando.

Si algun caso no es viable sin mucho cambio, documentar razon y cubrir con una
prueba mas pequena.

## Reglas importantes

- No cambiar frontend.
- No cambiar labels visibles.
- No cambiar rutas principales `/tutors`, `/pets`, `/appointments`,
  `/clinical-records`.
- No eliminar rutas alias nuevas.
- No cambiar nombres fisicos de tablas.
- No backfill.
- No retirar valores legacy.
- No reescribir snapshots, activity actions ni system events historicos.
- No tocar `.env`.
- No hacer commit.

## Verificaciones requeridas

En `backend/`:

```powershell
npx.cmd prisma format
npx.cmd prisma validate
npm.cmd run prisma:migrate -- --name add_litecore_enum_aliases
npm.cmd run prisma:generate
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

En `frontend/`:

```powershell
npm.cmd run lint
npm.cmd run build
```

Cierre:

```powershell
git diff --check
git status --short
```

Si Docker/PostgreSQL no esta disponible, intenta levantar `docker compose up -d`.
Si no se puede, documenta exactamente que comandos quedaron bloqueados.

## Documentacion a actualizar

Actualizar:

- `README.md` si aplica;
- `docs/SETUP_LOG.md`;
- `docs/ROADMAP.md`;
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`;
- `docs/LITECORE_MIGRATION_PLAN.md`;
- `docs/SECURITY_CHECKLIST.md`;
- `docs/CHAT_HANDOFF.md`.

## Criterios de exito

- Prisma schema contiene aliases nuevos y valores legacy.
- Migracion solo agrega valores enum.
- Backend acepta legacy y aliases nuevos.
- Legacy sigue funcionando.
- Regression cubre al menos parte critica de aliases nuevos.
- `test:qa` pasa.
- Frontend lint/build pasa aunque no se haya cambiado frontend.
- No hay backfill ni retiro de valores antiguos.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_6B_ALIASES_ENUMS_BACKEND_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.6B - Aliases de enums backend LiteCore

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
`feat: add LiteCore enum aliases`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_6B_ALIASES_ENUMS_BACKEND_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
