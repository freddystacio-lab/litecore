# LiteCore Strategy

## 1. Decision estrategica

VetLite deja de ser el centro del modelo tecnico y pasa a ser el primer preset
vertical sobre una base reusable llamada LiteCore.

LiteCore es el nucleo tecnico y funcional reusable para productos Lite de
distintos rubros. VetLite conserva la experiencia veterinaria visible, los
labels actuales, la demo y las reglas especificas del rubro, pero ya no debe
condicionar todos los nombres internos futuros.

El objetivo no es reescribir todo. El objetivo es ordenar lo existente para que
lo que ya funciona como plataforma reusable quede nombrado, documentado y
preparado para otros presets sin romper VetLite.

Decision principal:

- LiteCore = core reusable de plataforma, operacion, catalogo, documentos,
  cotizaciones, ventas, auditoria y configuracion.
- VetLite = preset vertical veterinario inicial.
- El usuario final no ve nombres tecnicos internos como LiteCore, Subject o
  SubjectRecord si el preset define labels veterinarios.
- Los labels visibles vienen desde configuracion/preset.
- Los nombres actuales de Prisma, backend y frontend se mantienen hasta una
  migracion tecnica planificada y probada.

## 2. Principios de LiteCore

- Core fijo y mantenible: los modulos base deben seguir siendo codigo tipado,
  probado y entendible.
- Presets para lenguaje, modulos y defaults: cada rubro define labels visibles,
  modulos activos y datos iniciales recomendados.
- Campos personalizados para variaciones por cliente: las diferencias menores
  se resuelven con `CustomFieldDefinition` y `CustomFieldValue`, no con columnas
  nuevas por cada cliente.
- Modulos especificos solo cuando una regla de negocio realmente lo justifique.
- No sobregeneralizar antes de tener una segunda vertical real.
- No convertir todo en JSON libre: los contratos centrales siguen siendo
  entidades, enums, DTOs, relaciones y pruebas.
- Preservar funcionalidad existente: VetLite debe seguir funcionando con labels
  veterinarios durante y despues del giro.
- Cambios por bloques pequenos con regresion: cada renombre o extraccion debe
  cerrarse con `test:qa`, regression suite, Swagger, Excel QA y revision UI.
- Los presets adaptan experiencia; no reemplazan seguridad, autorizacion ni
  validacion backend.
- Los nombres internos genericos deben mejorar reutilizacion sin esconder reglas
  reales del dominio.

## 3. Mapa Core vs Vertical

Hito 27.0 agrega `docs/ROLE_PERMISSION_MODEL.md` como contrato documental para
usuarios, roles y permisos finos. La estrategia LiteCore no cambia el modelo
implementado todavia: `ADMIN/STAFF` siguen vigentes, y los permisos por accion
quedan preparados para una evolucion incremental.

| Modulo actual | Modulo LiteCore | Core, preset o vertical? | Estado actual | Decision |
| --- | --- | --- | --- | --- |
| Auth | Auth | Core | Implementado con JWT, reset, logout y rate limit | Mantener como core reusable. |
| Users | Users / Team | Core | Implementado con roles ADMIN/STAFF, hardening de ADMIN activo y diseno documental de permisos finos | Mantener como core; labels de Equipo y roles visibles pueden venir por preset, pero backend conserva la autorizacion. |
| BusinessSettings | BusinessSettings / PresetSettings | Core + preset | Implementado con labels y flags de modulos | Evolucionar como punto de aplicacion de preset sin tocar `.env`. |
| CustomFields | CustomFields | Core | Implementado con enums cerrados para entidades actuales | Mantener core; ampliar entidades solo por migracion planificada. |
| Attachments | Attachments | Core | Implementado con metadata, storage local y descargas protegidas | Mantener core con enums cerrados. |
| ActivityLog | ActivityLog | Core | Implementado como historial visible seguro | Mantener core; labels se resuelven por preset/UI. |
| SystemEvent | SystemEvent | Core | Implementado como auditoria tecnica, seguridad y trazabilidad | Mantener core, sin contenido sensible. |
| Services | Services | Core | Implementado como catalogo agendable/vendible | Mantener nombre interno `Service`; label por preset. |
| Products | Products | Core | Implementado con categorias, proveedores e inventario | Mantener core; sirve para retail, salon, veterinaria y servicios. |
| Inventory | Inventory | Core opcional | Implementado con ledger de movimientos | Mantener core opcional por modulo. |
| Quotes | Quotes | Core opcional | Implementado con productos, servicios, manuales y PDF no tributario | Mantener core comercial reusable. |
| Sales | Sales | Core opcional | MVP backend y frontend implementado, con ventas directas, desde cotizacion o atencion | Mantener core comercial reusable. |
| Payments / CashSessions | Payments / CashSessions | Core opcional | MVP interno implementado con pagos, abonos y caja diaria | Mantener separado de pasarelas, tarjetas reales y documentos tributarios. |
| Dashboard | Dashboard | Core + preset | Operativo read-only con vista diaria acotada por rol | Mantener shell core; metricas dependen de modulos/preset. |
| Reports | Reports | Core + preset | Dashboard/reporte operativo MVP implementado; reportes detallados quedan fuera | Core de reporting activado por modulo/preset. |
| Notifications | Notifications | Core opcional | In-app implementadas; reglas internas sin scheduler persistente | Mantener reglas idempotentes y planificar ejecucion persistente. |
| Privacy | Privacy | Core + preset | MVP operativo implementado para solicitudes, exportacion JSON, bloqueo y anonimizacion limitada | Requiere validacion legal antes de uso formal. |
| Tutor | Customer | Core con label VetLite | Implementado como entidad veterinaria actual | Renombrar solo en plan tecnico futuro; visible VetLite sigue "Tutor". |
| Pet | Subject | Core con vertical VetLite | Implementado como mascota/paciente | Renombrar solo en plan tecnico futuro; reglas clinicas quedan en preset VET. |
| Appointment | Booking | Core opcional | Implementado como agenda | Evaluar renombre futuro; visible VetLite sigue "Cita". |
| ClinicalRecord | SubjectRecord | Vertical / preset avanzado | Implementado con contenido clinico sensible | No contaminar core con reglas clinicas; modelar como registro de sujeto con preset VET. |
| Reminder | FollowUp o Reminder | Core | Implementado como seguimiento | Mantener `Reminder` por ahora; evaluar `FollowUp` solo si mejora claridad. |
| WorkSession | WorkSession | Core | Implementado como atencion real con servicios/productos | Mantener nombre interno; es entidad operacional central de LiteCore. |
| Documents | Documents | Core + vertical renderers | Implementado con plantillas y PDFs generados | Mantener core; renderers especificos por tipo/preset. |

## 4. Naming interno recomendado

| Nombre actual | Nombre LiteCore recomendado | Label VetLite | Motivo | Riesgo | Decision |
| --- | --- | --- | --- | --- | --- |
| Tutor | Customer | Tutor | Nombre generico para cliente/responsable/comprador. | Renombre amplio en Prisma, DTOs, rutas, tests y docs. | Recomendar para migracion futura; no cambiar ahora. |
| Pet | Subject | Mascota | Permite mascota, paciente, equipo, vehiculo, alumno o perfil. | "Subject" puede ser abstracto para equipos; requiere buen label visible. | Recomendar como nombre core; VetLite mantiene Mascota. |
| Appointment | Booking | Cita | "Booking" expresa reserva de tiempo y evita confundir con trabajo real. | Rutas `/appointments` ya existen; migracion puede romper clientes. | Recomendar para migracion futura por bloque. |
| ClinicalRecord | SubjectRecord | Ficha clinica | Generaliza historial del sujeto sin imponer clinica al core. | Puede diluir sensibilidad clinica si no se documentan reglas VET. | Recomendar como core conceptual; mantener reglas clinicas en preset VET. |
| Reminder | FollowUp o Reminder | Recordatorio | `FollowUp` comunica seguimiento operativo; `Reminder` ya es claro y reusable. | Renombrar aporta poco frente al costo. | Mantener `Reminder` por ahora; label puede ser Recordatorio/Seguimiento. |
| WorkSession | WorkSession | Atencion | Ya es neutral y representa trabajo real. | Ninguno relevante; solo traducir bien en UI. | Mantener. |
| Service | Service | Servicio | Es transversal a todos los rubros Lite. | Bajo. | Mantener. |
| Product | Product | Producto | Es transversal y compatible con inventario/ventas. | Bajo. | Mantener. |
| Quote | Quote | Cotizacion | Es core comercial reusable. | Bajo. | Mantener. |
| Sale | Sale | Venta | Es core comercial reusable. | Bajo. | Mantener. |

## 5. Preset VetLite

Preset inicial: `VET`.

Labels visibles recomendados:

| Concepto LiteCore | Label VetLite |
| --- | --- |
| Customer | Tutor |
| Subject | Mascota |
| Booking | Cita |
| SubjectRecord | Ficha clinica |
| WorkSession | Atencion |
| Service | Servicio |
| Product | Producto |
| Quote | Cotizacion |
| Sale | Venta |
| FollowUp / Reminder | Recordatorio |

Estado desde Hito 26.4A:

- Backend: el preset vive versionado en `backend/src/presets/` con `id:
  "VET"` y labels singulares/plurales. `GET /business-settings` conserva
  `labels` historicos y agrega `presetId` derivado y `resolvedLabels` para el
  registry LiteCore. `presetId` no se guarda en DB todavia para evitar
  migracion Prisma.
- Frontend: el preset vive en `frontend/src/config/presets.ts`.
  `useBusinessLabels` mantiene compatibilidad con `labels.tutor`,
  `labels.pet`, `labels.appointment`, `labels.clinicalRecord`, `labels.service`
  y `labels.reminder`, y ademas resuelve labels LiteCore completos para
  navegacion.
- Navegacion: `navigation-registry.ts` usa ids internos preparados
  `customers`, `subjects`, `bookings` y `subject-records`, pero mantiene paths
  actuales `/tutors`, `/pets`, `/appointments` y `/clinical-records`.
- No se renombraron Prisma, tablas, DTOs, rutas API, modulos backend
  principales ni paginas frontend.

Estado desde Hito 26.4B:

- Backend: `Customer` empieza como concepto LiteCore mediante el alias API
  `/customers`, implementado sobre la logica existente de `TutorsService`.
- `/tutors` sigue vigente y compatible; `/customers` expone listar, consultar,
  crear, editar y borrar con las mismas validaciones, permisos, auditoria y
  ActivityLog.
- `Tutor` sigue siendo el modelo Prisma, la tabla fisica y el label visible
  del preset veterinario VET. No hay migracion Prisma ni rename de datos.

Estado desde Hito 26.4C:

- Backend: `Subject` empieza como concepto LiteCore mediante el alias API
  `/subjects`, implementado sobre la logica existente de `PetsService`.
- `/pets` sigue vigente y compatible; `/subjects` expone listar, consultar,
  crear, editar y borrar con las mismas validaciones, permisos, auditoria y
  ActivityLog.
- En `POST /subjects` y `PATCH /subjects/:id`, `customerId` se acepta como
  alias temporal de `tutorId`. Si `customerId` y `tutorId` vienen juntos y son
  distintos, la API devuelve `400 VALIDATION_ERROR`.
- `Pet` sigue siendo el modelo Prisma, la tabla fisica, la fuente de eventos
  `pet.*` y el label visible Mascota del preset veterinario VET. No hay
  migracion Prisma ni rename de datos.

Estado desde Hito 26.4D:

- Backend: `Booking` empieza como concepto LiteCore mediante el alias API
  `/bookings`, implementado sobre la logica existente de
  `AppointmentsService`.
- `/appointments` sigue vigente y compatible; `/bookings` expone listar,
  consultar, crear, editar y borrar con las mismas validaciones, permisos,
  auditoria, ActivityLog y reglas de conflicto horario.
- En `POST /bookings` y `PATCH /bookings/:id`, `subjectId` se acepta como
  alias temporal de `petId`. Si `subjectId` y `petId` vienen juntos y son
  distintos, la API devuelve `400 VALIDATION_ERROR`.
- `Appointment` sigue siendo el modelo Prisma, la tabla fisica, la fuente de
  eventos `appointment.*` y el label visible Cita del preset veterinario VET.
  No hay migracion Prisma ni rename de datos.

Estado desde Hito 26.4E:

- Backend: `SubjectRecord` empieza como concepto LiteCore mediante el alias API
  `/subject-records`, implementado sobre la logica existente de
  `ClinicalRecordsService`.
- `/clinical-records` sigue vigente y compatible; `/subject-records` expone
  listar, consultar, crear, editar y borrar con las mismas validaciones,
  permisos, auditoria, ActivityLog, protecciones de contenido clinico y
  bloqueos de WorkSession terminal.
- En `POST /subject-records` y `PATCH /subject-records/:id`, `subjectId` se
  acepta como alias temporal de `petId`. Si `subjectId` y `petId` vienen juntos
  y son distintos, la API devuelve `400 VALIDATION_ERROR`.
- `ClinicalRecord` sigue siendo el modelo Prisma, la tabla fisica, la fuente de
  eventos `clinical_record.*` y el label visible Ficha clinica del preset
  veterinario VET. No hay migracion Prisma ni rename de datos.

Estado desde Hito 26.5A:

- Frontend: `vetlite-api.ts` expone una capa neutral LiteCore compatible para
  `Customer`, `Subject`, `Booking` y `SubjectRecord`.
- Las APIs `customersApi`, `subjectsApi`, `bookingsApi` y
  `subjectRecordsApi` usan los endpoints nuevos `/customers`, `/subjects`,
  `/bookings` y `/subject-records`.
- Las funciones antiguas de tutores, mascotas, citas y fichas clinicas siguen
  exportadas para no romper imports existentes ni query keys actuales.
- Las paginas y rutas visibles se mantienen como `/tutors`, `/pets`,
  `/appointments` y `/clinical-records`, con labels VetLite.
- No hay cambios backend, Prisma, migraciones ni experiencia visible.

Modulos activos sugeridos para VetLite:

- Auth.
- Users / Team.
- BusinessSettings.
- Customers/Tutors.
- Subjects/Pets.
- Bookings/Appointments.
- WorkSessions.
- SubjectRecords/ClinicalRecords.
- Services.
- Products.
- Inventory.
- Quotes.
- Sales.
- Payments / CashSessions.
- Dashboard / Reports operativo.
- Notifications.
- Privacy.
- Documents.
- Attachments.
- CustomFields.
- ActivityLog.
- SystemEvent.
- Reminders.

Campos base o custom fields sugeridos:

- Customer/Tutor: telefono secundario, RUT/documento, preferencia de contacto,
  comuna, consentimiento de comunicaciones.
- Subject/Pet: microchip, esterilizado, alergias, plan preventivo, fecha de
  ultima vacuna, seguro o convenio.
- Booking/Cita: motivo, canal de reserva, prioridad, asistencia.
- WorkSession/Atencion: tipo de atencion, motivo operacional, profesional,
  productos usados, servicios realizados.
- SubjectRecord/Ficha clinica: campos clinicos estructurados solo si existe
  regla veterinaria clara; no como JSON libre sin validacion.
- Reminder/Recordatorio: tipo de seguimiento, fecha objetivo, canal sugerido.

Reglas veterinarias que no deberian contaminar LiteCore:

- Especie, raza, sexo animal, peso y microchip como campos obligatorios del
  core.
- Diagnostico, tratamiento y notas clinicas como forma unica de historial.
- Reglas de receta veterinaria como renderer obligatorio para todos los rubros.
- Validaciones clinicas para cerrar una atencion fuera del preset VET.
- Terminologia visible "mascota", "tutor", "ficha clinica" o "receta" en
  modulos core.
- Supuestos de que toda venta nace desde una atencion clinica.

## 6. Presets futuros

Estos presets son conceptuales. No se implementan ahora.

| Preset | Customer label | Subject label | Booking label | WorkSession label | Modulos clave | Modulos que probablemente no usaria |
| --- | --- | --- | --- | --- | --- | --- |
| RETAIL | Cliente | No aplica o Cliente | No aplica | No aplica | Products, Inventory, Sales, Payments/Cash, Dashboard, ActivityLog | SubjectRecord, WorkSession clinico, Booking salvo reservas puntuales |
| SALON | Cliente | Perfil o Cliente | Reserva | Atencion | Customer, Booking, WorkSession, Services, Products, Sales, Reminders | ClinicalRecord estricto, inventario avanzado si no vende productos |
| TECH_SERVICE | Cliente | Equipo | Visita o Ingreso | Orden de trabajo | Customer, Subject/Asset, Booking opcional, WorkSession, Products, Inventory, Quotes, Sales, Documents | ClinicalRecord veterinario, recordatorios clinicos |
| HEALTH/DENTAL | Paciente o Responsable | Paciente | Cita | Atencion | Customer, Subject, Booking, WorkSession, SubjectRecord, Documents, Quotes, Sales | Inventario si no maneja insumos, retail directo |
| ACADEMY | Apoderado o Cliente | Alumno | Clase o Reserva | Sesion | Customer, Subject, Booking, WorkSession, Reminders, Documents, Payments futuro | Inventory, Product catalog salvo materiales, ClinicalRecord clinico |

## 7. Que NO se hara ahora

Queda explicitamente fuera de este giro documental:

- landing publica;
- CMS de landing;
- portal cliente;
- multi-sucursal;
- planes comerciales;
- superadmin SaaS;
- WhatsApp API;
- SII/facturacion;
- ecommerce completo;
- modo offline;
- automatizaciones;
- marketing;
- gift cards/membresias;
- motor 100% dinamico de entidades;
- cambio de stack;
- migraciones Prisma;
- renombres de rutas, endpoints, modulos o tablas;
- cambios funcionales en backend o frontend.

## 8. Impactos grandes de migracion

Una migracion real de nombres VetLite a LiteCore afecta muchas capas. Debe
planificarse antes de tocar codigo.

El plan tecnico ejecutable queda registrado en
`docs/LITECORE_MIGRATION_PLAN.md`. Ese documento fija la matriz de renombres,
la estrategia recomendada para Prisma/enums/rutas, el impacto backend/frontend,
los hitos de migracion y los criterios de QA. Esta estrategia sigue siendo la
decision de producto; el plan de migracion es el contrato operativo para
ejecutarla sin romper VetLite.

### Prisma/schema

- Modelos: `Tutor`, `Pet`, `Appointment`, `ClinicalRecord` y relaciones.
- Enums de entidad y documentacion de valores.
- FKs, indices, constraints y triggers asociados a `WorkSession`.
- Seeds y datos demo.
- Migraciones historicas: no deben reescribirse; cualquier cambio debe ser
  nueva migracion incremental.

### Backend

- Modules/controllers/services/DTOs de tutores, mascotas, citas, fichas,
  recordatorios y WorkSessions.
- Rutas HTTP existentes como `/tutors`, `/pets`, `/appointments` y
  `/clinical-records`.
- Swagger/OpenAPI y nombres de schemas.
- Validaciones y mensajes de error.
- Eventos `SystemEvent` y `ActivityLog`.
- Guards de modulos y permisos.

### Frontend

- Pages, routes y cliente API.
- Formularios, labels, tablas, modales, filtros y empty states.
- `navigation-registry.ts` y `App.tsx`.
- Adaptadores de `BusinessSettings.labels`.
- Textos de errores y mensajes de ayuda.

### Enums transversales

Revisar explicitamente:

- `CustomFieldEntityType`.
- `AttachmentEntityType`.
- `ActivityLogEntityType`.
- `DocumentEntityType`.

Estos enums no deben abrirse a strings libres. Si se renombran, debe existir
estrategia de compatibilidad o migracion de datos.

### Auditoria y eventos

- Acciones `SystemEvent`/`ActivityLog` actuales como `pet.created`,
  `appointment.updated`, `clinical_record.created`.
- Metadatas y allowlists visibles.
- Reportes o filtros por entidad.
- Historial existente en datos locales.

### QA y soporte

- Regression-suite.
- `test:qa`.
- Excel QA.
- Swagger.
- Documentacion.
- Datos demo/seed.
- Capturas o evidencia manual si hay cambios UI.

## 9. Estrategia de migracion propuesta

No implementar ahora. Orden recomendado:

### Hito 26.3: plan tecnico de migracion LiteCore detallado

Estado: completado en documentacion.

- Documento central: `docs/LITECORE_MIGRATION_PLAN.md`.
- Se inventariaron nombres, rutas, modelos, enums, DTOs, servicios, tests y
  docs afectados.
- Decision recomendada: migrar por bloques; mantener tablas fisicas al inicio
  mediante mapping Prisma cuando aplique; usar aliases temporales para enums y
  evaluar aliases de rutas segun riesgo.
- Se definieron criterios de QA: regression suite, `test:qa`, frontend
  lint/build, Swagger, labels VetLite, datos demo, Excel QA y docs coherentes.

### Hito 26.4: renombre backend/Prisma por bloque

- Migrar un bloque a la vez, empezando por entidades de menor riesgo si aplica.
- Mantener migraciones incrementales.
- Validar Prisma, Swagger, regression-suite y `test:qa`.
- No mezclar con pagos/caja ni nuevas features.

### Hito 26.5: renombre frontend/rutas/componentes por bloque

- Adaptar cliente API, rutas, paginas y labels.
- Mantener experiencia VetLite visible.
- Revisar responsive y flujos principales.
- Ejecutar QA navegador dirigido.

### Hito 26.6: QA global post migracion

- Regression suite verde.
- `test:qa` verde.
- Excel QA actualizado.
- Swagger revisado.
- Flujos VetLite principales validados: login, tutores, mascotas, citas,
  atenciones, productos, inventario, cotizaciones y ventas backend.

### Luego

La capa comercial y el dashboard ya estan implementados como MVP. La siguiente
prioridad es estabilizar el producto: aislar QA de los datos demo/manuales,
actualizar dependencias de forma controlada y modularizar CSS sin rediseno.

## 10. Limite de instancia actual

LiteCore/VetLite opera hoy como una instancia configurable de un negocio. No
implementa aislamiento de datos, administracion ni facturacion por multiples
empresas; cualquier evolucion a multiempresa/SaaS requiere un contrato de
tenant, migracion de datos, autorizacion y operacion dedicados.

## 11. Criterios de exito

- Regression suite verde.
- `test:qa` verde.
- UI VetLite sigue funcionando con labels veterinarios.
- Nombres internos mas genericos donde se haya decidido migrar.
- Documentacion coherente entre README, roadmap, modelos y handoff.
- Excel QA actualizado.
- Sin perdida de datos locales.
- Sin ruptura de endpoints sin decision explicita.
- Prisma y migraciones bajo control, sin reescritura de historia.
- Swagger consistente con el contrato vigente.
- Auditoria y seguridad conservan metadata segura.
