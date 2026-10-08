# Hito 26.6F - Preflight de backfill de enums LiteCore

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo y ejecuta un preflight tecnico para el futuro backfill
de enums LiteCore. Este hito NO debe modificar datos existentes. Debe producir
conteos, riesgos, duplicados potenciales, estrategia SQL/script y criterios para
ejecutar el backfill en un hito posterior.

No hacer backfill todavia.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Ni:

`C:\Users\jorge\OneDrive\Documentos\LitePage Flutter`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/LITECORE_ENUM_MIGRATION_AUDIT.md
Test-Path backend/prisma/schema.prisma
Test-Path backend/package.json
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `backend/prisma/schema.prisma`
- `backend/scripts/regression-suite.ts`

## Contexto

Ya se completo:

- backend acepta aliases LiteCore en enums transversales;
- frontend custom fields usa LiteCore con lectura dual;
- frontend adjuntos/activity usa LiteCore con compatibilidad legacy;
- frontend documentos/PDF usa `SUBJECT/SUBJECT_RECORD`;
- no se hizo backfill.

El backfill futuro podria afectar estas tablas:

- `CustomFieldDefinition`
- `CustomFieldValue`
- `Attachment`
- `GeneratedDocument`
- `ActivityLog`

`SystemEvent` queda fuera del backfill obligatorio porque `entityType` es string
tecnico/historico y `action` historica no debe reescribirse.

## Objetivo

Crear un diagnostico ejecutable de preflight para responder:

1. Cuantos registros legacy existen por tabla y tipo.
2. Si existen colisiones que harian fallar un backfill.
3. Que tablas conviene migrar y cuales mantener historicas.
4. Que SQL/script se usaria en el hito de backfill real.
5. Que pruebas deben correr antes y despues.

No modificar datos.

## Mapeo objetivo

| Legacy | LiteCore |
| --- | --- |
| `TUTOR` | `CUSTOMER` |
| `PET` | `SUBJECT` |
| `APPOINTMENT` | `BOOKING` |
| `CLINICAL_RECORD` | `SUBJECT_RECORD` |

## Analisis por tabla

### CustomFieldDefinition

Riesgo principal:

- unicidad por `entityType + key`;
- si ya existe `PET:key_a` y `SUBJECT:key_a`, un backfill directo colisiona.

Preflight debe reportar:

- conteos por `entityType`;
- pares legacy/nuevo con misma `key`;
- definiciones legacy con valores asociados;
- plan recomendado para colisiones.

### CustomFieldValue

Riesgo principal:

- unicidad por `fieldDefinitionId + entityType + entityId`;
- debe migrarse coordinado con `CustomFieldDefinition`;
- no se deben perder valores.

Preflight debe reportar:

- conteos por `entityType`;
- valores legacy sin definicion asociada si existieran;
- valores que quedarian duplicados al cambiar entityType.

### Attachment

Riesgo principal:

- galeria y primary photo ya leen legacy+nuevo;
- migrar `PET` a `SUBJECT` puede ser razonable, pero hay que cuidar `isPrimary`.

Preflight debe reportar:

- conteos por `entityType`;
- entidades con mas de una foto primaria considerando pares `PET/SUBJECT`;
- adjuntos legacy por categoria;
- archivos huerfanos si se puede detectar.

### GeneratedDocument

Riesgo principal:

- snapshot historico no debe reescribirse;
- `entityType` consultable podria migrarse o mantenerse historico.

Preflight debe reportar:

- conteos por `entityType` y `relatedEntityType`;
- documentos legacy `PET/CLINICAL_RECORD`;
- recomendacion: migrar solo columnas consultables o mantener por snapshot.

### ActivityLog

Riesgo principal:

- `entityType` puede migrarse para consultas;
- `action` historica no debe reescribirse.

Preflight debe reportar:

- conteos por `entityType`;
- acciones legacy por tipo;
- recomendacion sobre migrar entityType si las APIs ya hacen lectura dual.

## Entregables esperados

Crear:

- `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`

Opcional, si es util y no ejecuta mutaciones:

- `backend/scripts/litecore-enum-backfill-preflight.ts`

El script opcional debe:

- ser de solo lectura;
- imprimir conteos y riesgos;
- no ejecutar `update`, `delete`, `create`, `upsert` ni SQL mutante;
- poder correrse con un comando documentado;
- no requerir dependencias nuevas.

Si decides no crear script, documenta las consultas SQL/Prisma necesarias.

## Comandos requeridos

Si Docker/PostgreSQL esta disponible:

```powershell
docker compose up -d
```

En `backend/`:

```powershell
npm.cmd run db:check
npx.cmd prisma validate
npm.cmd run lint
npm.cmd run build
```

Si creas script:

```powershell
npm.cmd run <script-si-agregas-comando>
```

o ejecutarlo con el mecanismo local existente, documentando el comando exacto.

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

No es obligatorio correr regression completa si no hay codigo funcional. Si
tocas scripts o package, evalua correr `npm.cmd run test:regression`.

## Reglas estrictas

- No hacer backfill.
- No modificar datos.
- No crear migracion.
- No modificar Prisma schema.
- No tocar snapshots.
- No reescribir `ActivityLog.action`.
- No reescribir `SystemEvent`.
- No tocar frontend funcional salvo documentacion.
- No hacer commit.

## Documentacion a actualizar

Actualizar:

- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

Actualizar `README.md` solo si agregas script/comando reusable.

## Criterios de exito

- Existe preflight documentado.
- Hay conteos o consultas para obtener conteos.
- Hay deteccion de colisiones antes de mutar datos.
- Hay recomendacion clara de que tablas migrar y cuales mantener historicas.
- No hubo mutaciones.
- Lint/build/validate pasan.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_6F_PREFLIGHT_BACKFILL_ENUMS_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.6F - Preflight de backfill de enums LiteCore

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
`docs: add LiteCore enum backfill preflight`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_6F_PREFLIGHT_BACKFILL_ENUMS_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
