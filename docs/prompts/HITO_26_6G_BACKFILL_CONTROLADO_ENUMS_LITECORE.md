# Hito 26.6G - Backfill controlado de enums LiteCore

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa un backfill controlado de datos
polimorficos legacy hacia entity types LiteCore. Este hito SI puede modificar
datos locales, pero solo despues de ejecutar preflight, confirmar que no hay
colisiones bloqueantes y correr el backfill dentro de una transaccion.

No retirar valores legacy del enum. No reescribir snapshots ni acciones
historicas.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Ni:

`C:\Users\jorge\OneDrive\Documentos\LitePage Flutter`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md
Test-Path backend/scripts/litecore-enum-backfill-preflight.ts
Test-Path backend/package.json
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `backend/scripts/litecore-enum-backfill-preflight.ts`
- `backend/package.json`

## Contexto

El preflight local 26.6F detecto:

- `CustomFieldDefinition`: 1 legacy.
- `CustomFieldValue`: 1 legacy.
- `Attachment`: 0 legacy.
- `GeneratedDocument.entityType`: 0 legacy.
- `GeneratedDocument.relatedEntityType`: 0 legacy.
- `ActivityLog`: 152 legacy.

No se detectaron colisiones bloqueantes locales para custom fields.

El backfill debe mantener:

- `GeneratedDocument.snapshot` intacto;
- `ActivityLog.action` historico intacto;
- `SystemEvent` intacto;
- valores legacy en enums Prisma disponibles.

## Objetivo

Crear y ejecutar un script controlado de backfill que:

1. corre preflight o validaciones equivalentes antes de mutar;
2. aborta si hay colisiones;
3. actualiza columnas consultables legacy hacia LiteCore;
4. corre postflight y muestra conteos antes/despues;
5. no toca snapshots, action historicas ni SystemEvent.

## Alcance de datos

Actualizar, si el preflight esta limpio:

- `CustomFieldDefinition.entityType`
- `CustomFieldValue.entityType`
- `Attachment.entityType`
- `GeneratedDocument.entityType`
- `GeneratedDocument.relatedEntityType`
- `ActivityLog.entityType`

No actualizar:

- `GeneratedDocument.snapshot`
- `ActivityLog.action`
- `ActivityLog.title`
- `ActivityLog.description`
- `ActivityLog.metadata`
- `SystemEvent`
- tablas principales `Tutor`, `Pet`, `Appointment`, `ClinicalRecord`

## Implementacion esperada

Crear script:

- `backend/scripts/litecore-enum-backfill.ts`

Agregar comando:

- `preflight:litecore-enum-backfill` ya existe.
- Agregar `backfill:litecore-enum -- --dry-run`
- Agregar `backfill:litecore-enum -- --apply`

Si prefieres un solo comando, debe requerir `--apply` para mutar. Sin `--apply`
debe ser dry-run.

El script debe:

- usar transaccion para la ejecucion real;
- imprimir conteos antes y despues;
- validar colisiones antes de aplicar;
- abortar con exit code distinto de cero si hay colisiones;
- ser idempotente: correrlo dos veces no debe romper ni cambiar filas ya
  migradas;
- en dry-run no modificar nada.

## Mapeo

| Legacy | LiteCore |
| --- | --- |
| `TUTOR` | `CUSTOMER` |
| `PET` | `SUBJECT` |
| `APPOINTMENT` | `BOOKING` |
| `CLINICAL_RECORD` | `SUBJECT_RECORD` |

## Verificaciones requeridas

Antes de aplicar:

```powershell
docker compose up -d
```

En `backend/`:

```powershell
npm.cmd run db:check
npx.cmd prisma validate
npm.cmd run preflight:litecore-enum-backfill
npm.cmd run backfill:litecore-enum -- --dry-run
```

Si dry-run y preflight estan limpios, aplicar:

```powershell
npm.cmd run backfill:litecore-enum -- --apply
npm.cmd run preflight:litecore-enum-backfill
```

Luego:

```powershell
npm.cmd run lint
npm.cmd run build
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

## QA esperado

Despues del apply, confirmar:

- custom fields siguen visibles/editables en Mascotas/Tutores si se prueba UI;
- galeria/foto principal sigue funcionando;
- documentos se listan por `SUBJECT`;
- historial visible sigue mostrando actividad por entidades principales;
- preflight post-apply muestra cero legacy para tablas migradas o documenta
  excepciones justificadas.

Si no haces QA navegador, documenta por que. Regression y test:qa son
obligatorios si se aplica el backfill.

## Reglas estrictas

- No crear migracion Prisma.
- No modificar schema Prisma.
- No retirar valores legacy.
- No tocar snapshots.
- No tocar `ActivityLog.action`.
- No tocar `SystemEvent`.
- No tocar `.env`.
- No hacer commit.

## Documentacion a actualizar

Actualizar:

- `README.md` si agregas comando.
- `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SECURITY_CHECKLIST.md` si aplica.

## Criterios de exito

- Script con dry-run/apply existe.
- Dry-run no muta datos.
- Apply se ejecuta solo si preflight esta limpio.
- Backfill corre transaccional.
- Postflight confirma resultado.
- Regression y test:qa pasan.
- No hubo cambios Prisma/migraciones.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_6G_BACKFILL_CONTROLADO_ENUMS_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.6G - Backfill controlado de enums LiteCore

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
`chore: add controlled LiteCore enum backfill`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_6G_BACKFILL_CONTROLADO_ENUMS_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
