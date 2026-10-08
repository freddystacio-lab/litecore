# Hito 26.6E - Documentos/PDF usando entity types LiteCore

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa el bloque de documentos/PDF para LiteCore.
El objetivo es que la generacion/listado de recetas use `SUBJECT` y
`SUBJECT_RECORD` desde frontend, mantenga compatibilidad legacy y no reescriba
snapshots historicos.

No tocar backfill, ventas, pagos, caja ni plantillas avanzadas.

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
Test-Path frontend/src/pages/DocumentsPage.tsx
Test-Path backend/src/documents/documents.service.ts
Test-Path backend/src/documents/dto/generate-document.dto.ts
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `backend/src/documents/documents.service.ts`
- `backend/src/documents/documents.controller.ts`
- `backend/src/documents/dto/generate-document.dto.ts`
- `backend/src/documents/dto/document-entity-param.dto.ts`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/DocumentsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`

## Contexto

Backend ya acepta `DocumentEntityType.SUBJECT` y
`DocumentEntityType.SUBJECT_RECORD`, pero quedan puntos legacy:

- `frontend/src/api/vetlite-api.ts` tiene `GeneratePrescriptionDocumentInput`
  restringido a `entityType: 'PET'` y `relatedEntityType?: 'CLINICAL_RECORD'`.
- `DocumentsPage.tsx` lista/genera documentos con `PET` y `CLINICAL_RECORD`.
- `DocumentsPage.tsx` invalida actividad `PET`.
- `documents.service.ts` acepta `SUBJECT/SUBJECT_RECORD`, pero revisar si
  registra activity como `PET/CLINICAL_RECORD` o como LiteCore.

## Objetivo

Actualizar documentos/PDF para que nuevas recetas generadas desde frontend usen:

- `entityType: 'SUBJECT'`
- `relatedEntityType: 'SUBJECT_RECORD'`

Mantener compatibilidad:

- documentos antiguos con `PET` siguen listando al consultar `SUBJECT`;
- documentos antiguos con `CLINICAL_RECORD` siguen funcionando;
- snapshots historicos no se reescriben;
- recetas VET siguen mostrando labels veterinarios visibles.

## Alcance permitido

Puedes modificar:

- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/DocumentsPage.tsx`
- `backend/src/documents/documents.service.ts`
- DTOs Swagger de documents si solo ajustas ejemplos/descripciones;
- `backend/scripts/regression-suite.ts`
- docs del hito.

Evitar modificar:

- Prisma;
- migraciones;
- plantillas/renderer PDF salvo ajuste menor necesario;
- snapshots historicos;
- documentos ya generados;
- ventas/pagos/caja;
- `.env`;
- labels visibles.

No hacer commit.

## Implementacion esperada

### Frontend API

Actualizar `GeneratePrescriptionDocumentInput` para aceptar:

- `entityType: 'PET' | 'SUBJECT'`
- `relatedEntityType?: 'CLINICAL_RECORD' | 'SUBJECT_RECORD'`

Preferencia en UI nueva:

- enviar `SUBJECT`;
- enviar `SUBJECT_RECORD` cuando haya ficha clinica seleccionada.

### DocumentsPage

Actualizar:

- listado de documentos por sujeto: `listGeneratedDocuments(token, 'SUBJECT', selectedPetId)`;
- query keys a `SUBJECT`, o invalidar ambos `PET/SUBJECT` si es necesario;
- generacion de receta con `SUBJECT`;
- relacion con ficha clinica usando `SUBJECT_RECORD`;
- invalidacion de activity usando `SUBJECT`.

Mantener textos visibles VetLite:

- Mascota;
- Ficha clinica;
- Receta;
- Tutor si aparece en el PDF/snapshot.

### Backend documents

Revisar y corregir si aplica:

- `documentEntityTypeToActivityLogEntityType(DocumentEntityType.SUBJECT)` debe
  devolver `ActivityLogEntityType.SUBJECT`, no `PET`, para documentos nuevos.
- `DocumentEntityType.SUBJECT_RECORD` debe devolver
  `ActivityLogEntityType.SUBJECT_RECORD`, no `CLINICAL_RECORD`, para actividad
  nueva.
- `listGeneratedDocuments` debe seguir usando `compatibleEntityTypes` para que
  `SUBJECT` liste documentos legacy `PET`.
- Descarga protegida no debe cambiar.

No reescribir activity logs historicos.

### Swagger/descripciones

Si DTOs tienen ejemplos `PET`/`CLINICAL_RECORD`, puedes actualizarlos a
`SUBJECT`/`SUBJECT_RECORD` o mencionar ambos. Mantener claro que el caso visible
actual es receta veterinaria.

## Regression requerida

Agregar o ajustar pruebas para confirmar:

1. Generar receta con `SUBJECT` y `SUBJECT_RECORD`.
2. Listar documentos por `SUBJECT` encuentra documentos `SUBJECT` y, si existe
   en prueba, legacy `PET`.
3. Activity log nuevo queda con `SUBJECT` y `SUBJECT_RECORD`.
4. Generacion legacy `PET` sigue funcionando si actualmente estaba cubierta.
5. Respuestas no exponen `storageKey`, snapshot sensible, JWT ni secretos.

## QA requerido

En `backend/`:

```powershell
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

QA navegador si es viable:

- login admin;
- abrir Documentos;
- seleccionar mascota;
- generar receta;
- confirmar listado visible;
- descargar PDF si el entorno lo permite;
- confirmar que la UI sigue usando labels VetLite;
- revisar consola sin errores.

Cierre:

```powershell
git diff --check
git status --short
```

## Documentacion a actualizar

Actualizar:

- `README.md` si aplica;
- `docs/SETUP_LOG.md`;
- `docs/ROADMAP.md`;
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`;
- `docs/LITECORE_MIGRATION_PLAN.md`;
- `docs/CHAT_HANDOFF.md`;
- `docs/SECURITY_CHECKLIST.md` si hay cambio de privacidad/auditoria.

## Criterios de exito

- Nuevas recetas frontend usan `SUBJECT` y `SUBJECT_RECORD`.
- Listado por `SUBJECT` no pierde documentos legacy.
- Activity logs nuevos de documentos usan LiteCore cuando el input es LiteCore.
- Legacy sigue funcionando.
- No hay cambios Prisma/migraciones.
- No hay backfill.
- Tests requeridos pasan.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_6E_DOCUMENTOS_PDF_LITECORE_ENTITY_TYPES_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.6E - Documentos/PDF usando entity types LiteCore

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
`feat(documents): use LiteCore entity types for prescriptions`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_6E_DOCUMENTOS_PDF_LITECORE_ENTITY_TYPES_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
