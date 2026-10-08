# Hito 26.6D - Frontend adjuntos y actividad usando entity types LiteCore

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa un bloque acotado de frontend: activity
timeline y galeria de adjuntos deben usar entity types LiteCore en las entidades
principales, manteniendo compatibilidad con datos legacy, labels VetLite y rutas
visibles actuales.

No tocar documentos/PDF en este hito. No hacer backfill.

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
Test-Path frontend/src/components/ActivityTimeline.tsx
Test-Path frontend/src/components/AttachmentGallery.tsx
Test-Path frontend/src/pages/PetsPage.tsx
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/components/ActivityTimeline.tsx`
- `frontend/src/components/AttachmentGallery.tsx`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `backend/src/activity-logs/activity-logs.service.ts`
- `backend/src/attachments/attachments.service.ts`

## Contexto

Backend ya acepta aliases LiteCore desde Hito 26.6B:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SUBJECT_RECORD`

Frontend custom fields ya usa aliases LiteCore con lectura dual desde Hito 26.6C.

Todavia hay usos legacy en frontend para:

- `ActivityTimeline entityType="TUTOR"`;
- `ActivityTimeline entityType="PET"`;
- `ActivityTimeline entityType="APPOINTMENT"`;
- `ActivityTimeline entityType="CLINICAL_RECORD"`;
- `AttachmentGallery entityType="PET"`.

## Objetivo

Actualizar activity timeline y adjuntos de las entidades principales para usar:

| Pantalla visible | Legacy | LiteCore |
| --- | --- | --- |
| Tutores | `TUTOR` | `CUSTOMER` |
| Mascotas | `PET` | `SUBJECT` |
| Citas | `APPOINTMENT` | `BOOKING` |
| Fichas clinicas | `CLINICAL_RECORD` | `SUBJECT_RECORD` |

Mantener:

- `SERVICE`
- `REMINDER`
- `PRODUCT`
- `QUOTE`
- `WORK_SESSION`

## Alcance permitido

Puedes modificar:

- `frontend/src/api/vetlite-api.ts`
- `frontend/src/components/ActivityTimeline.tsx`
- `frontend/src/components/AttachmentGallery.tsx`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- backend attachments solo si falta un alias pequeno y seguro;
- docs del hito.

Evitar modificar:

- Prisma;
- migraciones;
- documentos/PDF;
- ventas/pagos/caja;
- labels visibles;
- rutas visibles.

No hacer commit.

## Implementacion esperada

### Activity timeline

Actualizar las paginas principales para pasar LiteCore entity types:

- Tutores -> `CUSTOMER`
- Mascotas -> `SUBJECT`
- Citas -> `BOOKING`
- Fichas clinicas -> `SUBJECT_RECORD`

Backend `ActivityLogsService` ya consulta entity types compatibles, por lo que
debe seguir mostrando actividad legacy y nueva.

Revisar invalidaciones de cache:

- reemplazar invalidaciones legacy por LiteCore donde aplique;
- si hay riesgo de cache vieja, invalidar ambos pares legacy+nuevo.

### Attachment gallery

Actualizar `PetsPage` para que la galeria de mascotas use `SUBJECT` en el
endpoint generico de adjuntos:

- `AttachmentGallery entityType="SUBJECT"`

Backend `AttachmentsService` ya lista entity types compatibles, por lo que debe
seguir mostrando adjuntos legacy `PET` y nuevos `SUBJECT`.

Al subir nuevo adjunto desde galeria, debe quedar como `SUBJECT`.

### Foto principal

Revisar si la foto principal de `PetResponse.primaryPhoto` sigue funcionando.
Si depende de `PET` legacy y no ve `SUBJECT`, hay dos opciones:

1. Ajuste backend pequeno para que primary photo lea `PET` + `SUBJECT`.
2. Mantener galeria en `PET` y documentar que `SUBJECT` para foto principal
   requiere hito backend aparte.

Prioridad: no romper la foto principal ni la galeria.

Si implementas el ajuste backend, cubrirlo con prueba.

### Limpieza menor permitida

Si tocas `AttachmentGallery.tsx` y encuentras separadores mojibake como `Â·`,
puedes reemplazarlos por ASCII seguro ` - ` para evitar ruido visual. No hagas
refactor visual mayor.

## QA requerido

En `frontend/`:

```powershell
npm.cmd run lint
npm.cmd run build
```

En `backend/`:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

QA navegador si Docker/API esta disponible:

- login admin;
- abrir Tutores y verificar historial visible;
- abrir Mascotas y verificar historial visible;
- subir imagen en galeria de una mascota;
- confirmar que la nueva imagen queda como `SUBJECT` si se cambio la galeria;
- confirmar que adjuntos legacy `PET` siguen visibles si existen;
- marcar/eliminar imagen si el flujo lo permite;
- abrir Citas y Fichas clinicas y verificar historial visible;
- responsive `390x760` sin overflow global;
- consola sin errores.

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
- `docs/SECURITY_CHECKLIST.md` si hay cambio de adjuntos/privacidad.

## Criterios de exito

- ActivityTimeline de entidades principales usa LiteCore entity types.
- Galeria de mascota usa LiteCore `SUBJECT` o queda documentada razon tecnica
  si no se puede sin romper foto principal.
- Adjuntos legacy siguen visibles.
- Nuevos adjuntos no rompen foto principal.
- No se tocan documentos/PDF.
- No hay cambios Prisma/migraciones.
- Tests requeridos pasan.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_6D_FRONTEND_ATTACHMENTS_ACTIVITY_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.6D - Frontend adjuntos y actividad usando entity types LiteCore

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
`feat(frontend): use LiteCore entity types for attachments and activity`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_6D_FRONTEND_ATTACHMENTS_ACTIVITY_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
