# LiteCore Enum Migration Audit

## 1. Resumen

Este diagnostico revisa las dependencias actuales de nombres VetLite en enums,
strings, rutas, eventos, errores, DTOs, seed, frontend, documentacion y datos
existentes antes de migrar valores transversales hacia LiteCore.

Pares objetivo:

| VetLite actual | LiteCore futuro |
| --- | --- |
| `TUTOR` | `CUSTOMER` |
| `PET` | `SUBJECT` |
| `APPOINTMENT` | `BOOKING` |
| `CLINICAL_RECORD` | `SUBJECT_RECORD` |

Conclusion: no conviene reemplazar valores directamente. Los enums afectados
estan persistidos en tablas polimorficas con datos existentes, actividad
historica, adjuntos y documentos generados. La ruta recomendada es:

1. agregar valores LiteCore a los enums;
2. aceptar lectura de valores antiguos y nuevos;
3. cambiar escrituras nuevas por bloque;
4. backfill controlado de tablas vivas;
5. mantener historial/documentos ya generados como snapshot historico cuando
   aplique;
6. retirar valores VetLite solo en un hito posterior con QA completo.

## 2. Busquedas ejecutadas

Se ejecuto la busqueda requerida:

```powershell
rg -n "TUTOR|PET|APPOINTMENT|CLINICAL_RECORD|Tutor|Pet|Appointment|ClinicalRecord|tutor|pet|appointment|clinical_record|CUSTOMER|SUBJECT|BOOKING|SUBJECT_RECORD" backend/prisma backend/src frontend/src docs README.md
rg -n "^enum |TUTOR|PET|APPOINTMENT|CLINICAL_RECORD" backend/prisma/schema.prisma
```

La salida completa es grande y no se copia aqui. Se resumio por archivo y
categoria.

## 3. Enums Prisma afectados

### `CustomFieldEntityType`

Valores actuales:

- `TUTOR`
- `PET`
- `APPOINTMENT`
- `SERVICE`
- `CLINICAL_RECORD`
- `REMINDER`

Valores LiteCore propuestos:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SERVICE`
- `SUBJECT_RECORD`
- `REMINDER`

Riesgo: alto. `CustomFieldDefinition.entityType` y
`CustomFieldValue.entityType` son persistidos, tienen unicidad por entidad y
son usados por frontend para formularios dinamicos. Una migracion mal ordenada
puede ocultar campos existentes o duplicar definiciones.

### `AttachmentEntityType`

Valores actuales relevantes:

- `TUTOR`
- `PET`
- `APPOINTMENT`
- `SERVICE`
- `CLINICAL_RECORD`
- `REMINDER`
- `DOCUMENT_TEMPLATE`
- `PRESCRIPTION`
- `CONSENT`
- `EXAM`
- `DOCUMENT`
- `WORK_SESSION`

Valores LiteCore propuestos:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SERVICE`
- `SUBJECT_RECORD`
- `REMINDER`
- mantener `DOCUMENT_TEMPLATE`, `PRESCRIPTION`, `CONSENT`, `EXAM`,
  `DOCUMENT`, `WORK_SESSION`

Riesgo: alto. `Attachment` guarda archivos por `entityType + entityId`.
Actualmente la foto principal usa `PET` y endpoint especifico
`/attachments/pets/:id/main-photo`. Cambiar el enum sin compatibilidad puede
dejar adjuntos existentes fuera de galerias y actividad.

### `ActivityLogEntityType`

Valores actuales relevantes:

- `TUTOR`
- `PET`
- `APPOINTMENT`
- `SERVICE`
- `CLINICAL_RECORD`
- `REMINDER`
- `CUSTOM_FIELD`
- `PRESCRIPTION`
- `CONSENT`
- `EXAM`
- `DOCUMENT`
- `WORK_SESSION`
- `QUOTE`
- `PRODUCT`
- `SALE`

Valores LiteCore propuestos:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SERVICE`
- `SUBJECT_RECORD`
- mantener el resto

Riesgo: alto. Es historial visible. Migrar todas las filas antiguas puede ser
correcto para timelines por entidad, pero las acciones `tutor.*`, `pet.*`,
`appointment.*` y `clinical_record.*` son eventos historicos. Conviene separar
`entityType` consultable de `action` historica.

### `DocumentEntityType`

Valores actuales relevantes:

- `TUTOR`
- `PET`
- `APPOINTMENT`
- `SERVICE`
- `CLINICAL_RECORD`
- `REMINDER`
- `WORK_SESSION`
- `QUOTE`

Valores LiteCore propuestos:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SERVICE`
- `SUBJECT_RECORD`
- mantener `REMINDER`, `WORK_SESSION`, `QUOTE`

Riesgo: muy alto para recetas. `GeneratedDocument` guarda `entityType`,
`relatedEntityType`, `snapshot` y `attachmentId`; el flujo de receta exige
`PET` y opcionalmente `CLINICAL_RECORD`. Los documentos antiguos deben seguir
siendo reproducibles como snapshot.

## 4. Tablas y columnas afectadas

| Tabla | Columnas | Riesgo | Nota |
| --- | --- | --- | --- |
| `CustomFieldDefinition` | `entityType` | Alto | Unicidad por `entityType + key`; requiere evitar duplicados entre `PET` y `SUBJECT`. |
| `CustomFieldValue` | `entityType` | Alto | Unicidad por `fieldDefinitionId + entityType + entityId`; debe migrar en coordinacion con definiciones. |
| `Attachment` | `entityType`, `entityId`, `category`, `isPrimary` | Alto | Sin FK directa; galerias dependen de string enum. |
| `GeneratedDocument` | `entityType`, `relatedEntityType`, `entityId`, `relatedEntityId`, `snapshot` | Muy alto | Snapshots historicos no deben reescribirse salvo necesidad explicita. |
| `ActivityLog` | `entityType`, `entityId`, `action`, `metadata` | Alto | `entityType` puede migrarse para consulta; `action` historica debe preservarse. |
| `SystemEvent` | `entityType` string libre, `action`, `metadata` | Medio/alto | No es enum Prisma, pero contiene `Tutor`, `Pet`, `Appointment`, `ClinicalRecord` y acciones legacy. |
| `BusinessSettings` | `tutorDisplayName`, `petDisplayName`, `appointmentDisplayName`, `clinicalRecordDisplayName` | Bajo | Son labels VetLite visibles; no migrar en este bloque. |
| `Tutor`, `Pet`, `Appointment`, `ClinicalRecord` | modelos y FK vivas | Alto | Fuera del alcance de este hito; aliases API ya cubren parte del borde HTTP. |
| `WorkSession`, `Quote`, `Sale`, `Reminder` | `tutorId`, `petId`, `appointmentId`, snapshots | Medio/alto | No son enums, pero dependen del mismo vocabulario y errores legacy. |

## 5. Backend afectado

### Custom fields

Archivos principales:

- `backend/src/custom-fields/custom-fields.service.ts`
- `backend/src/custom-fields/dto/*`

Dependencias:

- DTOs validan `CustomFieldEntityType` con `@IsEnum`.
- Swagger expone `enumName: 'CustomFieldEntityType'`.
- El service mapea `TUTOR/PET/APPOINTMENT/CLINICAL_RECORD` hacia
  `ActivityLogEntityType` equivalente.
- `validateEntityExists` consulta `prisma.tutor`, `prisma.pet`,
  `prisma.appointment`, `prisma.clinicalRecord`.

Estrategia: agregar aliases LiteCore, aceptar ambos en DTO, resolver existencia
contra las tablas actuales mientras no se renombre Prisma y escribir nuevos
valores solo cuando frontend y backfill esten listos.

### Attachments

Archivos principales:

- `backend/src/attachments/attachments.service.ts`
- `backend/src/attachments/attachments.controller.ts`
- `backend/src/attachments/dto/*`

Dependencias:

- `AttachmentEntityType.PET` se usa para foto principal.
- `/attachments/entity/:entityType/:entityId` valida enum cerrado.
- `/attachments/pets/:id/main-photo` es endpoint VetLite explicito.
- El service mapea `AttachmentEntityType` a `ActivityLogEntityType` y a
  nombres `SystemEvent`.
- `validateEntityExists` consulta modelos legacy.

Estrategia: agregar `SUBJECT` sin retirar `PET`; permitir que la galeria lea
ambos durante una ventana de compatibilidad. Mantener
`/attachments/pets/:id/main-photo` mientras UI visible siga VetLite o agregar
un alias `/attachments/subjects/:id/main-photo` que delegue al mismo flujo.

### Activity logs

Archivos principales:

- `backend/src/activity-logs/*`
- servicios de `tutors`, `pets`, `appointments`, `clinical-records`,
  `custom-fields`, `attachments`, `documents`, `quotes`, `work-sessions`

Dependencias:

- CRUD legacy escribe `ActivityLogEntityType.TUTOR`, `.PET`,
  `.APPOINTMENT`, `.CLINICAL_RECORD`.
- Acciones historicas usan `tutor.created`, `pet.created`,
  `appointment.created`, `clinical_record.created`, etc.
- Quotes registra actividad relacionada en `TUTOR` y `PET`.
- WorkSessions puede registrar actividad relacionada en `APPOINTMENT`.
- Documents registra actividad en `PET` y `CLINICAL_RECORD`.

Estrategia: para actividad nueva, decidir por bloque si escribir
`CUSTOMER/SUBJECT/BOOKING/SUBJECT_RECORD`; para historial existente, migrar
`entityType` solo si se quiere que el endpoint nuevo encuentre las filas
antiguas. Mantener `action` historica sin reescritura masiva.

### Documents

Archivos principales:

- `backend/src/documents/documents.service.ts`
- `backend/src/documents/dto/*`
- `backend/src/documents/documents.types.ts`
- `backend/src/documents/document-pdf.service.ts`
- `backend/prisma/seed.ts`

Dependencias:

- `GeneratePrescriptionInput` exige `entityType: PET`.
- `relatedEntityType` solo acepta `CLINICAL_RECORD` para receta.
- Variables de plantilla usan `pet.name`, `pet.species`, `pet.breed`,
  `tutor.fullName`, `tutor.phone`, `tutor.email`.
- Seed crea plantilla demo con variables VetLite.

Estrategia: no reescribir snapshots ni plantillas historicas. Para flujo futuro
se puede aceptar `SUBJECT` y `SUBJECT_RECORD` como aliases de entrada, resolver
contra `Pet`/`ClinicalRecord` mientras existan tablas legacy y generar snapshot
con version nueva. Las variables `pet.*` y `tutor.*` pueden mantenerse como
variables VET hasta disenar renderer multi-preset.

### Errores y eventos legacy

Codigos detectados:

- `TUTOR_NOT_FOUND`, `TUTOR_UPDATE_EMPTY`, `TUTOR_HAS_PETS`,
  `TUTOR_EMAIL_ALREADY_EXISTS`
- `PET_NOT_FOUND`, `PET_UPDATE_EMPTY`, `PET_HAS_RELATIONS`
- `APPOINTMENT_NOT_FOUND`, `APPOINTMENT_UPDATE_EMPTY`,
  `APPOINTMENT_HAS_REMINDERS`, `APPOINTMENT_INVALID_TIME_RANGE`,
  `APPOINTMENT_TIME_CONFLICT`, `APPOINTMENT_FILTER_INVALID_RANGE`
- `CLINICAL_RECORD_NOT_FOUND`, `CLINICAL_RECORD_UPDATE_EMPTY`,
  `CLINICAL_RECORD_WORK_SESSION_*`
- combinados: `QUOTE_PET_TUTOR_MISMATCH`, `SALE_PET_TUTOR_MISMATCH`,
  `REMINDER_APPOINTMENT_PET_MISMATCH`,
  `DOCUMENT_PRESCRIPTION_REQUIRES_PET`

Estrategia: no cambiar todos los codigos junto con enums. Los errores son
contrato frontend/regression. Migrarlos requiere capa de compatibilidad o
actualizacion coordinada de mensajes en `frontend/src/pages/resource-utils.tsx`.

## 6. Endpoints afectados

Ya existen aliases conservadores:

- `/customers` sobre `/tutors`
- `/subjects` sobre `/pets`
- `/bookings` sobre `/appointments`
- `/subject-records` sobre `/clinical-records`

Todavia reciben/devuelven valores legacy en varias superficies:

- `/custom-fields/definitions`
- `/custom-fields/values/:entityType/:entityId`
- `/attachments/entity/:entityType/:entityId`
- `/attachments/pets/:id/main-photo`
- `/activity/:entityType/:entityId`
- `/documents/generate`
- `/documents/entity/:entityType/:entityId`
- `/quotes` y `/sales` por `tutorId`/`petId` y actividad relacionada
- `/work-sessions/from-appointment/:appointmentId` y filtros `petId`/`tutorId`
- `/reminders` por `petId`/`appointmentId`

## 7. Frontend afectado

Archivos principales:

- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `frontend/src/pages/custom-fields-ui.tsx`
- `frontend/src/pages/DocumentsPage.tsx`
- `frontend/src/pages/QuotesPage.tsx`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/components/ActivityTimeline.tsx`
- `frontend/src/components/AttachmentGallery.tsx`

Dependencias:

- Tipos frontend de `AttachmentEntityType`, `CustomFieldEntityType`,
  `ActivityLogEntityType` y `DocumentEntityType` aun enumeran valores VetLite.
- Pantallas migradas a aliases LiteCore siguen enviando entity types legacy:
  `TUTOR`, `PET`, `APPOINTMENT`, `CLINICAL_RECORD`.
- `custom-fields-ui.tsx` lista entidades legacy y labels VetLite.
- `DocumentsPage.tsx` genera recetas con `entityType: 'PET'` y
  `relatedEntityType: 'CLINICAL_RECORD'`.
- `QuotesPage.tsx` invalida actividad `TUTOR` y `PET`.
- `resource-utils.tsx` traduce codigos de error legacy.

Estrategia: actualizar tipos frontend solo despues de que backend acepte nuevos
valores. Durante compatibilidad, los tipos deben incluir legacy y LiteCore o
usar union temporal explicita. Las pantallas visibles pueden seguir mostrando
labels VetLite desde preset.

## 8. Seed y datos demo

`backend/prisma/seed.ts` mantiene intencionalmente datos demo VetLite:

- `Tutor`, `Pet`, `Appointment`, `ClinicalRecord`, `Reminder`.
- Labels visibles: Tutor, Mascota, Cita, Ficha clinica, Recordatorio.
- Plantilla de receta con variables `pet.*` y `tutor.*`.

Estrategia: no cambiar el seed en el primer paso de enums salvo que backend ya
acepte `SUBJECT`/`SUBJECT_RECORD` para documentos o custom fields demo. Los
datos demo deben seguir viendose veterinarios por preset VET.

## 9. Datos existentes y riesgo de migracion

### Riesgo de `ALTER TYPE`

PostgreSQL permite agregar valores de enum con `ALTER TYPE ... ADD VALUE`, pero
retirar o renombrar valores es mas riesgoso y suele requerir tipo nuevo,
cast de columnas y recreacion de defaults/constraints. Por eso el primer hito
debe agregar valores, no reemplazarlos.

### Riesgo por referencias polimorficas

`entityType + entityId` no tiene FK directa. Si se migra `PET` a `SUBJECT` en
una tabla y el frontend sigue consultando `PET`, el dato parece desaparecer.
La compatibilidad debe vivir en API o en consultas duales durante la transicion.

### Historial y documentos

`ActivityLog.action`, `SystemEvent.action` y `GeneratedDocument.snapshot` son
historia. No conviene reescribir acciones antiguas como `pet.created` ni
contenido de snapshots. Para acciones futuras puede empezarse a emitir
`subject.created` u otra nomenclatura solo cuando se decida el contrato nuevo.

## 10. Estrategia recomendada por bloque

| Bloque | Estrategia recomendada |
| --- | --- |
| Prisma enums | Agregar `CUSTOMER`, `SUBJECT`, `BOOKING`, `SUBJECT_RECORD`; no retirar antiguos. |
| Custom fields | Aceptar ambos; cambiar UI/API a nuevos valores; backfill `CustomFieldDefinition` y `CustomFieldValue` coordinado; evitar duplicados por `key`. |
| Attachments | Aceptar ambos; galeria consulta legacy+nuevo; agregar alias para foto principal de subject antes de mover escrituras. |
| ActivityLog | Mantener lectura dual; migrar `entityType` si se requiere consulta por valores nuevos; no reescribir `action` historica. |
| SystemEvent | Mantener historico; nuevas acciones solo despues de contrato LiteCore; no backfill masivo obligatorio porque `entityType` es string tecnico. |
| Documents | Aceptar `SUBJECT`/`SUBJECT_RECORD` como aliases de entrada; mantener snapshots y variables VET existentes. |
| Frontend types | Incluir legacy+nuevo durante compatibilidad; despues cambiar pantallas por bloque. |
| Error codes | Mantener codigos legacy hasta migracion de servicios/DTOs; cambiar mensajes visibles por preset, no por enum. |
| Regression suite | Duplicar casos legacy+nuevo antes de retirar legacy. |

## 11. Que NO conviene tocar todavia

- No retirar `TUTOR`, `PET`, `APPOINTMENT` ni `CLINICAL_RECORD` de enums.
- No reescribir migraciones historicas.
- No renombrar tablas fisicas ni columnas en este bloque.
- No cambiar `BusinessSettings` labels VetLite.
- No reescribir `GeneratedDocument.snapshot` historico.
- No cambiar acciones historicas `tutor.*`, `pet.*`, `appointment.*`,
  `clinical_record.*`.
- No cambiar todos los codigos `*_NOT_FOUND` en el mismo hito de enums.
- No eliminar rutas legacy `/tutors`, `/pets`, `/appointments`,
  `/clinical-records`.

## 12. Pruebas necesarias para implementar despues

Minimo backend:

- `npx.cmd prisma validate`
- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run test:regression`
- `npm.cmd run test:qa`

Casos especificos a agregar o ajustar:

- Crear definicion de custom field con `SUBJECT`, leerla tambien desde flujos
  visibles VetLite si corresponde.
- Backfill de `CustomFieldDefinition` y `CustomFieldValue` con verificacion de
  unicidad y valores existentes.
- Subir/listar adjunto con `SUBJECT`; asegurar que adjuntos `PET` existentes
  siguen visibles durante compatibilidad.
- Foto principal por endpoint legacy y alias futuro.
- `GET /activity/SUBJECT/:id` encuentra actividad nueva y, si se decide,
  actividad historica migrada.
- Generar documento con `SUBJECT` y `SUBJECT_RECORD`, manteniendo receta VET y
  descarga protegida.
- `GET /documents/entity/SUBJECT/:id` no pierde documentos antiguos o define
  explicitamente que consulta ambas variantes.
- Quotes y sales siguen registrando actividad segura asociada a cliente/sujeto.
- WorkSessions desde booking/cita no pierden relacion ni actividad.
- Frontend: Tutores, Mascotas, Citas, Fichas clinicas, Custom fields,
  Documents, Activity timeline, Attachments y Quotes.

QA manual recomendado:

- Login admin.
- Crear campo personalizado para Mascota usando flujo nuevo.
- Editar valores desde Mascotas.
- Subir foto principal y abrir galeria.
- Generar receta.
- Ver historial visible de Mascota y Ficha clinica.
- Crear cita y completar atencion con ficha.
- Crear cotizacion asociada a mascota.
- Revisar responsive `390x760` sin overflow y consola sin errores.

## 13. Plan incremental sugerido

### Hito 26.6B - Aliases de enums backend

Estado: completado como primer paso seguro.

- Nueva migracion Prisma `20260630212318_add_litecore_enum_aliases` agrego
  `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD` a
  `CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y
  `DocumentEntityType`.
- La migracion solo contiene `ALTER TYPE ... ADD VALUE`; no hace backfill,
  `UPDATE`, drops ni recreacion de tablas.
- DTOs/backend aceptan legacy+nuevo mediante los enums Prisma actualizados.
- Servicios resuelven aliases contra tablas actuales: `CUSTOMER -> Tutor`,
  `SUBJECT -> Pet`, `BOOKING -> Appointment` y
  `SUBJECT_RECORD -> ClinicalRecord`.
- Attachments, activity logs y documents hacen lectura compatible por pares
  legacy/LiteCore donde aplica; custom fields permite definiciones y valores
  nuevos sin mezclar definiciones legacy.
- No cambio frontend por defecto, labels visibles VetLite, rutas principales,
  snapshots historicos ni acciones historicas.
- Regression agrega casos nuevos sin retirar legacy: custom field
  `SUBJECT`, attachment generico `SUBJECT`, activity `SUBJECT` y documento
  `SUBJECT` + `SUBJECT_RECORD`.

### Hito 26.6C - Frontend envia LiteCore por bloque

Estado: completado para custom fields de entidades principales.

- `custom-fields-ui.tsx` usa `CUSTOMER`, `SUBJECT`, `BOOKING` y
  `SUBJECT_RECORD` al crear nuevas definiciones de Tutores, Mascotas, Citas y
  Fichas clinicas, manteniendo labels VetLite.
- Las paginas principales leen valores con compatibilidad dual:
  `CUSTOMER/TUTOR`, `SUBJECT/PET`, `BOOKING/APPOINTMENT` y
  `SUBJECT_RECORD/CLINICAL_RECORD`.
- El editor agrupa el guardado por `definition.entityType`, de modo que una
  definicion legacy existente sigue guardando en su valor legacy y una nueva
  definicion LiteCore guarda en su alias nuevo. Esto evita ocultar datos antes
  del backfill.
- `SERVICE` y `REMINDER` no cambian.
- Documentos, adjuntos y activity timeline quedan fuera de este hito.

### Hito 26.6D - Frontend adjuntos y activity timeline

Estado: completado para entidades principales sin backfill.

- `ActivityTimeline` de Tutores, Mascotas, Citas y Fichas clinicas consulta con
  `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`.
- `AttachmentGallery` de Mascotas consulta/sube con `SUBJECT`, mientras el
  backend lista tambien adjuntos legacy `PET`.
- `PetResponse.primaryPhoto` revisa fotos principales `PET` y `SUBJECT`.
- Marcar una foto principal desmarca primarias del par compatible para evitar
  duplicidad tecnica entre legacy y LiteCore.
- El bloqueo de borrado de mascota cuenta adjuntos `PET` y `SUBJECT`.
- No se tocaron documentos/PDF, Prisma, migraciones, labels visibles ni rutas
  visibles.

### Hito 26.6E - Documentos/PDF usando entity types LiteCore

- `DocumentsPage.tsx` genera recetas nuevas con `SUBJECT` y relaciona ficha
  clinica con `SUBJECT_RECORD`, manteniendo labels VetLite visibles.
- `listGeneratedDocuments` se consulta por `SUBJECT`; backend conserva
  `compatibleEntityTypes` para que documentos legacy `PET` sigan apareciendo.
- `GeneratePrescriptionInput` del frontend acepta legacy+nuevo:
  `PET/SUBJECT` y `CLINICAL_RECORD/SUBJECT_RECORD`.
- Activity logs nuevos de documentos usan `SUBJECT` y `SUBJECT_RECORD` cuando
  el input es LiteCore.
- No se hizo backfill, no se reescribieron snapshots historicos y no se tocaron
  Prisma, migraciones, ventas, pagos ni caja.

### Hito 26.6F - Preflight de backfill controlado

Estado: completado como diagnostico de solo lectura.

- Documento central:
  `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`.
- Script reusable:
  `backend/scripts/litecore-enum-backfill-preflight.ts`.
- Comando:
  `npm.cmd run preflight:litecore-enum-backfill` desde `backend/`.
- Resultado local 2026-07-01:
  - `CustomFieldDefinition`: 1 legacy `PET`, sin colision `PET -> SUBJECT`.
  - `CustomFieldValue`: 1 legacy `PET`, sin duplicado post-mapeo.
  - `Attachment`: 0 legacy; sin conflicto de foto primaria `PET/SUBJECT`.
  - `GeneratedDocument`: 0 legacy en `entityType` y `relatedEntityType`.
  - `ActivityLog`: 152 filas legacy en `entityType`.
- Recomendacion: backfill futuro transaccional para custom fields si el
  preflight sigue limpio; `Attachment`/`GeneratedDocument` solo si aparecen
  datos legacy; `ActivityLog.entityType` es opcional para consulta y
  `ActivityLog.action` no debe reescribirse.
- No se hizo backfill, no se crearon migraciones y no se modificaron datos.

### Hito 26.6G - Backfill controlado de enums LiteCore

Estado: completado en datos locales.

- Script agregado:
  `backend/scripts/litecore-enum-backfill.ts`.
- Comando agregado:
  `npm.cmd run backfill:litecore-enum`.
- El script corre dry-run por defecto y exige `--apply` para mutar.
- Antes de aplicar valida colisiones de `CustomFieldDefinition`, duplicados de
  `CustomFieldValue` y conflictos de foto primaria `PET/SUBJECT`.
- El apply corre dentro de una transaccion `Serializable`.
- Resultado local 2026-07-01:
  - `CustomFieldDefinition`: 1 fila `PET -> SUBJECT`.
  - `CustomFieldValue`: 1 fila `PET -> SUBJECT`.
  - `Attachment`: 0 filas legacy.
  - `GeneratedDocument.entityType`: 0 filas legacy.
  - `GeneratedDocument.relatedEntityType`: 0 filas legacy.
  - `ActivityLog`: 152 filas migradas hacia
    `CUSTOMER/SUBJECT/BOOKING/SUBJECT_RECORD`.
- Postflight: 0 legacy en todas las columnas migradas.
- No se tocaron `GeneratedDocument.snapshot`, `ActivityLog.action`,
  `ActivityLog.title`, `ActivityLog.description`, `ActivityLog.metadata` ni
  `SystemEvent`.

### Hito 26.6H - Retiro de legacy

Estado: completado en la tarjeta 10 (`docs/tasks/10-enums-litecore-unicos.md`).

- Migracion `20261021120000_drop_legacy_entity_type_values`: recrea
  `CustomFieldEntityType`, `AttachmentEntityType`, `DocumentEntityType` y
  `ActivityLogEntityType` sin `TUTOR`, `PET`, `APPOINTMENT` ni
  `CLINICAL_RECORD`. La conversion de columnas mapea cualquier fila legacy
  restante a su par LiteCore, por lo que incluye el backfill; si un par choca
  con un indice unico, la migracion falla completa.
- Backend y frontend usan solo valores LiteCore; se retiraron las consultas
  duales (`compatibleEntityTypes`) y las opciones "(legacy)" del selector de
  campos personalizados. Un valor legacy enviado a la API responde
  `400 VALIDATION_ERROR` (regresion `ENUM-001`).
- `preflight:litecore-enum-backfill` y `backfill:litecore-enum` comparan como
  texto (`backend/scripts/litecore-enum-legacy-sql.ts`) y funcionan antes y
  despues de la migracion.
- Sin cambios: acciones historicas (`pet.created`, etc.), `SystemEvent`,
  snapshots de documentos, codigos de error (`PET_NOT_FOUND`, etc.), rutas
  `/tutors`, `/pets`, `/appointments`, `/clinical-records` y modelos Prisma.
