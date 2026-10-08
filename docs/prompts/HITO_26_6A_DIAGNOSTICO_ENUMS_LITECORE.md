# Hito 26.6A - Diagnostico de enums transversales LiteCore

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo y ejecuta el diagnostico tecnico. No implementes la
migracion todavia. El objetivo es mapear con precision que enums, strings,
queries, DTOs, seed, frontend, docs y datos existentes dependen de nombres
VetLite (`TUTOR`, `PET`, `APPOINTMENT`, `CLINICAL_RECORD`) antes de proponer
aliases o migraciones LiteCore.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/LITECORE_MIGRATION_PLAN.md
Test-Path backend/prisma/schema.prisma
Test-Path backend/src
Test-Path frontend/src
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `backend/prisma/seed.ts`
- `frontend/src/api/vetlite-api.ts`

## Contexto

El bloque de aliases LiteCore ya esta validado:

- backend `/customers`, `/subjects`, `/bookings`, `/subject-records`;
- frontend `customersApi`, `subjectsApi`, `bookingsApi`, `subjectRecordsApi`;
- QA runtime Hito 26.5G OK con regresion `135/135` y `test:qa` OK.

Ahora falta revisar los enums y valores transversales que todavia usan nombres
VetLite. Este paso es riesgoso porque varias tablas usan referencias
polimorficas y metadata:

- campos personalizados;
- adjuntos;
- documentos;
- activity logs;
- auditoria;
- reportes;
- frontend de settings y formularios;
- seeds y datos demo.

## Objetivo

Crear un diagnostico implementable para migrar o compatibilizar enums
transversales hacia LiteCore sin romper datos existentes.

No modificar codigo funcional en este hito salvo que encuentres un error
documental menor. La salida principal debe ser documentacion tecnica.

## Valores a mapear

Mapear al menos estos pares:

| VetLite actual | LiteCore futuro |
| --- | --- |
| `TUTOR` | `CUSTOMER` |
| `PET` | `SUBJECT` |
| `APPOINTMENT` | `BOOKING` |
| `CLINICAL_RECORD` | `SUBJECT_RECORD` |

Tambien revisar si existen variantes string:

- `Tutor`, `Pet`, `Appointment`, `ClinicalRecord`;
- `tutor`, `pet`, `appointment`, `clinical_record`;
- rutas `/tutors`, `/pets`, `/appointments`, `/clinical-records`;
- eventos `tutor.*`, `pet.*`, `appointment.*`, `clinical_record.*`;
- errores `TUTOR_*`, `PET_*`, `APPOINTMENT_*`, `CLINICAL_RECORD_*`.

## Busquedas requeridas

Usa `rg` dirigido. Minimo:

```powershell
rg -n "TUTOR|PET|APPOINTMENT|CLINICAL_RECORD|Tutor|Pet|Appointment|ClinicalRecord|tutor|pet|appointment|clinical_record|CUSTOMER|SUBJECT|BOOKING|SUBJECT_RECORD" backend/prisma backend/src frontend/src docs README.md
```

Tambien revisar enums Prisma explicitamente:

```powershell
rg -n "^enum |TUTOR|PET|APPOINTMENT|CLINICAL_RECORD" backend/prisma/schema.prisma
```

Si la salida es muy grande, resume por archivo y categoria. No pegues salidas
enormes en el handoff.

## Analisis requerido

Documentar:

1. Enums Prisma afectados.
2. Tablas/columnas que guardan esos enums.
3. Endpoints que reciben o devuelven esos valores.
4. Frontend que muestra o envia esos valores.
5. Seeds/datos demo afectados.
6. Regression suite afectada.
7. Riesgo de migrar datos existentes.
8. Estrategia recomendada por bloque:
   - mantener valores VetLite por ahora;
   - agregar aliases LiteCore sin borrar antiguos;
   - migrar datos;
   - retirar valores antiguos en hito posterior.
9. Que NO conviene tocar todavia.
10. Pruebas necesarias para implementar la migracion despues.

## Reglas de decision

Prioriza bajo riesgo:

- Si un enum esta en tablas con datos existentes, recomendar migracion en dos
  pasos: agregar valores nuevos primero, luego backfill controlado, luego retirar
  valores antiguos solo en otro hito.
- Si un valor aparece solo en frontend/docs, recomendar cambio mas simple.
- Si el cambio afecta auditoria historica o documentos generados, recomendar
  mantener snapshot historico y no reescribir contenido pasado salvo razon clara.
- Si un valor aparece en `SystemEvent` o `ActivityLog`, diferenciar entre:
  - historial historico inmutable;
  - nuevas acciones futuras con nombres LiteCore.

## Verificaciones requeridas

Ejecutar:

```powershell
npm.cmd run lint
npm.cmd run build
```

En `backend/`.

Ejecutar:

```powershell
npm.cmd run lint
npm.cmd run build
```

En `frontend/`.

Ejecutar:

```powershell
npx.cmd prisma validate
git diff --check
git status --short
```

No es obligatorio ejecutar regresion completa porque este hito es diagnostico
sin codigo funcional. Si Docker/PostgreSQL esta disponible y quieres confirmar
estado, puedes ejecutar `npm.cmd run db:check`, pero no es requisito.

## Documentacion a crear/actualizar

Crear:

- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`

Actualizar:

- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/ROADMAP.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`

No actualizar mas archivos salvo necesidad clara.

## Criterios de exito

- Existe `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`.
- El diagnostico lista enums/tablas/endpoints/frontend afectados.
- Hay una estrategia de migracion por etapas.
- No hay cambios Prisma ni migraciones.
- Backend/frontend lint/build OK.
- `prisma validate` OK.
- `git diff --check` OK.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_6A_DIAGNOSTICO_ENUMS_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.6A - Diagnostico de enums transversales LiteCore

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
`docs: audit LiteCore enum migration`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_6A_DIAGNOSTICO_ENUMS_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
