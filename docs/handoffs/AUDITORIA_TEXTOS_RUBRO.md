# Auditoria de textos de rubro escritos a mano

- Tarjeta: [17](../tasks/17-auditoria-textos-rubro.md). Fecha: 2026-10-23. Base: `main` en `d3feb53`.
- Uso: insumo de la spec multi-rubro ([tarjeta 18](../tasks/18-spec-multirubro.md)). Solo lectura: no se cambio codigo.

## Como se hizo

- Un script temporal recorrio `frontend/src` y `backend/src` (sin pruebas ni `node_modules`), extrajo los textos
  visibles (literales de texto y texto JSX), descarto codigo interpolado (`${...}`, `tutor?.phone`) y busco
  vocabulario veterinario: mascota, tutor, ficha clinica, clinico, veterinaria, VetLite, vacuna, paciente,
  especie, raza, perro/gato, peso/kg, diagnostico/tratamiento.
- La categoria y la superficie salen de reglas del script y se revisaron por muestreo. Son una primera
  clasificacion: la spec de la tarjeta 18 decide el destino final de cada grupo.
- Limites conocidos: no detecta textos armados en varias lineas ni etiquetas que lleguen desde la base;
  una linea con dos palabras distintas cuenta una vez por palabra.

Categorias:

- **(a)** etiqueta del preset.
- **(b)** campo propio del rubro.
- **(c)** texto generico a reescribir neutral.
- **(d)** valido solo para VET.

Superficie: donde lo ve una persona. "Swagger" es la documentacion tecnica de la API (no la ve el cliente);
"definicion del preset" es el propio preset VET (es correcto que ahi diga Mascota).

## Resumen

- Hallazgos: **307**. Visibles para el usuario (pantalla, mensajes de la API, historial de actividad, PDF): **165**.

| Categoria | Total | Visibles |
| --- | ---: | ---: |
| (a) etiqueta del preset | 206 | 113 |
| (b) campo propio del rubro | 20 | 10 |
| (c) texto generico a reescribir neutral | 51 | 24 |
| (d) valido solo para VET | 30 | 18 |
| **Total** | **307** | **165** |

| Superficie | Hallazgos |
| --- | ---: |
| Swagger (documentacion API) | 127 |
| pantalla | 119 |
| mensaje API (error o auditoria) | 34 |
| definicion del preset | 15 |
| historial de actividad | 9 |
| PDF | 3 |

## Conteo por archivo

| Archivo | (a) | (b) | (c) | (d) | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 21 | 0 | 0 | 0 | 21 |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 13 | 6 | 1 | 1 | 21 |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 3 | 0 | 7 | 7 | 17 |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 14 | 0 | 0 | 0 | 14 |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 6 | 0 | 3 | 3 | 12 |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 10 | 0 | 1 | 0 | 11 |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 10 | 0 | 0 | 0 | 10 |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 3 | 1 | 3 | 2 | 9 |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 4 | 0 | 4 | 0 | 8 |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 0 | 4 | 0 | 4 | 8 |
| [backend/src/clinical-records/dto/update-clinical-record.dto.ts](../../backend/src/clinical-records/dto/update-clinical-record.dto.ts) | 3 | 0 | 4 | 0 | 7 |
| [frontend/src/pages/SalesPage.tsx](../../frontend/src/pages/SalesPage.tsx) | 7 | 0 | 0 | 0 | 7 |
| [frontend/src/pages/SettingsPage.tsx](../../frontend/src/pages/SettingsPage.tsx) | 7 | 0 | 0 | 0 | 7 |
| [backend/src/business-settings/dto/business-settings-response.dto.ts](../../backend/src/business-settings/dto/business-settings-response.dto.ts) | 5 | 0 | 1 | 0 | 6 |
| [backend/src/presets/vet.preset.ts](../../backend/src/presets/vet.preset.ts) | 6 | 0 | 0 | 0 | 6 |
| [frontend/src/config/presets.ts](../../frontend/src/config/presets.ts) | 6 | 0 | 0 | 0 | 6 |
| [backend/src/customers/customers.controller.ts](../../backend/src/customers/customers.controller.ts) | 5 | 0 | 0 | 0 | 5 |
| [backend/src/subjects/subjects.controller.ts](../../backend/src/subjects/subjects.controller.ts) | 4 | 0 | 1 | 0 | 5 |
| [backend/src/work-sessions/dto/complete-work-session.dto.ts](../../backend/src/work-sessions/dto/complete-work-session.dto.ts) | 1 | 0 | 4 | 0 | 5 |
| [frontend/src/pages/DocumentsPage.tsx](../../frontend/src/pages/DocumentsPage.tsx) | 5 | 0 | 0 | 0 | 5 |
| [backend/src/auth/permissions/permission.presentation.ts](../../backend/src/auth/permissions/permission.presentation.ts) | 2 | 0 | 2 | 0 | 4 |
| [backend/src/business-settings/dto/update-business-settings.dto.ts](../../backend/src/business-settings/dto/update-business-settings.dto.ts) | 3 | 0 | 1 | 0 | 4 |
| [backend/src/pets/pets.service.ts](../../backend/src/pets/pets.service.ts) | 4 | 0 | 0 | 0 | 4 |
| [backend/src/quotes/quotes.service.ts](../../backend/src/quotes/quotes.service.ts) | 3 | 0 | 1 | 0 | 4 |
| [backend/src/clinical-records/clinical-records.service.ts](../../backend/src/clinical-records/clinical-records.service.ts) | 3 | 0 | 0 | 0 | 3 |
| [backend/src/documents/dto/document-response.dto.ts](../../backend/src/documents/dto/document-response.dto.ts) | 0 | 0 | 1 | 2 | 3 |
| [backend/src/inventory/dto/inventory-response.dto.ts](../../backend/src/inventory/dto/inventory-response.dto.ts) | 0 | 3 | 0 | 0 | 3 |
| [backend/src/pets/dto/create-pet.dto.ts](../../backend/src/pets/dto/create-pet.dto.ts) | 3 | 0 | 0 | 0 | 3 |
| [backend/src/pets/dto/update-pet.dto.ts](../../backend/src/pets/dto/update-pet.dto.ts) | 3 | 0 | 0 | 0 | 3 |
| [backend/src/pets/pets.controller.ts](../../backend/src/pets/pets.controller.ts) | 3 | 0 | 0 | 0 | 3 |
| [backend/src/quotes/dto/quote-response.dto.ts](../../backend/src/quotes/dto/quote-response.dto.ts) | 0 | 1 | 2 | 0 | 3 |
| [backend/src/reminders/dto/create-reminder.dto.ts](../../backend/src/reminders/dto/create-reminder.dto.ts) | 2 | 0 | 0 | 1 | 3 |
| [backend/src/reminders/dto/update-reminder.dto.ts](../../backend/src/reminders/dto/update-reminder.dto.ts) | 2 | 0 | 0 | 1 | 3 |
| [frontend/src/config/navigation-registry.ts](../../frontend/src/config/navigation-registry.ts) | 3 | 0 | 0 | 0 | 3 |
| [frontend/src/hooks/useBusinessLabels.ts](../../frontend/src/hooks/useBusinessLabels.ts) | 3 | 0 | 0 | 0 | 3 |
| [frontend/src/pages/LoginPage.tsx](../../frontend/src/pages/LoginPage.tsx) | 0 | 0 | 2 | 1 | 3 |
| [frontend/src/pages/ProductsInventoryPage.tsx](../../frontend/src/pages/ProductsInventoryPage.tsx) | 3 | 0 | 0 | 0 | 3 |
| [frontend/src/pages/custom-fields-ui.tsx](../../frontend/src/pages/custom-fields-ui.tsx) | 3 | 0 | 0 | 0 | 3 |
| [backend/src/appointments/dto/create-appointment.dto.ts](../../backend/src/appointments/dto/create-appointment.dto.ts) | 1 | 0 | 0 | 1 | 2 |
| [backend/src/appointments/dto/update-appointment.dto.ts](../../backend/src/appointments/dto/update-appointment.dto.ts) | 1 | 0 | 0 | 1 | 2 |
| [backend/src/documents/document-pdf.service.ts](../../backend/src/documents/document-pdf.service.ts) | 1 | 0 | 0 | 1 | 2 |
| [backend/src/documents/dto/document-template-definition.dto.ts](../../backend/src/documents/dto/document-template-definition.dto.ts) | 1 | 0 | 0 | 1 | 2 |
| [backend/src/main.ts](../../backend/src/main.ts) | 0 | 0 | 1 | 1 | 2 |
| [backend/src/reminders/dto/reminder-response.dto.ts](../../backend/src/reminders/dto/reminder-response.dto.ts) | 1 | 0 | 0 | 1 | 2 |
| [backend/src/reports/dto/dashboard-response.dto.ts](../../backend/src/reports/dto/dashboard-response.dto.ts) | 0 | 2 | 0 | 0 | 2 |
| [backend/src/sales/sales.service.ts](../../backend/src/sales/sales.service.ts) | 2 | 0 | 0 | 0 | 2 |
| [backend/src/subject-records/subject-records.controller.ts](../../backend/src/subject-records/subject-records.controller.ts) | 1 | 0 | 1 | 0 | 2 |
| [backend/src/work-sessions/dto/list-work-sessions-query.dto.ts](../../backend/src/work-sessions/dto/list-work-sessions-query.dto.ts) | 2 | 0 | 0 | 0 | 2 |
| [backend/src/work-sessions/dto/start-direct-work-session.dto.ts](../../backend/src/work-sessions/dto/start-direct-work-session.dto.ts) | 2 | 0 | 0 | 0 | 2 |
| [frontend/src/components/AppLayout.tsx](../../frontend/src/components/AppLayout.tsx) | 0 | 0 | 2 | 0 | 2 |
| [frontend/src/pages/AppointmentsPage.tsx](../../frontend/src/pages/AppointmentsPage.tsx) | 2 | 0 | 0 | 0 | 2 |
| [frontend/src/pages/RemindersPage.tsx](../../frontend/src/pages/RemindersPage.tsx) | 2 | 0 | 0 | 0 | 2 |
| [frontend/src/pages/TutorsPage.tsx](../../frontend/src/pages/TutorsPage.tsx) | 2 | 0 | 0 | 0 | 2 |
| [backend/src/activity-logs/dto/activity-log-response.dto.ts](../../backend/src/activity-logs/dto/activity-log-response.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/appointments/dto/appointment-response.dto.ts](../../backend/src/appointments/dto/appointment-response.dto.ts) | 0 | 0 | 0 | 1 | 1 |
| [backend/src/attachments/attachments.service.ts](../../backend/src/attachments/attachments.service.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/attachments/dto/pet-photo-param.dto.ts](../../backend/src/attachments/dto/pet-photo-param.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/auth/dto/login-response.dto.ts](../../backend/src/auth/dto/login-response.dto.ts) | 0 | 0 | 1 | 0 | 1 |
| [backend/src/bookings/bookings.controller.ts](../../backend/src/bookings/bookings.controller.ts) | 0 | 0 | 1 | 0 | 1 |
| [backend/src/clinical-records/dto/clinical-record-id-param.dto.ts](../../backend/src/clinical-records/dto/clinical-record-id-param.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/clinical-records/dto/clinical-record-response.dto.ts](../../backend/src/clinical-records/dto/clinical-record-response.dto.ts) | 0 | 0 | 1 | 0 | 1 |
| [backend/src/custom-fields/custom-fields.service.ts](../../backend/src/custom-fields/custom-fields.service.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/documents/documents.service.ts](../../backend/src/documents/documents.service.ts) | 0 | 0 | 1 | 0 | 1 |
| [backend/src/documents/dto/create-document-template.dto.ts](../../backend/src/documents/dto/create-document-template.dto.ts) | 0 | 0 | 0 | 1 | 1 |
| [backend/src/pets/dto/list-pets-query.dto.ts](../../backend/src/pets/dto/list-pets-query.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/pets/dto/pet-id-param.dto.ts](../../backend/src/pets/dto/pet-id-param.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/pets/dto/pet-response.dto.ts](../../backend/src/pets/dto/pet-response.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/privacy-requests/dto/create-privacy-request.dto.ts](../../backend/src/privacy-requests/dto/create-privacy-request.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/privacy-requests/dto/list-privacy-requests-query.dto.ts](../../backend/src/privacy-requests/dto/list-privacy-requests-query.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/products/dto/create-product.dto.ts](../../backend/src/products/dto/create-product.dto.ts) | 0 | 1 | 0 | 0 | 1 |
| [backend/src/products/dto/product-response.dto.ts](../../backend/src/products/dto/product-response.dto.ts) | 0 | 1 | 0 | 0 | 1 |
| [backend/src/sales/dto/sale-response.dto.ts](../../backend/src/sales/dto/sale-response.dto.ts) | 0 | 1 | 0 | 0 | 1 |
| [backend/src/sales/sales.controller.ts](../../backend/src/sales/sales.controller.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/services/dto/create-service.dto.ts](../../backend/src/services/dto/create-service.dto.ts) | 0 | 0 | 1 | 0 | 1 |
| [backend/src/services/dto/service-response.dto.ts](../../backend/src/services/dto/service-response.dto.ts) | 0 | 0 | 1 | 0 | 1 |
| [backend/src/services/dto/update-service.dto.ts](../../backend/src/services/dto/update-service.dto.ts) | 0 | 0 | 1 | 0 | 1 |
| [backend/src/system-events/system-events-lifecycle.service.ts](../../backend/src/system-events/system-events-lifecycle.service.ts) | 0 | 0 | 1 | 0 | 1 |
| [backend/src/tutors/dto/list-tutors-query.dto.ts](../../backend/src/tutors/dto/list-tutors-query.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/tutors/dto/tutor-id-param.dto.ts](../../backend/src/tutors/dto/tutor-id-param.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/work-sessions/dto/cancel-work-session.dto.ts](../../backend/src/work-sessions/dto/cancel-work-session.dto.ts) | 1 | 0 | 0 | 0 | 1 |
| [backend/src/work-sessions/work-sessions.controller.ts](../../backend/src/work-sessions/work-sessions.controller.ts) | 1 | 0 | 0 | 0 | 1 |
| [frontend/src/pages/NotFoundPage.tsx](../../frontend/src/pages/NotFoundPage.tsx) | 0 | 0 | 1 | 0 | 1 |

## Supuestos de rubro en el modelo de datos

Verificados en [schema.prisma](../../backend/prisma/schema.prisma):

| Elemento | Supuesto VET | Categoria |
| --- | --- | --- |
| `Pet.species` (obligatorio) | Todo sujeto tiene especie | (b) |
| `Pet.breed` | Raza | (b) |
| `Pet.sex` + `enum PetSex` (UNKNOWN, FEMALE, MALE) | Sexo biologico del sujeto | (b) |
| `Pet.weightKg` | Peso en kg | (b) |
| `Pet.birthDate` | Edad del sujeto | (b), util en varios rubros |
| `Pet.tutorId` obligatorio | Todo sujeto pertenece a un cliente | (a) en el nombre; el vinculo es generico |
| `ClinicalRecord` (`diagnosis`, `treatment`) | Registro clinico | (d) en los campos; el registro es generico (`subjectRecord`) |
| PDF "Receta veterinaria" | Documento de receta | (d) |
| Modelos `Tutor`, `Pet`, `ClinicalRecord` y rutas `/tutors`, `/pets` | Nombres internos VET | Decision D10 (tarjeta 18) |

## Lectura para la tarjeta 18

- La mayoria (categoria a) son "Mascota", "Tutor" y "Ficha clinica" escritos a mano en pantallas y mensajes,
  aunque ya existe `resolveLiteCoreLabels` ([presets.ts](../../frontend/src/config/presets.ts)). Pasarlos a etiquetas
  es mecanico pero amplio; conviene hacerlo por pagina.
- Los mensajes de error y auditoria del backend estan en ingles y nombran `tutor`/`pet`. El frontend traduce
  algunos codigos en [resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx); la spec debe decidir si el backend
  envia codigos y el frontend arma el texto con etiquetas.
- El historial de actividad guarda titulos en espanol con vocabulario VET ("Se creo la mascota"). Son registros
  historicos: cambiar el preset no los reescribe.
- Campos (b) de `Pet`: definir si quedan como campos opcionales del preset VET o como campos personalizados.
- (d) receta veterinaria, diagnostico/tratamiento, vacunas: candidatos a modulo o plantilla solo del preset VET.
- Las 127 apariciones en Swagger no afectan al cliente; pueden quedar para el final.

## Tabla completa

| Archivo | Linea | Palabra | Cat. | Superficie | Texto |
| --- | ---: | --- | :---: | --- | --- |
| [backend/src/activity-logs/dto/activity-log-response.dto.ts](../../backend/src/activity-logs/dto/activity-log-response.dto.ts) | 53 | Mascota | a | Swagger (documentacion API) | Se creo la mascota Luna. |
| [backend/src/appointments/dto/appointment-response.dto.ts](../../backend/src/appointments/dto/appointment-response.dto.ts) | 25 | Vacuna | d | Swagger (documentacion API) | Control general y vacunas. |
| [backend/src/appointments/dto/create-appointment.dto.ts](../../backend/src/appointments/dto/create-appointment.dto.ts) | 40 | Vacuna | d | Swagger (documentacion API) | Control general y vacunas. |
| [backend/src/appointments/dto/create-appointment.dto.ts](../../backend/src/appointments/dto/create-appointment.dto.ts) | 62 | Mascota | a | Swagger (documentacion API) | Mascota asociada a la cita. |
| [backend/src/appointments/dto/update-appointment.dto.ts](../../backend/src/appointments/dto/update-appointment.dto.ts) | 43 | Vacuna | d | Swagger (documentacion API) | Control general y vacunas. |
| [backend/src/appointments/dto/update-appointment.dto.ts](../../backend/src/appointments/dto/update-appointment.dto.ts) | 65 | Mascota | a | Swagger (documentacion API) | Mascota asociada a la cita. |
| [backend/src/attachments/attachments.service.ts](../../backend/src/attachments/attachments.service.ts) | 92 | Tutor | a | mensaje API (error o auditoria) | Tutor |
| [backend/src/attachments/dto/pet-photo-param.dto.ts](../../backend/src/attachments/dto/pet-photo-param.dto.ts) | 8 | Mascota | a | Swagger (documentacion API) | Identificador interno de la mascota. |
| [backend/src/auth/dto/login-response.dto.ts](../../backend/src/auth/dto/login-response.dto.ts) | 11 | VetLite | c | Swagger (documentacion API) | Admin VetLite |
| [backend/src/auth/permissions/permission.presentation.ts](../../backend/src/auth/permissions/permission.presentation.ts) | 33 | Tutor | a | Swagger (documentacion API) | Consulta tutores o clientes registrados. |
| [backend/src/auth/permissions/permission.presentation.ts](../../backend/src/auth/permissions/permission.presentation.ts) | 51 | Mascota | a | Swagger (documentacion API) | Consulta mascotas, pacientes o sujetos atendidos. |
| [backend/src/auth/permissions/permission.presentation.ts](../../backend/src/auth/permissions/permission.presentation.ts) | 51 | Paciente | c | Swagger (documentacion API) | Consulta mascotas, pacientes o sujetos atendidos. |
| [backend/src/auth/permissions/permission.presentation.ts](../../backend/src/auth/permissions/permission.presentation.ts) | 75 | Clinico | c | Swagger (documentacion API) | Mantiene registros operativos o clinicos con metadata segura. |
| [backend/src/bookings/bookings.controller.ts](../../backend/src/bookings/bookings.controller.ts) | 100 | VetLite | c | mensaje API (error o auditoria) | LiteCore alias for an appointment record. VetLite still shows this concept as Cita. |
| [backend/src/business-settings/dto/business-settings-response.dto.ts](../../backend/src/business-settings/dto/business-settings-response.dto.ts) | 67 | Tutor | a | Swagger (documentacion API) | Tutor |
| [backend/src/business-settings/dto/business-settings-response.dto.ts](../../backend/src/business-settings/dto/business-settings-response.dto.ts) | 72 | Mascota | a | Swagger (documentacion API) | Mascota |
| [backend/src/business-settings/dto/business-settings-response.dto.ts](../../backend/src/business-settings/dto/business-settings-response.dto.ts) | 87 | Ficha clinica | a | Swagger (documentacion API) | Ficha clinica |
| [backend/src/business-settings/dto/business-settings-response.dto.ts](../../backend/src/business-settings/dto/business-settings-response.dto.ts) | 99 | Tutor | a | Swagger (documentacion API) | Tutor |
| [backend/src/business-settings/dto/business-settings-response.dto.ts](../../backend/src/business-settings/dto/business-settings-response.dto.ts) | 104 | Tutor | a | Swagger (documentacion API) | Tutores |
| [backend/src/business-settings/dto/business-settings-response.dto.ts](../../backend/src/business-settings/dto/business-settings-response.dto.ts) | 368 | VetLite | c | Swagger (documentacion API) | VetLite Demo |
| [backend/src/business-settings/dto/update-business-settings.dto.ts](../../backend/src/business-settings/dto/update-business-settings.dto.ts) | 113 | Tutor | a | Swagger (documentacion API) | Tutor |
| [backend/src/business-settings/dto/update-business-settings.dto.ts](../../backend/src/business-settings/dto/update-business-settings.dto.ts) | 124 | Mascota | a | Swagger (documentacion API) | Mascota |
| [backend/src/business-settings/dto/update-business-settings.dto.ts](../../backend/src/business-settings/dto/update-business-settings.dto.ts) | 157 | Ficha clinica | a | Swagger (documentacion API) | Ficha clinica |
| [backend/src/business-settings/dto/update-business-settings.dto.ts](../../backend/src/business-settings/dto/update-business-settings.dto.ts) | 456 | VetLite | c | Swagger (documentacion API) | VetLite Demo |
| [backend/src/clinical-records/clinical-records.service.ts](../../backend/src/clinical-records/clinical-records.service.ts) | 122 | Ficha clinica | a | historial de actividad | Se agrego una ficha clinica. |
| [backend/src/clinical-records/clinical-records.service.ts](../../backend/src/clinical-records/clinical-records.service.ts) | 206 | Ficha clinica | a | historial de actividad | Se actualizo una ficha clinica. |
| [backend/src/clinical-records/clinical-records.service.ts](../../backend/src/clinical-records/clinical-records.service.ts) | 249 | Ficha clinica | a | historial de actividad | Se elimino una ficha clinica. |
| [backend/src/clinical-records/dto/clinical-record-id-param.dto.ts](../../backend/src/clinical-records/dto/clinical-record-id-param.dto.ts) | 6 | Ficha clinica | a | Swagger (documentacion API) | Identificador interno de la ficha clinica. |
| [backend/src/clinical-records/dto/clinical-record-response.dto.ts](../../backend/src/clinical-records/dto/clinical-record-response.dto.ts) | 15 | Paciente | c | Swagger (documentacion API) | Paciente estable durante la atencion. |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 27 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 28 | Paciente | c | Swagger (documentacion API) | Paciente estable durante la atencion. |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 38 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 51 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 64 | Ficha clinica | a | Swagger (documentacion API) | Mascota asociada a la ficha clinica. |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 64 | Mascota | a | Swagger (documentacion API) | Mascota asociada a la ficha clinica. |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 90 | Ficha clinica | a | Swagger (documentacion API) | Atencion en curso asociada a esta ficha clinica principal. Debe pertenecer a la misma mascota. |
| [backend/src/clinical-records/dto/create-clinical-record.dto.ts](../../backend/src/clinical-records/dto/create-clinical-record.dto.ts) | 90 | Mascota | a | Swagger (documentacion API) | Atencion en curso asociada a esta ficha clinica principal. Debe pertenecer a la misma mascota. |
| [backend/src/clinical-records/dto/update-clinical-record.dto.ts](../../backend/src/clinical-records/dto/update-clinical-record.dto.ts) | 29 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. |
| [backend/src/clinical-records/dto/update-clinical-record.dto.ts](../../backend/src/clinical-records/dto/update-clinical-record.dto.ts) | 30 | Paciente | c | Swagger (documentacion API) | Paciente estable durante la atencion. |
| [backend/src/clinical-records/dto/update-clinical-record.dto.ts](../../backend/src/clinical-records/dto/update-clinical-record.dto.ts) | 41 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. |
| [backend/src/clinical-records/dto/update-clinical-record.dto.ts](../../backend/src/clinical-records/dto/update-clinical-record.dto.ts) | 54 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. |
| [backend/src/clinical-records/dto/update-clinical-record.dto.ts](../../backend/src/clinical-records/dto/update-clinical-record.dto.ts) | 67 | Ficha clinica | a | Swagger (documentacion API) | Mascota asociada a la ficha clinica. |
| [backend/src/clinical-records/dto/update-clinical-record.dto.ts](../../backend/src/clinical-records/dto/update-clinical-record.dto.ts) | 67 | Mascota | a | Swagger (documentacion API) | Mascota asociada a la ficha clinica. |
| [backend/src/clinical-records/dto/update-clinical-record.dto.ts](../../backend/src/clinical-records/dto/update-clinical-record.dto.ts) | 93 | Ficha clinica | a | Swagger (documentacion API) | Atencion en curso asociada a esta ficha clinica principal. Usar null para desvincular solo mientras la atencion sigue en curso. |
| [backend/src/custom-fields/custom-fields.service.ts](../../backend/src/custom-fields/custom-fields.service.ts) | 48 | Tutor | a | mensaje API (error o auditoria) | Tutor |
| [backend/src/customers/customers.controller.ts](../../backend/src/customers/customers.controller.ts) | 57 | Tutor | a | mensaje API (error o auditoria) | LiteCore alias for tutors. The physical model and stored activity still use Tutor during the migration. |
| [backend/src/customers/customers.controller.ts](../../backend/src/customers/customers.controller.ts) | 79 | Tutor | a | mensaje API (error o auditoria) | LiteCore alias for a tutor record. Response fields remain stable during the migration. |
| [backend/src/customers/customers.controller.ts](../../backend/src/customers/customers.controller.ts) | 100 | Tutor | a | mensaje API (error o auditoria) | Creates a LiteCore customer using the current Tutor persistence and business rules. |
| [backend/src/customers/customers.controller.ts](../../backend/src/customers/customers.controller.ts) | 120 | Tutor | a | mensaje API (error o auditoria) | Updates a LiteCore customer using the current Tutor persistence and business rules. |
| [backend/src/customers/customers.controller.ts](../../backend/src/customers/customers.controller.ts) | 155 | Tutor | a | mensaje API (error o auditoria) | LiteCore alias for tutor deletion. Uses the same physical-delete MVP policy and relationship protections as /tutors. |
| [backend/src/documents/document-pdf.service.ts](../../backend/src/documents/document-pdf.service.ts) | 52 | Veterinaria | d | PDF | Receta veterinaria |
| [backend/src/documents/document-pdf.service.ts](../../backend/src/documents/document-pdf.service.ts) | 508 | Mascota | a | PDF | Mascota/sujeto |
| [backend/src/documents/documents.service.ts](../../backend/src/documents/documents.service.ts) | 597 | VetLite | c | PDF | VetLite |
| [backend/src/documents/dto/create-document-template.dto.ts](../../backend/src/documents/dto/create-document-template.dto.ts) | 23 | Veterinaria | d | Swagger (documentacion API) | Receta veterinaria |
| [backend/src/documents/dto/document-response.dto.ts](../../backend/src/documents/dto/document-response.dto.ts) | 10 | VetLite | c | Swagger (documentacion API) | Admin VetLite |
| [backend/src/documents/dto/document-response.dto.ts](../../backend/src/documents/dto/document-response.dto.ts) | 18 | Veterinaria | d | Swagger (documentacion API) | Receta veterinaria demo |
| [backend/src/documents/dto/document-response.dto.ts](../../backend/src/documents/dto/document-response.dto.ts) | 64 | Veterinaria | d | Swagger (documentacion API) | Receta veterinaria demo |
| [backend/src/documents/dto/document-template-definition.dto.ts](../../backend/src/documents/dto/document-template-definition.dto.ts) | 31 | Mascota | a | Swagger (documentacion API) | Mascota |
| [backend/src/documents/dto/document-template-definition.dto.ts](../../backend/src/documents/dto/document-template-definition.dto.ts) | 64 | Veterinaria | d | Swagger (documentacion API) | Receta veterinaria |
| [backend/src/inventory/dto/inventory-response.dto.ts](../../backend/src/inventory/dto/inventory-response.dto.ts) | 85 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/inventory/dto/inventory-response.dto.ts](../../backend/src/inventory/dto/inventory-response.dto.ts) | 115 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/inventory/dto/inventory-response.dto.ts](../../backend/src/inventory/dto/inventory-response.dto.ts) | 135 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/main.ts](../../backend/src/main.ts) | 43 | VetLite | c | mensaje API (error o auditoria) | VetLite API |
| [backend/src/main.ts](../../backend/src/main.ts) | 44 | Veterinaria | d | mensaje API (error o auditoria) | API base para gestionar una veterinaria pequena. |
| [backend/src/pets/dto/create-pet.dto.ts](../../backend/src/pets/dto/create-pet.dto.ts) | 95 | Tutor | a | Swagger (documentacion API) | Alergia leve informada por tutor. |
| [backend/src/pets/dto/create-pet.dto.ts](../../backend/src/pets/dto/create-pet.dto.ts) | 107 | Mascota | a | Swagger (documentacion API) | Tutor responsable de la mascota. |
| [backend/src/pets/dto/create-pet.dto.ts](../../backend/src/pets/dto/create-pet.dto.ts) | 107 | Tutor | a | Swagger (documentacion API) | Tutor responsable de la mascota. |
| [backend/src/pets/dto/list-pets-query.dto.ts](../../backend/src/pets/dto/list-pets-query.dto.ts) | 8 | Mascota | a | Swagger (documentacion API) | Busca mascotas por nombre. |
| [backend/src/pets/dto/pet-id-param.dto.ts](../../backend/src/pets/dto/pet-id-param.dto.ts) | 6 | Mascota | a | Swagger (documentacion API) | Identificador interno de la mascota. |
| [backend/src/pets/dto/pet-response.dto.ts](../../backend/src/pets/dto/pet-response.dto.ts) | 51 | Tutor | a | Swagger (documentacion API) | Alergia leve informada por tutor. |
| [backend/src/pets/dto/update-pet.dto.ts](../../backend/src/pets/dto/update-pet.dto.ts) | 98 | Tutor | a | Swagger (documentacion API) | Alergia leve informada por tutor. |
| [backend/src/pets/dto/update-pet.dto.ts](../../backend/src/pets/dto/update-pet.dto.ts) | 110 | Mascota | a | Swagger (documentacion API) | Tutor responsable de la mascota. |
| [backend/src/pets/dto/update-pet.dto.ts](../../backend/src/pets/dto/update-pet.dto.ts) | 110 | Tutor | a | Swagger (documentacion API) | Tutor responsable de la mascota. |
| [backend/src/pets/pets.controller.ts](../../backend/src/pets/pets.controller.ts) | 61 | Mascota | a | Swagger (documentacion API) | Busca mascotas por nombre. |
| [backend/src/pets/pets.controller.ts](../../backend/src/pets/pets.controller.ts) | 104 | Tutor | a | Swagger (documentacion API) | Tutor not found. |
| [backend/src/pets/pets.controller.ts](../../backend/src/pets/pets.controller.ts) | 126 | Tutor | a | Swagger (documentacion API) | Pet or tutor not found. |
| [backend/src/pets/pets.service.ts](../../backend/src/pets/pets.service.ts) | 142 | Mascota | a | historial de actividad | Se creo la mascota  . |
| [backend/src/pets/pets.service.ts](../../backend/src/pets/pets.service.ts) | 206 | Mascota | a | historial de actividad | Se actualizo la mascota  . |
| [backend/src/pets/pets.service.ts](../../backend/src/pets/pets.service.ts) | 257 | Mascota | a | historial de actividad | Se elimino la mascota  . |
| [backend/src/pets/pets.service.ts](../../backend/src/pets/pets.service.ts) | 305 | Tutor | a | mensaje API (error o auditoria) | Tutor not found for this pet. |
| [backend/src/presets/vet.preset.ts](../../backend/src/presets/vet.preset.ts) | 12 | Tutor | a | definicion del preset | Tutor |
| [backend/src/presets/vet.preset.ts](../../backend/src/presets/vet.preset.ts) | 13 | Tutor | a | definicion del preset | Tutores |
| [backend/src/presets/vet.preset.ts](../../backend/src/presets/vet.preset.ts) | 40 | Mascota | a | definicion del preset | Mascota |
| [backend/src/presets/vet.preset.ts](../../backend/src/presets/vet.preset.ts) | 41 | Mascota | a | definicion del preset | Mascotas |
| [backend/src/presets/vet.preset.ts](../../backend/src/presets/vet.preset.ts) | 44 | Ficha clinica | a | definicion del preset | Ficha clinica |
| [backend/src/presets/vet.preset.ts](../../backend/src/presets/vet.preset.ts) | 45 | Ficha clinica | a | definicion del preset | Fichas clinicas |
| [backend/src/privacy-requests/dto/create-privacy-request.dto.ts](../../backend/src/privacy-requests/dto/create-privacy-request.dto.ts) | 71 | Tutor | a | Swagger (documentacion API) | Optional existing customer/Tutor id related to the request. |
| [backend/src/privacy-requests/dto/list-privacy-requests-query.dto.ts](../../backend/src/privacy-requests/dto/list-privacy-requests-query.dto.ts) | 25 | Tutor | a | Swagger (documentacion API) | Optional existing customer/Tutor id. |
| [backend/src/products/dto/create-product.dto.ts](../../backend/src/products/dto/create-product.dto.ts) | 42 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/products/dto/product-response.dto.ts](../../backend/src/products/dto/product-response.dto.ts) | 60 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/quotes/dto/quote-response.dto.ts](../../backend/src/quotes/dto/quote-response.dto.ts) | 26 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/quotes/dto/quote-response.dto.ts](../../backend/src/quotes/dto/quote-response.dto.ts) | 63 | VetLite | c | Swagger (documentacion API) | Dra. VetLite |
| [backend/src/quotes/dto/quote-response.dto.ts](../../backend/src/quotes/dto/quote-response.dto.ts) | 132 | VetLite | c | Swagger (documentacion API) | Dra. VetLite |
| [backend/src/quotes/quotes.service.ts](../../backend/src/quotes/quotes.service.ts) | 856 | Tutor | a | mensaje API (error o auditoria) | Quote tutor must match the linked WorkSession tutor. |
| [backend/src/quotes/quotes.service.ts](../../backend/src/quotes/quotes.service.ts) | 880 | Tutor | a | mensaje API (error o auditoria) | Quote pet must belong to the provided tutor. |
| [backend/src/quotes/quotes.service.ts](../../backend/src/quotes/quotes.service.ts) | 924 | Tutor | a | mensaje API (error o auditoria) | Tutor not found for this Quote. |
| [backend/src/quotes/quotes.service.ts](../../backend/src/quotes/quotes.service.ts) | 1311 | VetLite | c | mensaje API (error o auditoria) | VetLite |
| [backend/src/reminders/dto/create-reminder.dto.ts](../../backend/src/reminders/dto/create-reminder.dto.ts) | 22 | Vacuna | d | Swagger (documentacion API) | Recordar vacuna anual |
| [backend/src/reminders/dto/create-reminder.dto.ts](../../backend/src/reminders/dto/create-reminder.dto.ts) | 32 | Tutor | a | Swagger (documentacion API) | Avisar a la tutora una semana antes. |
| [backend/src/reminders/dto/create-reminder.dto.ts](../../backend/src/reminders/dto/create-reminder.dto.ts) | 63 | Mascota | a | Swagger (documentacion API) | Mascota asociada al recordatorio. |
| [backend/src/reminders/dto/reminder-response.dto.ts](../../backend/src/reminders/dto/reminder-response.dto.ts) | 11 | Vacuna | d | Swagger (documentacion API) | Recordar vacuna anual |
| [backend/src/reminders/dto/reminder-response.dto.ts](../../backend/src/reminders/dto/reminder-response.dto.ts) | 16 | Tutor | a | Swagger (documentacion API) | Avisar a la tutora una semana antes. |
| [backend/src/reminders/dto/update-reminder.dto.ts](../../backend/src/reminders/dto/update-reminder.dto.ts) | 23 | Vacuna | d | Swagger (documentacion API) | Recordar vacuna anual |
| [backend/src/reminders/dto/update-reminder.dto.ts](../../backend/src/reminders/dto/update-reminder.dto.ts) | 34 | Tutor | a | Swagger (documentacion API) | Avisar a la tutora una semana antes. |
| [backend/src/reminders/dto/update-reminder.dto.ts](../../backend/src/reminders/dto/update-reminder.dto.ts) | 66 | Mascota | a | Swagger (documentacion API) | Mascota asociada al recordatorio. |
| [backend/src/reports/dto/dashboard-response.dto.ts](../../backend/src/reports/dto/dashboard-response.dto.ts) | 120 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/reports/dto/dashboard-response.dto.ts](../../backend/src/reports/dto/dashboard-response.dto.ts) | 143 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/sales/dto/sale-response.dto.ts](../../backend/src/sales/dto/sale-response.dto.ts) | 42 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/sales/sales.controller.ts](../../backend/src/sales/sales.controller.ts) | 113 | Tutor | a | Swagger (documentacion API) | Inactive catalog item, mismatched pet/tutor, or module disabled. |
| [backend/src/sales/sales.service.ts](../../backend/src/sales/sales.service.ts) | 1098 | Tutor | a | mensaje API (error o auditoria) | Tutor not found for this Sale. |
| [backend/src/sales/sales.service.ts](../../backend/src/sales/sales.service.ts) | 1105 | Tutor | a | mensaje API (error o auditoria) | Sale pet must belong to the selected tutor. |
| [backend/src/services/dto/create-service.dto.ts](../../backend/src/services/dto/create-service.dto.ts) | 33 | Paciente | c | Swagger (documentacion API) | Revision general para paciente ambulatorio. |
| [backend/src/services/dto/service-response.dto.ts](../../backend/src/services/dto/service-response.dto.ts) | 15 | Paciente | c | Swagger (documentacion API) | Revision general para paciente ambulatorio. |
| [backend/src/services/dto/update-service.dto.ts](../../backend/src/services/dto/update-service.dto.ts) | 35 | Paciente | c | Swagger (documentacion API) | Revision general para paciente ambulatorio. |
| [backend/src/subject-records/subject-records.controller.ts](../../backend/src/subject-records/subject-records.controller.ts) | 79 | Ficha clinica | a | mensaje API (error o auditoria) | LiteCore alias for a clinical record. VetLite still shows this concept as Ficha clinica and the underlying Prisma model remains ClinicalReco |
| [backend/src/subject-records/subject-records.controller.ts](../../backend/src/subject-records/subject-records.controller.ts) | 79 | VetLite | c | mensaje API (error o auditoria) | LiteCore alias for a clinical record. VetLite still shows this concept as Ficha clinica and the underlying Prisma model remains ClinicalReco |
| [backend/src/subjects/subjects.controller.ts](../../backend/src/subjects/subjects.controller.ts) | 71 | Mascota | a | Swagger (documentacion API) | Busca subjects/mascotas por nombre. |
| [backend/src/subjects/subjects.controller.ts](../../backend/src/subjects/subjects.controller.ts) | 87 | Mascota | a | mensaje API (error o auditoria) | LiteCore alias for a pet record. VetLite still shows this concept as Mascota. |
| [backend/src/subjects/subjects.controller.ts](../../backend/src/subjects/subjects.controller.ts) | 87 | VetLite | c | mensaje API (error o auditoria) | LiteCore alias for a pet record. VetLite still shows this concept as Mascota. |
| [backend/src/subjects/subjects.controller.ts](../../backend/src/subjects/subjects.controller.ts) | 119 | Tutor | a | Swagger (documentacion API) | Customer/tutor not found. |
| [backend/src/subjects/subjects.controller.ts](../../backend/src/subjects/subjects.controller.ts) | 146 | Tutor | a | Swagger (documentacion API) | Subject or customer/tutor not found. |
| [backend/src/system-events/system-events-lifecycle.service.ts](../../backend/src/system-events/system-events-lifecycle.service.ts) | 13 | VetLite | c | mensaje API (error o auditoria) | VetLite API started. |
| [backend/src/tutors/dto/list-tutors-query.dto.ts](../../backend/src/tutors/dto/list-tutors-query.dto.ts) | 8 | Tutor | a | Swagger (documentacion API) | Busca tutores por nombre o apellido. |
| [backend/src/tutors/dto/tutor-id-param.dto.ts](../../backend/src/tutors/dto/tutor-id-param.dto.ts) | 6 | Tutor | a | Swagger (documentacion API) | Identificador interno del tutor. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 61 | Tutor | a | Swagger (documentacion API) | Busca tutores por nombre o apellido. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 65 | Tutor | a | Swagger (documentacion API) | Returns every tutor ordered by name. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 75 | Tutor | a | Swagger (documentacion API) | Get one tutor |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 79 | Tutor | a | Swagger (documentacion API) | Tutor id. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 82 | Tutor | a | Swagger (documentacion API) | Returns the requested tutor. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 86 | Tutor | a | Swagger (documentacion API) | Tutor not found. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 94 | Tutor | a | Swagger (documentacion API) | Create tutor |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 97 | Tutor | a | Swagger (documentacion API) | Creates and returns a tutor. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 101 | Tutor | a | Swagger (documentacion API) | Invalid tutor payload. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 104 | Tutor | a | Swagger (documentacion API) | Another tutor already uses a unique value. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 112 | Tutor | a | Swagger (documentacion API) | Update tutor |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 116 | Tutor | a | Swagger (documentacion API) | Tutor id. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 119 | Tutor | a | Swagger (documentacion API) | Updates and returns a tutor. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 123 | Tutor | a | Swagger (documentacion API) | Invalid tutor payload. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 126 | Tutor | a | Swagger (documentacion API) | Tutor not found. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 129 | Tutor | a | Swagger (documentacion API) | Another tutor already uses a unique value. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 145 | Tutor | a | Swagger (documentacion API) | Delete tutor |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 151 | Tutor | a | Swagger (documentacion API) | Tutor id. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 154 | Tutor | a | Swagger (documentacion API) | Deletes and returns the removed tutor. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 158 | Tutor | a | Swagger (documentacion API) | Tutor not found. |
| [backend/src/tutors/tutors.controller.ts](../../backend/src/tutors/tutors.controller.ts) | 161 | Tutor | a | Swagger (documentacion API) | Tutor still has pets. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 78 | Tutor | a | mensaje API (error o auditoria) | Tutor not found. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 105 | Tutor | a | mensaje API (error o auditoria) | Tutor created. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 106 | Tutor | a | mensaje API (error o auditoria) | Tutor |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 123 | Tutor | a | historial de actividad | Se creo el tutor. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 145 | Tutor | a | mensaje API (error o auditoria) | Provide at least one tutor field to update. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 162 | Tutor | a | mensaje API (error o auditoria) | Tutor updated. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 163 | Tutor | a | mensaje API (error o auditoria) | Tutor |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 178 | Tutor | a | historial de actividad | Se actualizo el tutor. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 202 | Tutor | a | mensaje API (error o auditoria) | Tutor has pets and cannot be deleted while pets exist. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 215 | Tutor | a | mensaje API (error o auditoria) | Tutor deleted. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 216 | Tutor | a | mensaje API (error o auditoria) | Tutor |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 231 | Tutor | a | historial de actividad | Se elimino el tutor. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 286 | Tutor | a | mensaje API (error o auditoria) | Tutor not found. |
| [backend/src/tutors/tutors.service.ts](../../backend/src/tutors/tutors.service.ts) | 311 | Tutor | a | mensaje API (error o auditoria) | Another tutor already uses this email. |
| [backend/src/work-sessions/dto/cancel-work-session.dto.ts](../../backend/src/work-sessions/dto/cancel-work-session.dto.ts) | 10 | Tutor | a | Swagger (documentacion API) | El tutor solicito detener la atencion. |
| [backend/src/work-sessions/dto/complete-work-session.dto.ts](../../backend/src/work-sessions/dto/complete-work-session.dto.ts) | 19 | Ficha clinica | a | Swagger (documentacion API) | Ficha clinica independiente existente para asociar como registro principal antes del cierre. |
| [backend/src/work-sessions/dto/complete-work-session.dto.ts](../../backend/src/work-sessions/dto/complete-work-session.dto.ts) | 33 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. Es obligatorio si la atencion no tiene una ficha previa ni se asocia una existente. |
| [backend/src/work-sessions/dto/complete-work-session.dto.ts](../../backend/src/work-sessions/dto/complete-work-session.dto.ts) | 34 | Paciente | c | Swagger (documentacion API) | Paciente estable durante la atencion. |
| [backend/src/work-sessions/dto/complete-work-session.dto.ts](../../backend/src/work-sessions/dto/complete-work-session.dto.ts) | 45 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. |
| [backend/src/work-sessions/dto/complete-work-session.dto.ts](../../backend/src/work-sessions/dto/complete-work-session.dto.ts) | 58 | Clinico | c | Swagger (documentacion API) | Contenido clinico sensible. |
| [backend/src/work-sessions/dto/list-work-sessions-query.dto.ts](../../backend/src/work-sessions/dto/list-work-sessions-query.dto.ts) | 30 | Mascota | a | Swagger (documentacion API) | Filtra por mascota. |
| [backend/src/work-sessions/dto/list-work-sessions-query.dto.ts](../../backend/src/work-sessions/dto/list-work-sessions-query.dto.ts) | 41 | Tutor | a | Swagger (documentacion API) | Filtra por tutor responsable. |
| [backend/src/work-sessions/dto/start-direct-work-session.dto.ts](../../backend/src/work-sessions/dto/start-direct-work-session.dto.ts) | 17 | Mascota | a | Swagger (documentacion API) | Mascota atendida. El tutor y sus snapshots se derivan en backend. |
| [backend/src/work-sessions/dto/start-direct-work-session.dto.ts](../../backend/src/work-sessions/dto/start-direct-work-session.dto.ts) | 17 | Tutor | a | Swagger (documentacion API) | Mascota atendida. El tutor y sus snapshots se derivan en backend. |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 66 | Ficha clinica | a | Swagger (documentacion API) | Ficha clinica principal vinculada a la atencion. No expone contenido clinico. |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 85 | Perro/gato | d | Swagger (documentacion API) | Perro |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 101 | VetLite | c | Swagger (documentacion API) | Dra. VetLite |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 162 | Perro/gato | d | Swagger (documentacion API) | Perro |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 211 | VetLite | c | Swagger (documentacion API) | Dra. VetLite |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 232 | Mascota | a | Swagger (documentacion API) | Revision general de la mascota. |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 271 | Peso | b | Swagger (documentacion API) | Antiparasitario 10 kg |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 349 | Tutor | a | Swagger (documentacion API) | El tutor solicito detener la atencion. |
| [backend/src/work-sessions/dto/work-session-response.dto.ts](../../backend/src/work-sessions/dto/work-session-response.dto.ts) | 366 | VetLite | c | Swagger (documentacion API) | Dra. VetLite |
| [backend/src/work-sessions/work-sessions.controller.ts](../../backend/src/work-sessions/work-sessions.controller.ts) | 75 | Tutor | a | mensaje API (error o auditoria) | Derives tutor and public snapshots from the selected pet and professional. Client-provided snapshots are rejected. |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 321 | Raza | b | pantalla | Raza informada |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 324 | Diagnostico/Tratamiento | d | pantalla | Diagnóstico informado |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 330 | Diagnostico/Tratamiento | d | pantalla | Tratamiento informado |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 331 | Peso | b | pantalla | Peso informado |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 414 | Raza | b | pantalla | Raza |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 417 | Diagnostico/Tratamiento | d | pantalla | Diagnóstico |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 434 | Diagnostico/Tratamiento | d | pantalla | Tratamiento |
| [frontend/src/components/ActivityTimeline.tsx](../../frontend/src/components/ActivityTimeline.tsx) | 436 | Peso | b | pantalla | Peso |
| [frontend/src/components/AppLayout.tsx](../../frontend/src/components/AppLayout.tsx) | 75 | VetLite | c | pantalla | VetLite |
| [frontend/src/components/AppLayout.tsx](../../frontend/src/components/AppLayout.tsx) | 101 | VetLite | c | pantalla | VetLite |
| [frontend/src/config/navigation-registry.ts](../../frontend/src/config/navigation-registry.ts) | 92 | Tutor | a | pantalla | Tutores |
| [frontend/src/config/navigation-registry.ts](../../frontend/src/config/navigation-registry.ts) | 100 | Mascota | a | pantalla | Mascotas |
| [frontend/src/config/navigation-registry.ts](../../frontend/src/config/navigation-registry.ts) | 116 | Ficha clinica | a | pantalla | Fichas clinicas |
| [frontend/src/config/presets.ts](../../frontend/src/config/presets.ts) | 39 | Tutor | a | definicion del preset | Tutor |
| [frontend/src/config/presets.ts](../../frontend/src/config/presets.ts) | 40 | Tutor | a | definicion del preset | Tutores |
| [frontend/src/config/presets.ts](../../frontend/src/config/presets.ts) | 67 | Mascota | a | definicion del preset | Mascota |
| [frontend/src/config/presets.ts](../../frontend/src/config/presets.ts) | 68 | Mascota | a | definicion del preset | Mascotas |
| [frontend/src/config/presets.ts](../../frontend/src/config/presets.ts) | 71 | Ficha clinica | a | definicion del preset | Ficha clinica |
| [frontend/src/config/presets.ts](../../frontend/src/config/presets.ts) | 72 | Ficha clinica | a | definicion del preset | Fichas clinicas |
| [frontend/src/hooks/useBusinessLabels.ts](../../frontend/src/hooks/useBusinessLabels.ts) | 14 | Ficha clinica | a | definicion del preset | Ficha clinica |
| [frontend/src/hooks/useBusinessLabels.ts](../../frontend/src/hooks/useBusinessLabels.ts) | 15 | Mascota | a | definicion del preset | Mascota |
| [frontend/src/hooks/useBusinessLabels.ts](../../frontend/src/hooks/useBusinessLabels.ts) | 18 | Tutor | a | definicion del preset | Tutor |
| [frontend/src/pages/AppointmentsPage.tsx](../../frontend/src/pages/AppointmentsPage.tsx) | 92 | Mascota | a | pantalla | Selecciona una mascota. |
| [frontend/src/pages/AppointmentsPage.tsx](../../frontend/src/pages/AppointmentsPage.tsx) | 1111 | Tutor | a | pantalla | Tutor no encontrado |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 57 | Clinico | c | pantalla | Ingresa las notas clinicas. |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 59 | Mascota | a | pantalla | Selecciona una mascota. |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 234 | Mascota | a | pantalla | Crea la primera ficha vinculada a una mascota existente. |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 243 | Clinico | c | pantalla | Contenido clinico |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 257 | Clinico | c | pantalla | Registro clinico protegido |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 264 | Diagnostico/Tratamiento | d | pantalla | Diagnostico registrado |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 265 | Diagnostico/Tratamiento | d | pantalla | Sin diagnostico |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 268 | Diagnostico/Tratamiento | d | pantalla | Tratamiento registrado |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 269 | Diagnostico/Tratamiento | d | pantalla | Sin tratamiento |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 364 | Clinico | c | pantalla | La ficha contiene informacion clinica sensible. |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 387 | Clinico | c | pantalla | Esta accion elimina informacion clinica sensible. |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 417 | Clinico | c | pantalla | clinico no se mostrara en auditoria, pero el borrado es fisico en |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 495 | Diagnostico/Tratamiento | d | pantalla | Notas, diagnostico y tratamiento se muestran solo dentro de este |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 533 | Clinico | c | pantalla | Notas clinicas |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 542 | Diagnostico/Tratamiento | d | pantalla | Diagnostico |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 554 | Diagnostico/Tratamiento | d | pantalla | Tratamiento |
| [frontend/src/pages/ClinicalRecordsPage.tsx](../../frontend/src/pages/ClinicalRecordsPage.tsx) | 569 | Ficha clinica | a | pantalla | No se pudo guardar la ficha clinica. |
| [frontend/src/pages/DocumentsPage.tsx](../../frontend/src/pages/DocumentsPage.tsx) | 63 | Mascota | a | pantalla | Selecciona una mascota. |
| [frontend/src/pages/DocumentsPage.tsx](../../frontend/src/pages/DocumentsPage.tsx) | 306 | Mascota | a | pantalla | Mascota |
| [frontend/src/pages/DocumentsPage.tsx](../../frontend/src/pages/DocumentsPage.tsx) | 308 | Mascota | a | pantalla | Seleccionar mascota |
| [frontend/src/pages/DocumentsPage.tsx](../../frontend/src/pages/DocumentsPage.tsx) | 354 | Ficha clinica | a | pantalla | Ficha clinica opcional |
| [frontend/src/pages/DocumentsPage.tsx](../../frontend/src/pages/DocumentsPage.tsx) | 508 | Mascota | a | pantalla | recetas generadas para la mascota seleccionada |
| [frontend/src/pages/LoginPage.tsx](../../frontend/src/pages/LoginPage.tsx) | 28 | VetLite | c | pantalla | Acceso \| VetLite |
| [frontend/src/pages/LoginPage.tsx](../../frontend/src/pages/LoginPage.tsx) | 70 | VetLite | c | pantalla | VetLite |
| [frontend/src/pages/LoginPage.tsx](../../frontend/src/pages/LoginPage.tsx) | 76 | Veterinaria | d | pantalla | Panel privado para administrar la demo local de la veterinaria. |
| [frontend/src/pages/NotFoundPage.tsx](../../frontend/src/pages/NotFoundPage.tsx) | 11 | VetLite | c | pantalla | Pagina no encontrada \| VetLite |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 85 | Especie | b | pantalla | Ingresa la especie. |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 87 | Tutor | a | pantalla | Selecciona un tutor. |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 92 | Peso | b | pantalla | Ingresa un peso valido. |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 97 | Peso | b | pantalla | El peso debe estar entre 0 y 500 kg. |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 206 | Paciente | c | pantalla | Pacientes |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 234 | Mascota | a | pantalla | Buscar mascotas |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 272 | Mascota | a | pantalla | Cargando mascotas |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 276 | Mascota | a | pantalla | No se pudieron cargar las mascotas. |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 293 | Mascota | a | pantalla | Ajusta la busqueda o limpia el filtro para ver todas las mascotas. |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 381 | Mascota | a | pantalla | Editar mascota |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 382 | Mascota | a | pantalla | Editar mascota |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 393 | Mascota | a | pantalla | Eliminar mascota |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 394 | Mascota | a | pantalla | Eliminar mascota |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 469 | Ficha clinica | a | pantalla | citas, fichas clinicas o recordatorios, el backend bloqueara la |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 475 | Mascota | a | pantalla | No se pudo eliminar la mascota. |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 573 | Especie | b | pantalla | Especie |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 574 | Perro/gato | d | pantalla | Perro, gato... |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 585 | Tutor | a | pantalla | Seleccionar tutor |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 611 | Raza | b | pantalla | Raza |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 624 | Peso | b | pantalla | Peso kg |
| [frontend/src/pages/PetsPage.tsx](../../frontend/src/pages/PetsPage.tsx) | 648 | Mascota | a | pantalla | No se pudo guardar la mascota. |
| [frontend/src/pages/ProductsInventoryPage.tsx](../../frontend/src/pages/ProductsInventoryPage.tsx) | 970 | Ficha clinica | a | pantalla | Ficha clinica |
| [frontend/src/pages/ProductsInventoryPage.tsx](../../frontend/src/pages/ProductsInventoryPage.tsx) | 971 | Mascota | a | pantalla | Mascota |
| [frontend/src/pages/ProductsInventoryPage.tsx](../../frontend/src/pages/ProductsInventoryPage.tsx) | 974 | Tutor | a | pantalla | Tutor |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 390 | Mascota | a | pantalla | Buscar numero, cliente o mascota |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 443 | Mascota | a | pantalla | tutor, mascota o atencion. |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 443 | Tutor | a | pantalla | tutor, mascota o atencion. |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 574 | Mascota | a | pantalla | Sin mascota/sujeto |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 646 | Ficha clinica | a | pantalla | Ficha clinica |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 647 | Mascota | a | pantalla | Mascota |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 650 | Tutor | a | pantalla | Tutor |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 665 | Mascota | a | pantalla | Mascota/sujeto |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 1046 | Tutor | a | pantalla | Tutor no encontrado |
| [frontend/src/pages/QuotesPage.tsx](../../frontend/src/pages/QuotesPage.tsx) | 1094 | Mascota | a | pantalla | Mascota/sujeto snapshot |
| [frontend/src/pages/RemindersPage.tsx](../../frontend/src/pages/RemindersPage.tsx) | 70 | Mascota | a | pantalla | Selecciona una mascota. |
| [frontend/src/pages/RemindersPage.tsx](../../frontend/src/pages/RemindersPage.tsx) | 242 | Mascota | a | pantalla | Crea el primer recordatorio vinculado a una mascota. |
| [frontend/src/pages/SalesPage.tsx](../../frontend/src/pages/SalesPage.tsx) | 438 | Mascota | a | pantalla | Buscar numero, cliente o mascota |
| [frontend/src/pages/SalesPage.tsx](../../frontend/src/pages/SalesPage.tsx) | 777 | Mascota | a | pantalla | Sin mascota/sujeto |
| [frontend/src/pages/SalesPage.tsx](../../frontend/src/pages/SalesPage.tsx) | 867 | Ficha clinica | a | pantalla | Ficha clinica |
| [frontend/src/pages/SalesPage.tsx](../../frontend/src/pages/SalesPage.tsx) | 868 | Mascota | a | pantalla | Mascota |
| [frontend/src/pages/SalesPage.tsx](../../frontend/src/pages/SalesPage.tsx) | 871 | Tutor | a | pantalla | Tutor |
| [frontend/src/pages/SalesPage.tsx](../../frontend/src/pages/SalesPage.tsx) | 880 | Mascota | a | pantalla | Mascota/sujeto |
| [frontend/src/pages/SalesPage.tsx](../../frontend/src/pages/SalesPage.tsx) | 1624 | Mascota | a | pantalla | Mascota/sujeto snapshot |
| [frontend/src/pages/SettingsPage.tsx](../../frontend/src/pages/SettingsPage.tsx) | 136 | Tutor | a | pantalla | tutor: z |
| [frontend/src/pages/SettingsPage.tsx](../../frontend/src/pages/SettingsPage.tsx) | 503 | Tutor | a | pantalla | Tutor |
| [frontend/src/pages/SettingsPage.tsx](../../frontend/src/pages/SettingsPage.tsx) | 510 | Mascota | a | pantalla | Mascota |
| [frontend/src/pages/SettingsPage.tsx](../../frontend/src/pages/SettingsPage.tsx) | 531 | Ficha clinica | a | pantalla | Ficha clinica |
| [frontend/src/pages/SettingsPage.tsx](../../frontend/src/pages/SettingsPage.tsx) | 1203 | Ficha clinica | a | pantalla | Ficha clinica |
| [frontend/src/pages/SettingsPage.tsx](../../frontend/src/pages/SettingsPage.tsx) | 1204 | Mascota | a | pantalla | Mascota |
| [frontend/src/pages/SettingsPage.tsx](../../frontend/src/pages/SettingsPage.tsx) | 1207 | Tutor | a | pantalla | Tutor |
| [frontend/src/pages/TutorsPage.tsx](../../frontend/src/pages/TutorsPage.tsx) | 195 | Tutor | a | pantalla | Buscar tutores |
| [frontend/src/pages/TutorsPage.tsx](../../frontend/src/pages/TutorsPage.tsx) | 534 | Tutor | a | pantalla | No se pudo guardar el tutor. |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 95 | Mascota | a | pantalla | Selecciona una mascota. |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 159 | Clinico | c | pantalla | Ingresa las notas clinicas. |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 681 | Mascota | a | pantalla | La mascota define automaticamente el tutor responsable. |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 681 | Tutor | a | pantalla | La mascota define automaticamente el tutor responsable. |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 1070 | Ficha clinica | a | pantalla | Ficha clinica asociada |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 1075 | Ficha clinica | a | pantalla | Ver fichas clinicas |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 1845 | Clinico | c | pantalla | Notas, diagnostico y tratamiento se enviaran solo al cierre clinico. |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 1845 | Diagnostico/Tratamiento | d | pantalla | Notas, diagnostico y tratamiento se enviaran solo al cierre clinico. |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 1851 | Clinico | c | pantalla | Notas clinicas |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 1860 | Diagnostico/Tratamiento | d | pantalla | Diagnostico |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 1871 | Diagnostico/Tratamiento | d | pantalla | Tratamiento |
| [frontend/src/pages/WorkSessionsPage.tsx](../../frontend/src/pages/WorkSessionsPage.tsx) | 1978 | Tutor | a | pantalla | Tutor no encontrado |
| [frontend/src/pages/custom-fields-ui.tsx](../../frontend/src/pages/custom-fields-ui.tsx) | 55 | Tutor | a | pantalla | Tutor |
| [frontend/src/pages/custom-fields-ui.tsx](../../frontend/src/pages/custom-fields-ui.tsx) | 58 | Mascota | a | pantalla | Mascota |
| [frontend/src/pages/custom-fields-ui.tsx](../../frontend/src/pages/custom-fields-ui.tsx) | 59 | Ficha clinica | a | pantalla | Ficha clinica |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 257 | Mascota | a | pantalla | La cita seleccionada debe pertenecer a la misma mascota del recordatorio. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 261 | Clinico | c | pantalla | Ingresa notas clinicas para completar una atencion sin ficha previa. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 265 | Ficha clinica | a | pantalla | La ficha clinica debe pertenecer a la misma mascota de la atencion. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 265 | Mascota | a | pantalla | La ficha clinica debe pertenecer a la misma mascota de la atencion. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 360 | Mascota | a | pantalla | No se puede eliminar el tutor porque tiene mascotas asociadas. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 360 | Tutor | a | pantalla | No se puede eliminar el tutor porque tiene mascotas asociadas. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 364 | Ficha clinica | a | pantalla | No se puede eliminar la mascota porque tiene citas, fichas clinicas, recordatorios o adjuntos asociados. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 364 | Mascota | a | pantalla | No se puede eliminar la mascota porque tiene citas, fichas clinicas, recordatorios o adjuntos asociados. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 372 | Mascota | a | pantalla | La mascota ya tiene una cita que cruza con ese horario. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 376 | Tutor | a | pantalla | Ya existe otro tutor con ese email. |
| [frontend/src/pages/resource-utils.tsx](../../frontend/src/pages/resource-utils.tsx) | 516 | Ficha clinica | a | pantalla | La atencion ya tiene una ficha clinica principal asociada. |
