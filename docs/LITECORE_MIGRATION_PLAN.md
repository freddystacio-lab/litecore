# LiteCore Migration Plan

## 1. Resumen ejecutivo

Este documento define el plan tecnico para migrar gradualmente los nombres
internos y parte de la estructura VetLite hacia una base LiteCore mas generica.
La migracion apunta a que el core reusable use conceptos como `Customer`,
`Subject`, `Booking` y `SubjectRecord`, mientras VetLite se mantiene como el
primer preset vertical `VET`.

Se migrara:

- nombres internos de dominio en Prisma, backend, DTOs, Swagger, frontend y
  regression suite;
- rutas API principales cuando corresponda;
- enums transversales de entidad usados por custom fields, adjuntos,
  documentos y actividad;
- labels, navegacion y configuracion de preset para que la UI siga mostrando
  lenguaje veterinario.

No se migrara todavia en el primer bloque:

- multi-tenant real;
- superadmin SaaS;
- planes comerciales;
- pagos/caja frontend;
- cambios de stack;
- nuevas features funcionales no relacionadas con naming;
- privacidad legal completa;
- migraciones destructivas o reescritura de migraciones historicas.

La migracion debe hacerse por bloques porque `Tutor`, `Pet`, `Appointment` y
`ClinicalRecord` estan conectados a relaciones fuertes, enums polimorficos,
auditoria, documentos, custom fields, adjuntos, WorkSessions, cotizaciones,
ventas, tests y pantallas. Cambiar todo a la vez aumentaria el riesgo de perder
trazabilidad o romper flujos ya cubiertos por QA.

VetLite se preserva como preset VET mediante una capa de configuracion de
labels/modulos. Los usuarios finales deben seguir viendo Tutor, Mascota, Cita,
Atencion, Ficha clinica, Servicio, Producto, Cotizacion, Venta y Recordatorio,
aunque el codigo interno avance hacia nombres LiteCore.

## 2. Matriz de renombres principales

| Nombre actual | Nombre LiteCore | Label VetLite | Prisma model/table | Backend module | Frontend page | API route actual | API route futura recomendada | Riesgo | Estrategia |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tutor | Customer | Tutor | `Tutor` / `"Tutor"` | `tutors` | `TutorsPage` | `/tutors` | `/customers` | Alto | Migrar primero. Mantener tabla fisica al inicio con `@@map` y exponer alias temporal o migrar directo si regression suite y frontend se actualizan en el mismo bloque. |
| Pet | Subject | Mascota | `Pet` / `"Pet"` | `pets` | `PetsPage` | `/pets` | `/subjects` | Alto | Migrar despues de Customer. Mantener campos veterinarios como parte del preset VET o del primer subject profile, sin forzar que LiteCore requiera especie/raza/peso. |
| Appointment | Booking | Cita | `Appointment` / `"Appointment"` | `appointments` | `AppointmentsPage` | `/appointments` | `/bookings` | Alto | Migrar despues de Subject. Revisar agenda, FullCalendar, WorkSession desde cita, reminders y modulo `agenda`. |
| ClinicalRecord | SubjectRecord | Ficha clinica | `ClinicalRecord` / `"ClinicalRecord"` | `clinical-records` | `ClinicalRecordsPage` | `/clinical-records` | `/subject-records` | Muy alto | Migrar despues de Booking. Mantener reglas de sensibilidad clinica VET y cierre de WorkSession; no diluir privacidad bajo nombre generico. |
| Reminder | Reminder o FollowUp | Recordatorio | `Reminder` / `"Reminder"` | `reminders` | `RemindersPage` | `/reminders` | `/reminders` o `/follow-ups` | Medio | Mantener `Reminder` por ahora. Evaluar `FollowUp` solo si una segunda vertical lo exige. |
| WorkSession | WorkSession | Atencion | `WorkSession` / `"WorkSession"` | `work-sessions` | `WorkSessionsPage` | `/work-sessions` | `/work-sessions` | Medio | Mantener. Solo adaptar nombres de relaciones `customerId`, `subjectId` cuando Customer/Subject existan. |
| Service | Service | Servicio | `Service` / `"Service"` | `services` | `ServicesPage` | `/services` | `/services` | Bajo | Mantener. |
| Product | Product | Producto | `Product` / `"Product"` | `products`, `inventory` | `ProductsInventoryPage` | `/products`, `/inventory` | `/products`, `/inventory` | Bajo | Mantener. |
| Quote | Quote | Cotizacion | `Quote` / `"Quote"` | `quotes` | `QuotesPage` | `/quotes` | `/quotes` | Medio | Mantener entidad, pero renombrar campos `tutorId`/`petId` a `customerId`/`subjectId` por etapa. |
| Sale | Sale | Venta | `Sale` / `"Sale"` | `sales` | futura | `/sales` | `/sales` | Medio | Mantener entidad, pero renombrar campos `tutorId`/`petId` a `customerId`/`subjectId` por etapa. |

## 3. Impacto Prisma

Modelos a renombrar conceptualmente:

- `Tutor -> Customer`;
- `Pet -> Subject`;
- `Appointment -> Booking`;
- `ClinicalRecord -> SubjectRecord`.

Modelos a mantener:

- `Reminder` por ahora;
- `WorkSession`;
- `Service`;
- `Product`, `ProductCategory`, `Supplier`, `InventoryMovement`;
- `Quote`, `QuoteItem`;
- `Sale`, `SaleItem`;
- `BusinessSettings`, `CustomFieldDefinition`, `CustomFieldValue`,
  `Attachment`, `ActivityLog`, `GeneratedDocument`, `SystemEvent`, `User`.

Relaciones afectadas:

- `Pet.tutorId` y `Tutor.pets` deben evolucionar a `Subject.customerId` y
  `Customer.subjects`.
- `Appointment.petId` debe evolucionar a `Booking.subjectId`.
- `WorkSession.petId` y `WorkSession.tutorId` deben evolucionar a
  `subjectId` y `customerId`, manteniendo snapshots.
- `ClinicalRecord.petId` debe evolucionar a `SubjectRecord.subjectId`.
- `Reminder.petId` y `Reminder.appointmentId` deben evolucionar a
  `subjectId` y `bookingId` si se migra Booking.
- `Quote.tutorId`, `Quote.petId`, snapshots `customerNameSnapshot` y
  `subjectNameSnapshot` deben quedar coherentes.
- `Sale.tutorId`, `Sale.petId`, snapshots y conversiones desde Quote o
  WorkSession deben quedar coherentes.
- Relaciones de `GeneratedDocument`, `Attachment`, `ActivityLog` y
  `CustomFieldValue` dependen de enums de entidad, no de FK directas.

Indices y constraints:

- `Tutor.email @unique` pasa a `Customer.email @unique`.
- `Appointment.appointmentId` unico en `WorkSession` se mantiene si Booking se
  mapea a la tabla fisica antigua.
- Indices de `WorkSession` sobre `petId`, `tutorId`, `professionalId` deben
  evolucionar a nombres genericos en schema y eventualmente en SQL.
- Indices de `Quote` y `Sale` sobre `tutorId`/`petId` deben evolucionar a
  `customerId`/`subjectId`.
- `ClinicalRecord.workSessionId @unique` se mantiene y debe seguir protegiendo
  una ficha principal por WorkSession.
- Indices polimorficos `entityType, entityId` en `CustomFieldValue`,
  `Attachment`, `GeneratedDocument` y `ActivityLog` requieren migracion de
  valores enum antes de eliminar aliases antiguos.

Triggers:

- Triggers de `WorkSession`, `WorkSessionService`, `WorkSessionProduct` y
  `ClinicalRecord` usan tablas y columnas actuales. Cualquier rename fisico
  debe recrear o actualizar funciones/triggers PostgreSQL.
- La regression suite ya deshabilita temporalmente triggers en limpieza QA;
  esos nombres tambien deben migrarse si se renombran tablas fisicas.

Enums afectados se detallan en la seccion 4.

Seed demo:

- Debe crear `Customer`, `Subject`, `Booking` y `SubjectRecord` si el codigo
  Prisma ya fue renombrado.
- Debe seguir dejando labels VetLite en `BusinessSettings`.
- Debe conservar datos demo veterinarios, pero bajo nombres internos genericos.

Migraciones historicas:

- No se deben reescribir.
- Todo cambio debe ser una migracion incremental nueva.
- Los SQL manuales existentes, indices parciales y triggers deben permanecer
  auditables.

Decision recomendada:

1. No renombrar tablas fisicas en los primeros bloques.
2. Renombrar modelos/codigo usando `@@map` y `@map` cuando sea posible, para
   que Prisma apunte a las tablas/columnas fisicas existentes.
3. Migrar enums y datos polimorficos con aliases temporales.
4. Renombrar rutas/frontend despues de que backend y regression suite esten
   verdes.
5. Evaluar `ALTER TABLE RENAME` y renombres fisicos de columnas solo en una
   fase final, cuando los nombres genericos ya lleven al menos un ciclo de QA
   completo sin regresiones.

Para MVP/local, una migracion directa de rutas y frontend puede ser aceptable
si se ejecuta dentro de un bloque cerrado y `npm.cmd run test:regression`,
`npm.cmd run test:qa`, lint/build frontend y QA manual quedan verdes. Aun asi,
la recomendacion para tablas fisicas es mantenerlas al inicio para reducir el
riesgo de triggers, constraints y datos locales.

## 4. Enums afectados

| Enum | Valores actuales relevantes | Valores LiteCore sugeridos | Estrategia |
| --- | --- | --- | --- |
| `CustomFieldEntityType` | `TUTOR`, `PET`, `APPOINTMENT`, `CLINICAL_RECORD`, `SERVICE`, `REMINDER` | `CUSTOMER`, `SUBJECT`, `BOOKING`, `SUBJECT_RECORD`, `SERVICE`, `REMINDER` | Agregar nuevos valores, aceptar ambos temporalmente, migrar filas, actualizar validaciones y UI, luego retirar antiguos en fase final. |
| `AttachmentEntityType` | `TUTOR`, `PET`, `APPOINTMENT`, `CLINICAL_RECORD`, `REMINDER`, `WORK_SESSION` | `CUSTOMER`, `SUBJECT`, `BOOKING`, `SUBJECT_RECORD`, `REMINDER`, `WORK_SESSION` | Igual que custom fields. Mantener `DOCUMENT_TEMPLATE`, `PRESCRIPTION`, `CONSENT`, `EXAM`, `DOCUMENT`. |
| `ActivityLogEntityType` | `TUTOR`, `PET`, `APPOINTMENT`, `CLINICAL_RECORD`, `REMINDER`, `WORK_SESSION`, `QUOTE`, `PRODUCT`, `SALE` | `CUSTOMER`, `SUBJECT`, `BOOKING`, `SUBJECT_RECORD`, `REMINDER`, `WORK_SESSION`, `QUOTE`, `PRODUCT`, `SALE` | Migrar datos y allowlists visibles. Revisar que frontend incluya todos los valores vigentes. |
| `DocumentEntityType` | `TUTOR`, `PET`, `APPOINTMENT`, `CLINICAL_RECORD`, `REMINDER`, `WORK_SESSION`, `QUOTE` | `CUSTOMER`, `SUBJECT`, `BOOKING`, `SUBJECT_RECORD`, `REMINDER`, `WORK_SESSION`, `QUOTE` | Prescriptions VET deben seguir exigiendo Subject/Pet con reglas VET. |
| `SaleSourceType` | `DIRECT`, `QUOTE`, `WORK_SESSION` | Sin cambio | No usa Tutor/Pet/Appointment. |
| `SaleItemSourceType` | `DIRECT`, `QUOTE_ITEM`, `WORK_SESSION_SERVICE`, `WORK_SESSION_PRODUCT` | Sin cambio | No requiere renombre porque WorkSession, Quote, Service y Product se mantienen. |
| `InventoryMovementSourceType` | `SALE`, `SALE_ITEM`, `WORK_SESSION`, `QUOTE`, `MANUAL`, `ADJUSTMENT` | Sin cambio | No requiere renombre. |
| `PetSex` | `UNKNOWN`, `FEMALE`, `MALE` | Mantener solo si Subject VET lo necesita | Si `Subject` sera multi-rubro, mover campos animales a perfil VET o mantenerlos como columnas VET heredadas hasta una segunda vertical. |
| `AppointmentStatus` | `SCHEDULED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW` | Mantener para `BookingStatus` | Renombrar enum solo si se migra `Appointment -> Booking`. |

Estrategia de datos para enums:

1. Agregar valores nuevos como aliases funcionales.
2. Actualizar servicios para leer antiguos y escribir nuevos.
3. Ejecutar script/migracion de datos para convertir filas existentes:
   `TUTOR -> CUSTOMER`, `PET -> SUBJECT`, `APPOINTMENT -> BOOKING`,
   `CLINICAL_RECORD -> SUBJECT_RECORD`.
4. Actualizar DTOs, Swagger y frontend para enviar valores nuevos.
5. Mantener lectura de valores antiguos por un hito.
6. Eliminar aliases antiguos solo despues de QA global y respaldo.

## 5. Impacto backend

| Modulo actual | Modulo futuro | Controller | Service | DTOs | Errores/codigos | Eventos SystemEvent/ActivityLog | Swagger | Dependencias cruzadas | Prioridad |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `tutors` | `customers` | `TutorsController -> CustomersController` | `TutorsService -> CustomersService` | `CreateTutorDto`, `UpdateTutorDto`, responses, params, query | `TUTOR_* -> CUSTOMER_*` | `tutor.*`, `ActivityLogEntityType.TUTOR` | tags/schemas a Customer | Pets, Quotes, Sales, WorkSessions | Alta |
| `pets` | `subjects` | `PetsController -> SubjectsController` | `PetsService -> SubjectsService` | `Pet*Dto -> Subject*Dto` | `PET_* -> SUBJECT_*` | `pet.*`, `ActivityLogEntityType.PET` | tags/schemas a Subject | Tutors/Customers, Appointments, ClinicalRecords, Reminders, Attachments, Documents | Alta |
| `appointments` | `bookings` | `AppointmentsController -> BookingsController` | `AppointmentsService -> BookingsService` | `Appointment*Dto -> Booking*Dto` | `APPOINTMENT_* -> BOOKING_*` | `appointment.*` | tags/schemas a Booking | Subjects, Reminders, WorkSessions, agenda flag | Alta |
| `clinical-records` | `subject-records` | `ClinicalRecordsController -> SubjectRecordsController` | `ClinicalRecordsService -> SubjectRecordsService` | `ClinicalRecord*Dto -> SubjectRecord*Dto` | `CLINICAL_RECORD_* -> SUBJECT_RECORD_*` | `clinical_record.*` | tags/schemas a SubjectRecord | Subjects, WorkSessions, Documents, privacy rules | Muy alta |
| `work-sessions` | `work-sessions` | Mantener | Mantener | Renombrar referencias `pet/tutor/appointment/clinicalRecord` en DTOs cuando existan los modelos nuevos | Mantener `WORK_SESSION_*`, adaptar mensajes relacionales | `work_session.*` se mantiene | Actualizar schemas relacionales | Bookings, Subjects, Customers, SubjectRecords, Products, Sales | Alta |
| `reminders` | `reminders` | Mantener por ahora | Mantener | Renombrar FK DTOs si Booking/Subject cambia | Mantener `REMINDER_*`; adaptar `PET_NOT_FOUND`/`APPOINTMENT_NOT_FOUND` | `reminder.*` se mantiene | Actualizar descripciones | Subjects, Bookings, WorkSessions | Media |
| `custom-fields` | `custom-fields` | Mantener | Mantener | Entity param/query enum | `CUSTOM_FIELD_*` se mantiene | `custom_field*`, entityType nuevo | enumName actualizado | Todos los entityType migrados | Alta |
| `attachments` | `attachments` | Mantener, revisar `pets/:id/main-photo` | Mantener | Entity param enum, `PetPhotoParamDto` futuro `SubjectPhotoParamDto` o endpoint VET | `ATTACHMENT_*`, `PET_*` | `attachment.*`, entityType nuevo | enumName actualizado | Subjects, documents, storage | Alta |
| `activity-logs` | `activity-logs` | Mantener | Mantener | Entity param enum | `ACTIVITY_*` si existe | valores entityType nuevos | enumName actualizado | UI allowlist | Alta |
| `documents` | `documents` | Mantener | Mantener | `DocumentEntityType`, prescription DTO | `DOCUMENT_PRESCRIPTION_REQUIRES_PET` -> `..._SUBJECT` o mantener mensaje VET visible | `document.*`, `quote.document_generated` | enumName actualizado | Subjects, SubjectRecords, Quotes, Attachments | Alta |
| `quotes` | `quotes` | Mantener | Mantener | Renombrar `tutorId/petId` a `customerId/subjectId`; snapshots ya son genericos parcialmente | `QUOTE_PET_*`, `TUTOR_NOT_FOUND`, etc. | `quote.*`, related entity logs | Swagger payloads | Customers, Subjects, WorkSessions, Products, Sales | Media |
| `sales` | `sales` | Mantener | Mantener | Renombrar `tutorId/petId` a `customerId/subjectId` | `SALE_*`, relacionales | `sale.*`, `inventory.sale_*` | Swagger payloads | Customers, Subjects, Quotes, WorkSessions, Products | Media |

## 6. Rutas API

Rutas actuales a migrar:

- `/tutors -> /customers`;
- `/pets -> /subjects`;
- `/appointments -> /bookings`;
- `/clinical-records -> /subject-records`.

Rutas que se mantienen:

- `/work-sessions`;
- `/reminders` por ahora;
- `/services`;
- `/products`;
- `/inventory`;
- `/quotes`;
- `/sales`;
- `/custom-fields`;
- `/attachments`;
- `/activity`;
- `/documents`.

Opciones:

| Opcion | Ventaja | Costo | Recomendacion |
| --- | --- | --- | --- |
| Romper rutas y actualizar frontend en el mismo hito | Contrato limpio rapido para MVP/local | Riesgo de clientes externos y QA mas grande | Aceptable solo si no hay consumidores externos y regression suite cubre los flujos. |
| Mantener aliases temporales | Menor riesgo y permite migracion por capas | Doble Swagger, doble test, mas codigo puente | Recomendado si se quiere separar backend y frontend por bloques. |
| Versionar API | Contrato formal para clientes externos | Sobrecosto para MVP local | No recomendado todavia. |

Recomendacion esperada para este proyecto:

- En MVP/local, se puede migrar directo si el bloque incluye backend,
  frontend, Swagger y regression suite en verde.
- Para mayor seguridad, implementar aliases temporales por un hito:
  controllers futuros en `/customers` y endpoints antiguos `/tutors` delegando
  al mismo service, con deprecacion documentada.
- No mantener aliases por tiempo indefinido; retirar despues de QA global
  LiteCore.

## 7. Impacto frontend

Paginas actuales:

- `TutorsPage.tsx -> CustomersPage.tsx`;
- `PetsPage.tsx -> SubjectsPage.tsx`;
- `AppointmentsPage.tsx -> BookingsPage.tsx`;
- `ClinicalRecordsPage.tsx -> SubjectRecordsPage.tsx`;
- `RemindersPage.tsx` se mantiene;
- `WorkSessionsPage.tsx` se mantiene;
- `QuotesPage.tsx`, `ProductsInventoryPage.tsx`, `DocumentsPage.tsx`,
  `CustomFieldsPage.tsx` requieren actualizacion de tipos/labels.

Impactos concretos:

- `App.tsx`: rutas nuevas y posibles aliases frontend.
- `navigation-registry.ts`: ids internos a `customers`, `subjects`,
  `bookings`, `subject-records`, pero labels visibles desde preset VET.
- `vetlite-api.ts`: tipos `Tutor`, `Pet`, `Appointment`, `ClinicalRecord` y
  funciones API deben migrar a `Customer`, `Subject`, `Booking`,
  `SubjectRecord`.
- Formularios: labels visibles se mantienen VetLite; nombres de campos
  tecnicos pueden cambiar.
- Custom fields: cambiar entity types enviados desde UI.
- Activity timeline: cambiar entity types y allowlists visibles.
- Attachments/gallery: cambiar `PET` a `SUBJECT` o mantener endpoint VET
  especifico para foto principal mientras exista preset VET.
- Documents: receta veterinaria debe seguir visible como flujo VetLite, aunque
  internamente apunte a `SUBJECT` y `SUBJECT_RECORD`.
- Work sessions: detalle debe seguir mostrando Atenciones, Mascota y Tutor en
  VetLite, aunque types internos pasen a Subject/Customer.
- Quotes/Sales: filtros y DTOs deben evolucionar de `tutorId/petId` a
  `customerId/subjectId`; snapshots visibles ya usan `customerNameSnapshot` y
  `subjectNameSnapshot`.

Nombres futuros:

- `CustomersPage`;
- `SubjectsPage`;
- `BookingsPage`;
- `SubjectRecordsPage`.

La UI visible debe seguir mostrando labels VetLite. No se deben mostrar
`Subject`, `Booking` o `SubjectRecord` al usuario veterinario salvo en
documentacion tecnica o codigo.

## 8. Preset/config

El preset VET debe vivir inicialmente como configuracion versionada en el
frontend/backend, no como tabla dinamica completa.

Formato recomendado inicial:

- archivo TypeScript o JSON versionado, por ejemplo
  `frontend/src/config/presets/vet.ts` y/o `backend/src/presets/vet.ts`;
- estructura con `id: 'VET'`, labels singulares/plurales, modulos activos,
  orden de navegacion sugerido, defaults de custom fields y flags de renderer.

Conexion con `BusinessSettings`:

- `BusinessSettings` mantiene overrides editables del negocio: nombre,
  contacto, moneda, zona horaria, colores, labels y modulos.
- El preset entrega defaults.
- `BusinessSettings` gana o deriva un `presetId` futuro, recomendado `VET`.
- La respuesta `GET /business-settings` puede resolver labels finales como:
  preset defaults + overrides guardados.

Impacto en navegacion:

- `navigation-registry.ts` debe usar ids LiteCore (`customers`, `subjects`,
  `bookings`, `subject-records`) y labels desde preset/settings.
- Modulos activos deben venir desde preset defaults y flags editables.
- Backend guards siguen siendo la fuente de verdad; ocultar navegacion no es
  seguridad.

Recomendacion:

1. Empezar con configuracion TypeScript/JSON versionada.
2. Usarla para labels, plurales, modulos activos y navigation registry.
3. Permitir edicion parcial via `BusinessSettings`.
4. No convertir presets en un motor dinamico de entidades antes de una segunda
   vertical real.

## 9. Regression suite y QA

Tests que se romperan:

- rutas Swagger esperadas en `FND-003`;
- casos CRUD que usan `/tutors`, `/pets`, `/appointments`,
  `/clinical-records`;
- tests de custom fields con `TUTOR`, `PET`, `APPOINTMENT`,
  `CLINICAL_RECORD`;
- tests de attachments y documentos con `PET` y `CLINICAL_RECORD`;
- tests de activity logs con entity types antiguos;
- tests de WorkSession que esperan `petId`, `tutorId`, `appointmentId` o
  `clinicalRecordId`;
- tests de quotes/sales que usan `tutorId` y `petId`.

Nombres que deben cambiar:

- test IDs pueden mantenerse, pero titulos y expected deben decir
  Customer/Subject/Booking/SubjectRecord internamente.
- Datos demo pueden seguir llamandose VetLite, con nombres de mascotas y
  tutores visibles.
- Errores esperados deben migrar de `TUTOR_*`, `PET_*`, `APPOINTMENT_*`,
  `CLINICAL_RECORD_*` a codigos LiteCore cuando el backend cambie.

Flujos que deben seguir funcionando:

- Auth/login/logout/reset/rate limit;
- business settings y labels VetLite;
- CRUD de clientes/tutores;
- CRUD de sujetos/mascotas;
- agenda/citas;
- inicio de WorkSession directo y desde Booking/Cita;
- servicios y productos usados en WorkSession;
- cierre con SubjectRecord/Ficha clinica;
- recordatorios;
- custom fields;
- attachments y foto principal;
- documentos/receta;
- quotes con servicios/productos/manuales;
- sales backend sin doble descuento;
- inventario e historial.

Excel QA:

- actualizar hoja de Hito 26 o crear hoja `Hito 26 LiteCore Migration`;
- cambiar precondiciones y rutas esperadas;
- mantener casos VetLite visibles con labels veterinarios;
- agregar casos de compatibilidad temporal si se implementan aliases.

Smoke tests obligatorios post migracion:

- Swagger contiene rutas nuevas y, si aplica, aliases antiguos documentados.
- Login admin y navegacion principal.
- Crear Customer visible como Tutor.
- Crear Subject visible como Mascota y asociarlo al Customer/Tutor.
- Crear Booking visible como Cita.
- Iniciar WorkSession desde Booking y directa.
- Completar WorkSession con SubjectRecord visible como Ficha clinica.
- Agregar custom field a Subject.
- Subir foto principal de Subject/Mascota.
- Generar documento/receta para Subject.
- Crear quote con Subject/Customer.
- Crear sale desde quote y desde WorkSession.
- Ver activity timeline y attachments con entity types nuevos.

## 10. Estrategia de migracion por hitos

Orden recomendado:

### Hito 26.4A: preset VET y registry de labels/navegacion

Estado: completado.

- Preset backend versionado agregado en `backend/src/presets/` con `VET` y
  labels singulares/plurales.
- `BusinessSettings` integra el preset de forma derivada: `labels` historicos
  siguen igual y `GET /business-settings` agrega `presetId: "VET"` y
  `resolvedLabels` retrocompatibles.
- No se agrego `presetId` a Prisma ni a DB; queda como paso futuro cuando se
  permita migracion.
- Preset frontend agregado en `frontend/src/config/presets.ts`.
- `useBusinessLabels` mantiene los labels antiguos para pantallas existentes y
  expone labels LiteCore completos para navegacion.
- `navigation-registry.ts` usa ids internos futuros `customers`, `subjects`,
  `bookings` y `subject-records`, manteniendo paths actuales `/tutors`,
  `/pets`, `/appointments` y `/clinical-records`.
- No se tocaron tablas, migraciones, rutas API, DTOs ni modulos backend
  principales.
- Criterio: UI sigue igual para usuario VetLite y el siguiente bloque
  `Tutor -> Customer` puede empezar sobre una capa de labels ya preparada.

### Hito 26.4B: `Tutor -> Customer` backend

Estado: completado como alias conservador.

- Se agrego modulo backend `customers` y ruta `/customers`.
- `/customers` reutiliza `TutorsService`, DTOs heredados y la tabla fisica
  `Tutor`; no se renombraron modelos Prisma, columnas, errores ni eventos.
- `/tutors` sigue funcionando igual y queda como contrato vigente para el
  frontend VetLite.
- Swagger documenta el alias LiteCore, y la regression suite valida crear,
  buscar, editar y borrar por `/customers` sin romper lectura por `/tutors`.
- WorkSession, Quote y Sale mantienen campos `tutorId` por ahora; su renombre a
  `customerId` queda para una fase posterior con migracion controlada.

### Hito 26.4C: `Pet -> Subject` backend

Estado: completado como alias conservador.

- Se agrego modulo backend `subjects` y ruta `/subjects`.
- `/subjects` reutiliza `PetsService`, DTOs alias y la tabla fisica `Pet`; no
  se renombraron modelos Prisma, columnas, errores, eventos ni enums
  transversales.
- `/pets` sigue funcionando igual y queda como contrato vigente para el
  frontend VetLite.
- `customerId` se acepta como alias temporal de `tutorId` en creacion y
  edicion; si ambos valores vienen juntos y no coinciden, se rechaza con
  `400 VALIDATION_ERROR`.
- Swagger documenta el alias LiteCore, y la regression suite valida crear,
  buscar, editar y borrar por `/subjects` sin romper lectura por `/pets`.
- Attachments, documents, WorkSessions, quotes, sales y custom fields mantienen
  `petId`, `tutorId` y entity types actuales por ahora; su renombre queda para
  fases posteriores con migracion controlada.

### Hito 26.4D: `Appointment -> Booking` backend

Estado: completado como alias conservador.

- Se agrego modulo backend `bookings` y ruta `/bookings`.
- `/bookings` reutiliza `AppointmentsService`, DTOs alias y la tabla fisica
  `Appointment`; no se renombraron modelos Prisma, columnas, errores, eventos
  ni enums transversales.
- `/appointments` sigue funcionando igual y queda como contrato vigente para
  el frontend VetLite.
- `subjectId` se acepta como alias temporal de `petId` en creacion y edicion;
  si ambos valores vienen juntos y no coinciden, se rechaza con
  `400 VALIDATION_ERROR`.
- Swagger documenta el alias LiteCore, y la regression suite valida crear,
  buscar, editar y borrar por `/bookings` sin romper lectura por
  `/appointments`.
- WorkSessions desde cita, reminders, calendar DTOs, quotes, sales, custom
  fields y entity types actuales mantienen `appointmentId`, `petId` y
  `AppointmentStatus` por ahora; su renombre queda para fases posteriores con
  migracion controlada.

### Hito 26.4E: `ClinicalRecord -> SubjectRecord`

Estado: completado como alias conservador.

- Se agrego modulo backend `subject-records` y ruta `/subject-records`.
- `/subject-records` reutiliza `ClinicalRecordsService`, DTOs alias y la tabla
  fisica `ClinicalRecord`; no se renombraron modelos Prisma, columnas, errores,
  eventos ni enums transversales.
- `/clinical-records` sigue funcionando igual y queda como contrato vigente
  para el frontend VetLite.
- `subjectId` se acepta como alias temporal de `petId` en creacion y edicion;
  si ambos valores vienen juntos y no coinciden, se rechaza con
  `400 VALIDATION_ERROR`.
- Swagger documenta el alias LiteCore, y la regression suite valida crear,
  listar, editar y borrar por `/subject-records` sin romper lectura por
  `/clinical-records`.
- WorkSessions, documents, custom fields, attachments y entity types actuales
  mantienen `clinicalRecordId`, `petId` y `CLINICAL_RECORD` por ahora; su
  renombre queda para fases posteriores con migracion controlada.

### Hito 26.5A: frontend API/types LiteCore aliases

Estado: completado como alias conservador.

- `vetlite-api.ts` expone tipos alias `Customer`, `Subject`, `Booking` y
  `SubjectRecord` compatibles con `Tutor`, `Pet`, `Appointment` y
  `ClinicalRecord`.
- Se agregaron funciones y objetos `customersApi`, `subjectsApi`,
  `bookingsApi` y `subjectRecordsApi` que consumen `/customers`, `/subjects`,
  `/bookings` y `/subject-records`.
- Los payloads neutrales aceptan `customerId` para `Subject` y `subjectId`
  para `Booking`/`SubjectRecord`, manteniendo compatibilidad temporal con
  `tutorId` y `petId` donde el backend todavia responde con nombres legacy.
- Las funciones legacy existentes se mantienen para no romper imports.
- No se renombraron paginas, rutas frontend, labels visibles ni query keys.

### Hito 26.5B/26.5C/26.5D/26.5E: frontend paginas/rutas LiteCore gradual

Estado: iniciado y completado para `TutorsPage`, `PetsPage`,
`AppointmentsPage` y `ClinicalRecordsPage` como alias conservador.

- `TutorsPage.tsx` usa internamente `customersApi` y el tipo `Customer` para
  listar, crear, editar y eliminar contra `/customers`.
- `PetsPage.tsx` usa internamente `subjectsApi` y el tipo `Subject` para
  listar, crear, editar y eliminar contra `/subjects`.
- `AppointmentsPage.tsx` usa internamente `bookingsApi` y el tipo `Booking`
  para listar, crear, editar y eliminar contra `/bookings`; drag/drop y resize
  del calendario tambien actualizan por el alias.
- `ClinicalRecordsPage.tsx` usa internamente `subjectRecordsApi` y el tipo
  `SubjectRecord` para listar, crear, editar y eliminar contra
  `/subject-records`.
- Se mantiene la ruta visible `/tutors`, el nombre del archivo
  `TutorsPage.tsx`, los labels VetLite, formularios, validaciones, custom
  fields e historial visible con entity type `TUTOR`.
- Se mantiene la ruta visible `/pets`, el nombre del archivo `PetsPage.tsx`,
  los labels VetLite, formularios con `tutorId` compatible, selector de tutores,
  custom fields, adjuntos e historial visible con entity type `PET`.
- Se mantiene la ruta visible `/appointments`, el nombre del archivo
  `AppointmentsPage.tsx`, los labels VetLite, calendario FullCalendar,
  formularios con `petId` compatible, custom fields, historial visible con
  entity type `APPOINTMENT`, inicio de atencion desde cita y query keys
  `['appointments']`.
- Se mantiene la ruta visible `/clinical-records`, el nombre del archivo
  `ClinicalRecordsPage.tsx`, los labels VetLite, formularios con `petId`
  compatible, relaciones visibles con Mascotas, custom fields, historial
  visible con entity type `CLINICAL_RECORD` y query keys
  `['clinical-records']`.
- Las query keys siguen como `['tutors']` y `['pets']` para evitar churn de
  cache e invalidaciones durante la migracion gradual; `AppointmentsPage`
  mantiene `['appointments']` y `ClinicalRecordsPage` mantiene
  `['clinical-records']` por la misma razon.
- Renombrar archivos de pagina o rutas visibles solo si se aprueba un bloque de
  mayor QA.
- Mantener UI visible VetLite y rutas actuales mientras existan consumidores o
  pruebas que dependan de ellas.

### Hito 26.6B: aliases de enums backend

Estado: completado como aliases aditivos sin backfill.

- `CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y
  `DocumentEntityType` agregan `CUSTOMER`, `SUBJECT`, `BOOKING` y
  `SUBJECT_RECORD`.
- La migracion `20260630212318_add_litecore_enum_aliases` solo agrega valores
  enum en PostgreSQL con `ALTER TYPE ... ADD VALUE`.
- Backend acepta legacy+nuevo y resuelve aliases contra `Tutor`, `Pet`,
  `Appointment` y `ClinicalRecord`.
- No se retiraron valores legacy ni se actualizaron datos existentes.
- Frontend y labels visibles VetLite no cambian en este bloque.

### Hito 26.5: QA global de migracion LiteCore

Estado: completado en Hito 26.5G para el bloque de aliases conservadores.

- Docker/PostgreSQL real local validado con `docker compose up -d`,
  `db:check` y `prisma migrate status`.
- Regression suite completa: `135/135`.
- `test:qa`: OK, con config safety `5/5`.
- Backend/frontend lint/build: OK; frontend conserva warning Vite conocido por
  chunk mayor a 500 kB.
- QA HTTP alias/legacy con Auth/rate limit/Swagger activos: OK para
  `/customers`/`/tutors`, `/subjects`/`/pets`, `/bookings`/`/appointments` y
  `/subject-records`/`/clinical-records`, incluyendo conflicto
  `APPOINTMENT_TIME_CONFLICT`, `401`, `403` STAFF y validacion
  `subjectId`/`petId`.
- QA navegador dirigida: OK en desktop y `390x760`, sin overflow global ni
  errores de consola, y UI visible sigue VetLite.
- Documentacion final coherente y handoff creado.

Si se decide un orden mas conservador, se puede separar backend de rutas:
primero servicios internos y Prisma mapping, luego controllers/rutas, luego
frontend.

## 11. Riesgos y mitigaciones

| Riesgo | Impacto | Probabilidad | Mitigacion | Pruebas necesarias |
| --- | --- | --- | --- | --- |
| Perder datos por rename fisico de tablas/columnas | Muy alto | Media | Mantener tablas fisicas con `@@map` al inicio; respaldo antes de ALTER TABLE | Prisma validate, migrate status, seed demo, regression |
| Romper triggers de WorkSession/ClinicalRecord | Muy alto | Alta | No renombrar fisico hasta fase final; actualizar funciones SQL en migracion dedicada | Cierre/cancelacion WorkSession, bloqueo terminal, limpieza QA |
| Enums polimorficos quedan con valores antiguos | Alto | Alta | Aliases temporales, migracion de datos y validaciones duales | Custom fields, attachments, activity, documents |
| UI muestra nombres LiteCore al usuario VetLite | Alto | Media | Preset VET como fuente de labels visibles | QA navegador desktop/mobile, screenshots si aplica |
| Swagger duplica rutas o queda incoherente | Medio | Alta | Decidir alias vs ruptura y documentar deprecacion | `/api/docs-json` en regression |
| Quotes/Sales pierden relacion con cliente/sujeto | Alto | Media | Migrar campos `tutorId/petId` con mapping y pruebas de conversion | Quote create/convert, Sale from quote/work session |
| ActivityLog pierde historial existente | Alto | Media | Migrar entityType y mantener lectura legacy durante un hito | Timeline por entidad antes/despues |
| Attachments quedan huerfanos | Alto | Media | Migrar `entityType`, mantener `entityId`, revisar foto principal | Gallery y descarga de archivos |
| Documentos VET pierden validacion clinica | Alto | Media | Mantener renderer prescription bajo preset VET y reglas de SubjectRecord sensible | Generar/listar/descargar receta |
| Frontend query keys mezclan nombres antiguos/nuevos | Medio | Alta | Cambiar por bloque y limpiar invalidaciones | Navegacion, crear/editar, refresh |
| Regression suite no cubre alias temporal | Medio | Media | Agregar casos especificos si se mantienen rutas antiguas | Tests de old/new routes |

## 12. Que se descarta por ahora

No incluir en esta migracion:

- multi-tenant real;
- planes comerciales;
- superadmin SaaS;
- landing publica;
- portal cliente;
- privacidad legal completa;
- pagos/caja frontend;
- reporteria avanzada;
- cambio de stack;
- motor 100% dinamico de entidades;
- integraciones externas;
- SII/facturacion tributaria;
- permisos finos nuevos salvo que un rename los toque directamente.

## 13. Criterios de exito

Una migracion LiteCore se considera exitosa cuando:

- `npm.cmd run test:regression` queda verde;
- `npm.cmd run test:qa` queda verde;
- frontend lint/build queda verde;
- Swagger queda coherente con rutas nuevas y aliases si existen;
- UI sigue mostrando labels VetLite;
- datos demo se conservan y siguen siendo veterinarios para el preset VET;
- Excel QA queda actualizado;
- docs quedan coherentes entre README, strategy, roadmap, domain model,
  reusable systems, operational architecture, setup log y handoff;
- custom fields, attachments, activity logs y documents funcionan con entity
  types migrados;
- WorkSessions, quotes, sales e inventario mantienen trazabilidad;
- no se reescriben migraciones historicas;
- repo queda limpio despues de commits.

## 14. Diagnostico de enums transversales

Estado: completado como diagnostico en Hito 26.6A.

Documento central:

```text
docs/LITECORE_ENUM_MIGRATION_AUDIT.md
```

Hallazgo principal:

- `CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y
  `DocumentEntityType` siguen persistiendo valores VetLite:
  `TUTOR`, `PET`, `APPOINTMENT` y `CLINICAL_RECORD`.
- Las tablas afectadas son `CustomFieldDefinition`, `CustomFieldValue`,
  `Attachment`, `GeneratedDocument` y `ActivityLog`; `SystemEvent` tambien
  contiene nombres legacy como string, acciones y metadata historica.
- Backend, frontend, seed, regression suite y docs todavia dependen de esos
  valores en custom fields, adjuntos, documentos, actividad, recetas,
  mensajes de error, rutas legacy y eventos `tutor.*`, `pet.*`,
  `appointment.*` y `clinical_record.*`.

Decision recomendada:

1. No retirar valores VetLite todavia.
2. Agregar `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD` como aliases en
   una migracion incremental futura.
3. Aceptar legacy+nuevo en DTOs y frontend durante una ventana de
   compatibilidad.
4. Migrar datos polimorficos con backfill controlado y conteos antes/despues.
5. Mantener snapshots de documentos y acciones historicas sin reescritura
   masiva.
6. Retirar valores antiguos solo en un hito posterior con QA global.

## 15. Aliases backend de enums transversales

Estado: completado en Hito 26.6B.

- Prisma schema contiene aliases LiteCore y valores legacy en
  `CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y
  `DocumentEntityType`.
- La migracion aplicada es aditiva y no hace backfill.
- `custom-fields`, `attachments`, `activity-logs` y `documents` aceptan
  valores legacy y aliases nuevos.
- Regresion cubre `SUBJECT` para custom fields, attachments, activity logs y
  documents; `PET` sigue cubierto por casos legacy.

## 16. Frontend custom fields con entity types LiteCore

Estado: completado en Hito 26.6C.

- Tipos frontend de entityType transversal aceptan legacy y LiteCore durante la
  ventana de compatibilidad.
- Administracion de campos personalizados crea nuevas definiciones de entidades
  principales con `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`, pero
  sigue mostrando labels VetLite.
- Las pantallas `/tutors`, `/pets`, `/appointments` y `/clinical-records`
  consultan custom fields con pares compatibles LiteCore+legacy para no
  ocultar definiciones ni valores existentes.
- El guardado de valores se separa por `definition.entityType`: los campos
  legacy conservan `TUTOR`, `PET`, `APPOINTMENT` o `CLINICAL_RECORD`; los
  campos nuevos usan aliases LiteCore.
- `SERVICE` y `REMINDER` se mantienen sin cambios.

## 17. Frontend adjuntos y activity timeline con LiteCore

Estado: completado en Hito 26.6D.

- `ActivityTimeline` de las pantallas principales usa aliases LiteCore:
  `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`.
- `AttachmentGallery` de Mascotas usa `SUBJECT` para listar/subir adjuntos;
  adjuntos nuevos quedan con `AttachmentEntityType.SUBJECT`.
- Backend conserva compatibilidad de lectura con `PET/SUBJECT` para galeria,
  foto principal y bloqueo de borrado de mascota.
- No se hizo backfill y no se retiraron valores legacy.
- Labels VetLite y rutas visibles se conservan.

Proximos pasos historicos:

1. Hito 26.6E: documentos/PDF usando `SUBJECT` y `SUBJECT_RECORD` desde
   frontend, sin reescribir snapshots ni hacer backfill.
2. Hito 26.6F: preflight de backfill controlado, sin mutar datos.
3. Hito 26.6G: backfill controlado con conteos antes/despues, sin reescribir
   snapshots ni acciones historicas.
4. Hito 26.6H futuro: retiro de legacy solo despues de QA global y respaldo.

## 18. Frontend documentos/PDF con LiteCore

Estado: completado en Hito 26.6E.

- `GeneratePrescriptionInput` acepta `PET/SUBJECT` y
  `CLINICAL_RECORD/SUBJECT_RECORD`.
- `DocumentsPage.tsx` lista documentos por `SUBJECT`, genera recetas nuevas
  con `SUBJECT` y relaciona fichas clinicas con `SUBJECT_RECORD`.
- Backend mantiene compatibilidad de lectura `PET/SUBJECT` mediante
  `compatibleEntityTypes`, y la generacion legacy `PET/CLINICAL_RECORD` sigue
  aceptada.
- Activity logs nuevos de documentos usan `SUBJECT` y `SUBJECT_RECORD` cuando
  el input es LiteCore.
- No hay backfill, cambios Prisma, migraciones ni reescritura de snapshots
  historicos.

## 19. Preflight de backfill de enums LiteCore

Estado: completado en Hito 26.6F como diagnostico de solo lectura.

- Documento central: `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`.
- Script reusable: `backend/scripts/litecore-enum-backfill-preflight.ts`.
- Comando: `npm.cmd run preflight:litecore-enum-backfill` desde `backend/`.
- El preflight reporta conteos por tabla, colisiones
  `CustomFieldDefinition.entityType + key`, duplicados potenciales de
  `CustomFieldValue`, conflictos de foto primaria `PET/SUBJECT`, adjuntos
  legacy por categoria, archivos faltantes, documentos legacy y acciones
  legacy de `ActivityLog`.
- Resultado local 2026-07-01: 1 legacy en `CustomFieldDefinition`, 1 legacy en
  `CustomFieldValue`, 0 legacy en `Attachment`, 0 legacy en
  `GeneratedDocument.entityType`, 0 legacy en
  `GeneratedDocument.relatedEntityType` y 152 legacy en `ActivityLog`.
- Recomendacion: migrar custom fields en un hito posterior solo si el
  preflight sigue sin colisiones; mantener snapshots de documentos intactos;
  no reescribir `ActivityLog.action` ni `SystemEvent`.
- No se hizo backfill, no se crearon migraciones, no se modifico Prisma schema
  y no se tocaron datos existentes.

## 20. Backfill controlado de enums LiteCore

Estado: completado en Hito 26.6G para datos locales.

- Script central: `backend/scripts/litecore-enum-backfill.ts`.
- Comando: `npm.cmd run backfill:litecore-enum`.
- Modo default: dry-run; solo `--apply` muta datos.
- Preflight aplicado antes y dentro de la transaccion:
  - sin colisiones `CustomFieldDefinition.entityType + key`;
  - sin duplicados `CustomFieldValue.fieldDefinitionId + entityType + entityId`;
  - sin conflictos de foto primaria `PET/SUBJECT`.
- Actualizaciones locales:
  - `CustomFieldDefinition.entityType`: 1 fila.
  - `CustomFieldValue.entityType`: 1 fila.
  - `Attachment.entityType`: 0 filas.
  - `GeneratedDocument.entityType`: 0 filas.
  - `GeneratedDocument.relatedEntityType`: 0 filas.
  - `ActivityLog.entityType`: 152 filas.
- Postflight: cero legacy en todas las columnas migradas.
- No se modificaron snapshots, acciones historicas, metadata de actividad,
  `SystemEvent`, Prisma schema ni migraciones.
