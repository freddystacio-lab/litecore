# Hito 26.6H - QA runtime post-backfill LiteCore

**RAZONAMIENTO RECOMENDADO: MEDIO**

## Instruccion corta

Lee este archivo completo y ejecuta una QA runtime enfocada en validar que,
despues del backfill 26.6G, los aliases LiteCore y las pantallas principales
siguen funcionando correctamente con datos ya migrados.

No implementes codigo nuevo salvo que encuentres un bug bloqueante y pequeño.
Si corriges algo, documenta exactamente que rompía y por que el cambio es
necesario.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Ni:

`C:\Users\jorge\OneDrive\Documentos\LitePage Flutter`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/CHAT_HANDOFF.md
Test-Path docs/handoffs/HITO_26_6G_BACKFILL_CONTROLADO_ENUMS_LITECORE_HANDOFF.md
Test-Path backend/package.json
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa
ruta. No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_6G_BACKFILL_CONTROLADO_ENUMS_LITECORE_HANDOFF.md`
- `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`

## Contexto

El hito 26.6G aplico backfill transaccional local:

- `CustomFieldDefinition`: 0 legacy postflight.
- `CustomFieldValue`: 0 legacy postflight.
- `Attachment`: 0 legacy postflight.
- `GeneratedDocument.entityType`: 0 legacy postflight.
- `GeneratedDocument.relatedEntityType`: 0 legacy postflight.
- `ActivityLog`: 0 legacy postflight.

Los enum values legacy siguen existiendo para compatibilidad, pero los datos
locales polimorficos deberian estar migrados a:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SUBJECT_RECORD`

## Objetivo

Validar con entorno real que el sistema sigue operando despues del backfill:

- backend compila y prueba bien;
- frontend compila y prueba bien;
- preflight post-backfill sigue en cero legacy;
- aliases API LiteCore funcionan;
- rutas legacy siguen funcionando mientras dura la transicion;
- UI VetLite sigue mostrando labels veterinarios;
- custom fields, attachments, activity logs y documents siguen visibles;
- no aparecen errores de consola;
- no se rompio la demo local.

## Alcance de QA requerido

### 1. Verificaciones base

Ejecutar:

```powershell
docker compose up -d
```

En `backend/`:

```powershell
npm.cmd run db:check
npx.cmd prisma validate
npx.cmd prisma migrate status
npm.cmd run preflight:litecore-enum-backfill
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

### 2. Verificacion post-backfill

Confirmar en la salida del preflight:

- 0 legacy en `CustomFieldDefinition`;
- 0 legacy en `CustomFieldValue`;
- 0 legacy en `Attachment`;
- 0 legacy en `GeneratedDocument.entityType`;
- 0 legacy en `GeneratedDocument.relatedEntityType`;
- 0 legacy en `ActivityLog`;
- sin colisiones bloqueantes.

No ejecutes `backfill:litecore-enum -- --apply` en este hito salvo que el
preflight indique legacy inesperado. Si aparece legacy, detente y documenta.

### 3. QA HTTP minima

Levantar backend temporal en un puerto libre, preferentemente `3100`.

Validar con token admin:

- `GET /customers`
- `GET /tutors`
- `GET /subjects`
- `GET /pets`
- `GET /bookings`
- `GET /appointments`
- `GET /subject-records`
- `GET /clinical-records`
- `GET /business-settings`

Validar que aliases LiteCore y rutas legacy responden correctamente.

### 4. QA navegador minima

Levantar frontend temporal en un puerto libre, preferentemente `5174`.

Probar en navegador:

- login admin;
- Dashboard carga;
- Tutores carga;
- Mascotas carga;
- Citas carga calendario;
- Fichas clinicas carga;
- Configuracion carga labels/preset;
- Custom fields visibles donde existan;
- actividad visible para una entidad con historial;
- galeria/foto de mascota no rompe aunque no existan archivos;
- documentos/PDF no rompen si hay documentos generados;
- responsive basico `390x760` sin overflow horizontal global;
- consola sin errores.

No es necesario crear muchos datos nuevos. Si creas datos QA, limpialos de forma
segura al final.

## Reglas estrictas

- No crear migraciones.
- No modificar Prisma schema salvo bug bloqueante demostrado.
- No ejecutar backfill apply si preflight ya esta limpio.
- No tocar `.env`.
- No hacer commit.
- No cambiar nombres visibles VetLite todavia.
- No eliminar rutas legacy.
- No hacer busquedas amplias fuera del workspace obligatorio.

## Documentacion a actualizar

Si todo pasa, actualizar:

- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md` si corresponde registrar postflight QA.

Si no hay cambios funcionales, no modifiques README salvo que sea necesario.

## Criterios de exito

- Preflight post-backfill sigue limpio.
- Regression y test:qa pasan.
- Frontend lint/build pasan.
- QA HTTP aliases/legacy pasa.
- QA navegador basica pasa.
- No hay cambios inesperados en Prisma/migraciones.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_6H_QA_RUNTIME_POST_BACKFILL_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.6H - QA runtime post-backfill LiteCore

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
`docs: document LiteCore post-backfill runtime QA`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_6H_QA_RUNTIME_POST_BACKFILL_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
