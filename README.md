# VetLite / LiteCore

Recorrido manual de estabilizacion: [QA por modulos](docs/QA_MANUAL_ESTABILIZACION.md).
Opciones de diseno, sin migracion UI aprobada: [Bootstrap y alternativas](docs/DESIGN_OPTIONS_UI.md).
Estado de la correccion 2FA/CAPTCHA y limites de validacion: [handoff 2026-10-05](docs/handoffs/ESTABILIZACION_SEGURIDAD_QA_2026_10_05_HANDOFF.md).

VetLite es el primer preset vertical veterinario sobre una base reusable llamada LiteCore. LiteCore agrupa el nucleo tecnico y funcional comun para productos Lite de distintos rubros: Auth, usuarios, configuracion, campos personalizados, adjuntos, auditoria, actividad visible, agenda, WorkSessions, catalogos, inventario, documentos, cotizaciones, ventas, pagos internos, caja diaria, dashboard operativo, notificaciones in-app y privacidad MVP. VetLite conserva los labels visibles veterinarios, como Tutor, Mascota, Cita, Atencion y Ficha clinica, mientras la documentacion ordena que partes son core reusable y que partes son verticales del rubro veterinario.

El proyecto ya cuenta con entorno local Docker/PostgreSQL, API NestJS con Prisma y Swagger/OpenAPI, base segura reutilizable, CRUD principal de tutores/mascotas/citas, CRUD operativo de servicios/fichas clinicas/recordatorios, API de `WorkSession` para iniciar, consultar, gestionar servicios, cancelar y completar atenciones reales, MVP de cotizaciones formales/rapidas con PDF comercial no tributario, backend base de productos e inventario con movimientos transaccionales, backend base de ventas internas con pagos/abonos separados y saldo derivado, backend MVP de caja diaria con apertura/cierre, movimientos administrativos, reporte por metodo y pagos asociados a caja abierta, administracion endurecida de usuarios/profesionales, configuracion editable del negocio separada de `.env`, campos personalizados reutilizables integrados visualmente en las seis entidades soportadas, historial visible de actividad por entidad, galeria multimedia reusable sobre `Attachment` con almacenamiento local para MVP, login JWT con password hash Argon2 para el usuario demo, permisos iniciales por rol, recuperacion/reset de password, logout con revocacion simple de JWT, rate limit anti abuso en endpoints sensibles de Auth y un frontend React/Vite operativo, visualmente pulido y con transiciones sobrias para login, dashboard, navegacion principal, pantallas CRUD, galeria completa en Mascotas, agenda visual interna de citas tipo calendario, workspace operativo de Atenciones, pantalla de Cotizaciones, pantalla de Ventas/Pagos, pantalla de Equipo y pantalla administrativa de Configuracion.

El MVP esta cerrado para demo local y portafolio, no para produccion. El estado,
riesgos y backlog vigente estan en
`docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`; la etapa de estabilizacion ya completo
la sincronizacion documental del Hito 32.0, la modularizacion CSS sin rediseno
del Hito 32.1, el aislamiento QA del Hito 32.2 y la actualizacion controlada a
NestJS 11 del Hito 32.3. El backend usa Nest 11.1.28, Express 5.2.1, Config
4.0.4 y Swagger 11.4.5; `npm audit --omit=dev` queda en 0 vulnerabilidades al
2026-07-16.
Las reglas de notificacion ya existen como servicio interno, pero aun requieren
un scheduler persistente; la instancia actual corresponde a un negocio, no a un
SaaS multiempresa.

Hito 26.13 completo QA global del flujo comercial MVP sobre PostgreSQL real:
inventario, cotizaciones, ventas, pagos, caja diaria, atenciones con productos,
permisos, auditoria/privacidad y frontend responsive. La suite automatizada
quedo en `162/162` casos funcionales y `5/5` reglas de configuracion segura; el
QA HTTP integrado y navegador desktop/mobile `390x760` quedaron sin errores de
consola ni overflow global. Se corrigio un bug acotado de build backend
desactivando `incremental` en `tsconfig.build.json`, porque un `.tsbuildinfo`
viejo podia hacer que `npm.cmd run build` no regenerara `dist` tras limpiarlo.

Hito 27.0 completo el diseno tecnico documental de usuarios, roles y permisos
finos en `docs/ROLE_PERMISSION_MODEL.md`. La decision es mantener
`ADMIN/STAFF` como compatibilidad MVP y preparar una capa futura de permisos por
accion, presets por rubro y auditoria especial para acciones sensibles, sin
modificar Prisma, backend funcional ni frontend funcional.

Hito 27.1 agrega la base backend reusable de permisos finos sin cambiar el
modelo de datos: registry canonico tipado en `backend/src/auth/permissions/`,
mapeo derivado `ADMIN/STAFF`, helpers `getRolePermissions`,
`roleHasPermission` y `assertRolePermission`, y regresion automatizada para
permisos criticos. `@Roles(...)` y `RolesGuard` siguen funcionando como la
fuente de autorizacion vigente.

Hito 27.2 expone la matriz read-only de roles y permisos en Equipo: nuevo
endpoint `GET /users/role-permissions` protegido por `ADMIN`, respuesta
derivada desde `getRolePermissions` y metadata segura de presentacion, mas una
seccion frontend compacta que compara `ADMIN` y `STAFF` sin editor de permisos,
roles nuevos ni cambios en `UserRole`.

Hito 27.3 completa QA integral de permisos: base automatizada verde
(`test:regression` `169/169` y config safety `5/5`), validacion HTTP directa
del endpoint read-only, auditoria `auth.role_denied` sin secretos, QA navegador
desktop/mobile `390x760` de Equipo y casos manuales `H27.3-001` a
`H27.3-006` en la matriz Excel. Se corrigio un bug acotado de UI agregando un
bloqueo frontend para `/users` cuando `STAFF` entra por URL directa; el backend
ya respondia `403 AUTH_ROLE_DENIED` y sigue siendo la fuente de autorizacion.

Hito 28.0 completa el diseno tecnico documental de notificaciones y
automatizaciones en `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`. La decision es
partir con notificaciones internas in-app, reglas idempotentes y metadata
segura; email, WhatsApp, SMS y webhooks quedan para fases posteriores con
configuracion explicita.

Hito 28.1 implementa el backend MVP de notificaciones internas: modelo Prisma
`Notification` con enums cerrados, endpoints protegidos `GET /notifications`,
`GET /notifications/:id`, `PATCH /notifications/:id/read` y
`PATCH /notifications/:id/dismiss`, servicio interno reusable con dedupeKey,
metadata acotada, auditoria segura `notification.created/read/dismissed` y
regresion automatizada `NOTIF-001` a `NOTIF-006`. No se implementan frontend,
canales externos, webhooks, jobs ni reglas automaticas todavia.

Hito 28.2 implementa el centro frontend de notificaciones in-app: campana en
topbar con contador de `UNREAD`, panel responsive con filtros por estado,
categoria y severidad, listado seguro sin metadata completa ni `dedupeKey`,
acciones para marcar como leida y descartar, y estados de carga, vacio y error.
No agrega endpoints, reglas automaticas, canales externos ni preferencias.

Hito 28.3 agrega reglas automaticas iniciales como servicio backend interno
invocable por futuros jobs: inventario bajo/sin stock, recordatorio vencido,
cita proxima `SCHEDULED` sin confirmar y venta `PENDING` antigua. Las reglas
crean notificaciones in-app para `ADMIN` mediante `createOrUpdateByDedupeKey`,
mantienen metadata segura, registran auditoria de sync y no agregan endpoint,
scheduler persistente, canales externos ni frontend nuevo.

Hito 28.4 completa QA integral de notificaciones: base automatizada verde
(`test:regression` `181/181` y config safety `5/5`), QA HTTP directo de
permisos `ADMIN/STAFF`, visibilidad, filtros, acciones `read`/`dismiss`,
idempotencia, validacion y respuesta sin secretos; QA navegador desktop y
responsive `390x760` del centro in-app sin errores de consola ni overflow. No
se agregaron funcionalidades, canales externos, scheduler, migraciones ni
fixes funcionales.

Hito 29.0 completa el diseno tecnico documental de reportes y dashboard
operativo en `docs/REPORTS_DASHBOARD_MODEL.md`. Se define que debe mostrar el
dashboard diario, que reportes MVP conviene priorizar, fuentes de datos,
permisos `ADMIN/STAFF`, permisos futuros `reports.view` y
`exports.personal_data`, endpoints futuros, privacidad, exportaciones y
criterios de exactitud. No se modifico Prisma, backend funcional ni frontend
funcional.

Hito 29.1 implementa el backend MVP read-only `GET /reports/dashboard`.
Devuelve un resumen diario agregado de caja, ventas confirmadas, ventas
pendientes, pagos activos/anulados, inventario, agenda/atenciones y
notificaciones. El rango usa dia UTC del servidor con inicio inclusivo y fin
exclusivo; `ADMIN` recibe la vista completa y `STAFF` recibe una variante
operativa acotada con ventas/pagos asignados o propios y datos sensibles de
caja enmascarados. No agrega frontend, exportaciones, tablas ni migraciones.

Hito 29.2 conecta el Dashboard frontend con `GET /reports/dashboard`.
`/` muestra estado del dia, caja, ventas/pagos, inventario, operaciones,
notificaciones y sesion usando datos agregados del backend, con loading,
error/reintento, estados vacios y responsive `390x760`. La UI no calcula
diferencias, no trata ventas pendientes como ingreso confirmado y muestra
`No disponible para tu rol` cuando el backend enmascara campos sensibles.
No agrega endpoints, Prisma, migraciones, exportaciones ni reportes
detallados.

Hito 30.0 completa el diagnostico tecnico documental de privacidad y datos
personales en `docs/PRIVACY_DATA_PROTECTION_MODEL.md`. Se inventarian datos
personales directos, indirectos, potencialmente sensibles, secretos tecnicos y
datos financieros/comerciales; se mapean pantallas/endpoints, riesgos,
minimizacion, auditoria, derechos de titulares, bloqueo/anonimizacion,
retencion, proveedores, politica configurable y plan MVP 30.1 a 30.7. No se
modifico Prisma, backend funcional, frontend funcional, permisos ni `.env`.

Hito 30.1 completa el catalogo tecnico de finalidades de datos personales en
`docs/PRIVACY_DATA_CATALOG.md`. El documento baja el diagnostico a una matriz
por entidad/campo con clasificacion, finalidad tecnica, origen,
obligatoriedad, roles visibles, exportacion futura, retencion,
bloqueo/anonimizacion, riesgos y notas de validacion legal. Tambien deja
reglas de minimizacion, exportacion, bloqueo, campos excluidos de logs/reportes
y checklist para nuevas features. No modifica Prisma, backend/frontend
funcional, permisos ni `.env`.

Hito 30.2 implementa configuracion MVP de privacidad por negocio integrada a
`BusinessSettings`: nuevo `privacySettings` JSON estructurado con contacto de
privacidad, email, version/fecha de politica, finalidades activas, proveedores,
canales, retencion general e instrucciones para solicitudes. `GET
/business-settings` devuelve defaults no secretos a usuarios autenticados y
`PATCH /business-settings` sigue reservado a `ADMIN`; la UI `/settings` agrega
seccion Privacidad con aviso `Texto sujeto a validacion legal`. La auditoria
registra `business_settings.privacy_updated` con campos cambiados, flags y
conteos, sin guardar textos largos, emails completos ni payload completo.

Hito 30.3A implementa el backend MVP `PrivacyRequest` en
`/privacy-requests` para registrar y gestionar solicitudes internas de derechos
de titulares. `ADMIN` puede crear, listar, ver detalle y actualizar estado,
notas internas o resumen de resolucion; `STAFF` recibe `403`. El backend deriva
`createdById`, `resolvedAt` y `resolvedById`, exige `resolutionSummary` para
`COMPLETED`/`REJECTED`, bloquea reaperturas desde estados terminales y audita
`privacy_request.created/updated/status_changed` con metadata minima. No
implementa exportacion, bloqueo, supresion, anonimizacion, portal publico ni
emails.

Hito 30.3B agrega el frontend administrativo `/privacy-requests` para
solicitudes de titulares. La navegacion muestra `Privacidad` solo a `ADMIN`;
`STAFF` queda bloqueado por UI y el backend conserva el `403`. La pantalla
lista, filtra por estado/tipo/busqueda/cliente, crea solicitudes, abre detalle
y actualiza estado, notas internas, vencimiento operativo y resumen de
resolucion. Para `COMPLETED` y `REJECTED` exige resumen antes de guardar; los
estados terminales bloquean visualmente cambios de estado. La UI muestra
`Gestion operativa. Plazos y resoluciones requieren validacion legal.` y no
implementa exportacion, bloqueo, supresion, anonimizacion, portal publico,
adjuntos/documentos de identidad ni emails.

Hito 30.4A agrega el backend MVP de exportacion JSON de datos personales:
`GET /privacy-requests/:id/export` queda protegido por JWT y rol `ADMIN`,
exige que la solicitud tenga `customerId`, arma un paquete versionado `1.0`
con cliente/titular, sujetos, citas, fichas, recordatorios, atenciones,
cotizaciones, ventas, pagos, metadata de documentos y adjuntos, y solicitudes
previas del mismo cliente. La respuesta omite credenciales, hashes tecnicos,
localizadores internos de archivos, binarios, snapshots de documentos,
metadata cruda de auditoria y valores personalizados sin clasificacion. La
auditoria registra `privacy_request.export_generated` con IDs, `requestId`,
actor y conteos por seccion, sin copiar datos personales completos. Es una
exportacion operativa preparada tecnicamente y requiere validacion legal antes
de entrega formal.

Hito 30.4B agrega en `/privacy-requests` la accion administrativa
`Descargar exportacion JSON`. La UI muestra el boton solo como flujo operativo
para `ADMIN`, exige cliente vinculado, advierte que el contenido debe revisarse
antes de entrega formal y descarga un `.json` con `version`, `privacyRequest`,
`sections` y `excluded` sin guardar el paquete en `localStorage`, imprimirlo en
consola ni mostrar datos sensibles completos en pantalla. No agrega Excel, PDF,
email, portal publico, bloqueo, supresion ni anonimizacion.

Hito 30.5A agrega backend MVP para bloqueo operativo y anonimizacion MVP del
registro maestro de cliente. `Tutor` incorpora `TutorPrivacyStatus`
(`ACTIVE`, `BLOCKED`, `ANONYMIZED`) y campos de trazabilidad de bloqueo/
anonimizacion. Los endpoints ADMIN-only
`POST /privacy-requests/:id/block-customer` y
`POST /privacy-requests/:id/anonymize-customer` exigen solicitud con
`customerId`, actuan en transaccion, derivan actor desde JWT y auditan
`privacy_request.customer_blocked` /
`privacy_request.customer_anonymized` sin PII completa. La anonimizacion
minimiza solo el registro maestro actual (`Cliente Anonimizado`, email/
direccion/notas nulos y telefono obligatorio neutral), conserva IDs y
relaciones, y no borra ventas, pagos, caja, cotizaciones, atenciones,
documentos, adjuntos, auditoria ni snapshots. Historicos y snapshots pueden
conservarse por trazabilidad; requiere validacion legal.

Hito 30.5B agrega en `/privacy-requests` la UI ADMIN para ejecutar bloqueo
operativo y anonimizacion MVP del registro maestro actual mediante
`POST /privacy-requests/:id/block-customer` y
`POST /privacy-requests/:id/anonymize-customer`. El detalle de solicitud
muestra `Acciones de datos`, estado de privacidad del cliente cuando esta
disponible, confirmaciones explicitas, estados de carga/exito/error y bloqueo
cuando no hay `customerId`. Tras anonimizar se invalidan caches relacionadas
para no seguir mostrando nombre/contacto maestro antiguo. Se mantiene la
advertencia de que historicos y snapshots pueden conservarse por trazabilidad y
que requiere validacion legal.

Hito 30.6 completa QA integral de privacidad. Se validaron Prisma, backend,
frontend, busquedas de fugas obvias, API real con Auth activa y UI
`/privacy-requests` en desktop y `390x760`. La regresion queda en `216/216`,
config safety en `5/5`, exportacion JSON sin `passwordHash`, `tokenHash`,
`jtiHash`, `storageKey`, JWT ni base64, acciones sensibles reservadas a
`ADMIN`, bloqueo/anonimizacion preservando sujeto, cita y ficha, y
documentacion/matriz QA alineadas. Quedan como backlog no bloqueante:
enforcement transversal de clientes bloqueados, revision legal formal,
exportaciones Excel/PDF, portal publico, emails/notificaciones, clasificacion
de campos personalizados y anonimizacion mas profunda por rubro.

Hito 31.0 completa el QA global de cierre del MVP base LiteCore/VetLite. Se
validaron Prisma, backend, frontend, Auth, roles, navegacion, operacion base,
flujo comercial, plataforma reusable, privacidad, busquedas de seguridad, API
real y navegador desktop/mobile `390x760`. No se detectaron bugs bloqueantes ni
fugas funcionales de `storageKey`, `snapshot`, hashes, JWT o base64 en las
superficies revisadas. El MVP base se considera cerrable tecnicamente para demo
y portafolio local; antes de produccion quedan como backlog no bloqueante la
revision legal formal, despliegue/backup/monitoring, hardening de sesiones,
storage externo, reportes detallados, integraciones externas y enforcement
transversal de clientes bloqueados si se decide.

Hito 31.1 agrega `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md` como documento final de
alcance y backlog priorizado. Deja una foto oficial del MVP base: que incluye,
que se puede demoear hoy, que queda fuera, como ejecutar QA manual y que falta
antes de produccion. Es una guia de decision/producto para cerrar demo local y
portafolio sin convertir el backlog en promesas.

Hitos 26.4A, 26.4B, 26.4C, 26.4D, 26.4E, 26.5A, 26.5B, 26.5C, 26.5D, 26.5E, 26.5G, 26.6B, 26.6C, 26.6D y 26.6E agregan el primer bloque tecnico seguro del giro
LiteCore: preset versionado `VET`, registry de labels/navegacion preparado para
`Customer`, `Subject`, `Booking` y `SubjectRecord`, alias backend `/customers`
para empezar `Tutor -> Customer` sin romper `/tutors`, y alias backend
`/subjects` para empezar `Pet -> Subject` sin romper `/pets`, y alias backend
`/bookings` para empezar `Appointment -> Booking` sin romper `/appointments`,
y alias backend `/subject-records` para empezar `ClinicalRecord ->
SubjectRecord` sin romper `/clinical-records`, mas aliases frontend en
`vetlite-api.ts` para consumir `/customers`, `/subjects`, `/bookings` y
`/subject-records`, y la pantalla de Tutores ya consume internamente
`customersApi` contra `/customers`, mientras la pantalla de Mascotas ya consume
internamente `subjectsApi` contra `/subjects` sin cambiar sus rutas ni
experiencias visibles, y la pantalla de Citas ya consume internamente
`bookingsApi` contra `/bookings` sin cambiar la ruta `/appointments`, labels,
calendario ni experiencia visible, y la pantalla de Fichas clinicas ya consume
internamente `subjectRecordsApi` contra `/subject-records` sin cambiar la ruta
`/clinical-records`, labels, formularios ni experiencia visible.
En `/subjects`,
`customerId` se acepta como alias temporal de `tutorId`, pero la persistencia
sigue usando `Pet.tutorId`; en `/bookings`, `subjectId` se acepta como alias
temporal de `petId`, pero la persistencia sigue usando `Appointment.petId`.
En `/subject-records`, `subjectId` se acepta como alias temporal de `petId`,
pero la persistencia sigue usando `ClinicalRecord.petId`.
VetLite sigue visible con Tutores, Mascotas, Citas, Fichas clinicas,
Atenciones, Servicios, Productos, Cotizaciones, Ventas, Recordatorios, Equipo
y Configuracion. Hito 26.5G completo el QA runtime pendiente con
Docker/PostgreSQL real: `db:check`, `prisma migrate status`, lint/build
backend/frontend, `test:regression` (`135/135`), `test:qa`, HTTP
alias/legacy con Auth/rate limit/Swagger activos y QA navegador
desktop/mobile `390x760` sin errores de consola ni overflow global. Las demas pantallas aun no migradas siguen usando wrappers legacy
para mantener query keys y comportamiento estable; la capa neutral queda lista
para una migracion gradual posterior.

Hito 26.6B agrego aliases LiteCore a los enums transversales Prisma
`CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y
`DocumentEntityType`: `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`.
La migracion `add_litecore_enum_aliases` solo ejecuta `ALTER TYPE ... ADD
VALUE`, sin backfill ni retiro de valores legacy. Backend acepta legacy y
aliases nuevos en custom fields, attachments, activity logs y documents,
resolviendo contra las tablas fisicas actuales (`Tutor`, `Pet`, `Appointment`
y `ClinicalRecord`). Frontend, labels visibles, rutas principales y snapshots
historicos se mantienen sin cambios.

Hito 26.6C cambia el frontend de campos personalizados de las entidades
principales para crear y guardar con aliases LiteCore: `CUSTOMER`, `SUBJECT`,
`BOOKING` y `SUBJECT_RECORD`. La UI sigue mostrando labels VetLite
Tutores/Mascotas/Citas/Fichas clinicas y mantiene lectura dual con los valores
legacy `TUTOR`, `PET`, `APPOINTMENT` y `CLINICAL_RECORD` para no ocultar datos
existentes antes del backfill. `SERVICE` y `REMINDER` no cambian.

Hito 26.6D cambia activity timeline y adjuntos de entidades principales hacia
LiteCore: Tutores/Mascotas/Citas/Fichas clinicas consultan historial con
`CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`, y la galeria de Mascotas
sube adjuntos como `SUBJECT`. Backend conserva compatibilidad `PET/SUBJECT`
para listar adjuntos, foto principal y bloqueo de borrado de mascotas, sin
backfill ni cambios de labels/rutas visibles.

Hito 26.6E cambia documentos/PDF de recetas para que el frontend genere y
liste por `SUBJECT` y relacione fichas con `SUBJECT_RECORD`. Backend conserva
compatibilidad de lectura `PET/SUBJECT` y generacion legacy
`PET/CLINICAL_RECORD`; los snapshots historicos no se reescriben y la receta
VET mantiene labels visibles de Mascota, Ficha clinica, Receta y Tutor.

Hito 26.6G ejecuta el backfill controlado de enums LiteCore en datos locales.
El script `backend/scripts/litecore-enum-backfill.ts` corre en dry-run por
defecto, exige preflight sin colisiones y usa una transaccion para convertir
columnas consultables de `TUTOR/PET/APPOINTMENT/CLINICAL_RECORD` hacia
`CUSTOMER/SUBJECT/BOOKING/SUBJECT_RECORD`. No reescribe
`GeneratedDocument.snapshot`, `ActivityLog.action`, titulos, descripciones,
metadata ni `SystemEvent`.

## Documentacion del proyecto

La documentacion base vive en `docs/` y permite entender VetLite como producto, arquitectura y base reutilizable:

- `docs/PROJECT_BRIEF.md`: idea, cliente inicial, MVP y alcance.
- `docs/PRODUCT_VISION.md`: vision de producto y forma de presentarlo laboralmente.
- `docs/ARCHITECTURE.md`: arquitectura actual con referencias arc42 y diagramas C4 simples.
- `docs/LITECORE_STRATEGY.md`: decision estrategica de LiteCore como base reusable y VetLite como preset VET inicial.
- `docs/LITECORE_MIGRATION_PLAN.md`: plan tecnico ejecutable para migrar nombres VetLite hacia LiteCore por bloques.
- `docs/ROLE_PERMISSION_MODEL.md`: diseno tecnico de permisos finos, roles base, presets por rubro, matriz de permisos y plan incremental.
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`: diseno tecnico de notificaciones internas, reglas automaticas, canales futuros, privacidad e idempotencia.
- `docs/REPORTS_DASHBOARD_MODEL.md`: contrato tecnico de dashboard operativo,
  reportes MVP, permisos, endpoints futuros, exportaciones y exactitud.
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`: diagnostico tecnico de privacidad y
  datos personales, inventario, riesgos, minimizacion, derechos de titulares,
  retencion, proveedores y plan MVP.
- `docs/PRIVACY_DATA_CATALOG.md`: catalogo tecnico por entidad/campo con
  finalidades, origen, obligatoriedad, roles visibles, exportacion, retencion,
  bloqueo/anonimizacion, riesgos y validacion legal.
- `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`: diagnostico, comando y resultado del backfill controlado de enums LiteCore.
- `docs/DOMAIN_MODEL.md`: entidades, relaciones y reglas del dominio.
- `docs/SECURITY_CHECKLIST.md`: checklist de seguridad basada en OWASP.
- `docs/REUSABLE_SYSTEMS.md`: capacidades reutilizables mas alla de veterinarias.
- `docs/REPORTING_AND_METRICS.md`: metricas, reportes y dashboard inicial.
- `docs/DOCUMENTATION_GUIDE.md`: orden recomendado de lectura y futura exportacion a PDF/Word.
- `docs/MANUAL_TESTING_GUIDE.md`: guia para ejecutar pruebas manuales y automatizadas.
- `docs/WEB_APPLICATION_STANDARDS.md`: estados y comportamientos minimos de una aplicacion Lite profesional.
- `docs/OPERATIONAL_ARCHITECTURE.md`: mapa entre plataforma tecnica, flujos operativos reusables y proximos hitos funcionales.
- `docs/WORK_SESSION_MODEL.md`: decisiones y limites de la base reusable para consultas reales.
- `docs/QUOTATION_MODEL.md`: diseno tecnico propuesto para cotizaciones formales, cotizacion rapida y futura conexion comercial.
- `docs/INVENTORY_MODEL.md`: diseno tecnico propuesto para productos, stock y movimientos de inventario.
- `docs/OPERATIONAL_LINKS_MODEL.md`: contrato de Hito 25.0 para conectar atenciones, cotizaciones e inventario sin ventas/pagos/caja.
- `docs/SALES_PAYMENTS_CASH_MODEL.md`: diseno tecnico propuesto para ventas internas, pagos, abonos, saldos y caja diaria.
- `docs/CASH_REGISTER_MODEL.md`: diseno tecnico especifico de caja diaria, apertura, cierre, movimientos administrativos, asociacion con pagos y auditoria segura.
- `docs/VetLite_QA_Test_Cases.xlsx`: matriz editable de casos, resultados esperados, comentarios y evidencia.
- `docs/adr/0001-use-nestjs-prisma-postgresql.md`: primera decision arquitectonica registrada.
- `docs/CHAT_HANDOFF.md`: formato para reportar avances entre chats.
- `docs/SESSION_HANDOFF.md`: instantánea reemplazable de la última sesión y siguiente paso conocido.

## Requisitos

- Git
- Node.js
- WSL2 con Ubuntu
- Docker Desktop con integracion WSL activa

## Primer entorno local

Levantar base de datos y Adminer:

```bash
docker compose up -d
```

PostgreSQL queda disponible para herramientas del host en:

```text
127.0.0.1:5433
```

Dentro de Docker, otros contenedores siguen usando el nombre del servicio y el puerto interno:

```text
postgres:5432
```

Ver estado de los contenedores:

```bash
docker compose ps
```

Ver logs de PostgreSQL:

```bash
docker compose logs postgres
```

Detener servicios:

```bash
docker compose down
```

## Acceso a Adminer

Abrir:

```text
http://localhost:8080
```

Datos de conexion:

```text
Sistema: PostgreSQL
Servidor: postgres
Usuario: vetlite
Contrasena: vetlite_dev_password
Base de datos: vetlite
```

## Backend API

Entrar a la carpeta del backend:

```bash
cd backend
```

Instalar dependencias:

```bash
npm.cmd install
```

## Revision QA integral

La QA automatizada valida los contratos principales sin leer ni modificar los
datos demo/manuales:

```powershell
cd backend
npm.cmd run test:qa
```

`test:qa` valida que `DATABASE_URL` apunte a PostgreSQL local, genera
internamente una base vacia con prefijo `litecore_qa_`, aplica las migraciones
reales y ejecuta todas las comprobaciones con esa URL. La base temporal se
elimina en un bloque `finally` tanto en exito como en fallo; el runner solo
permite borrar nombres generados que cumplan su patron QA cerrado y nunca
imprime credenciales. `test:regression` esta protegido y solo puede ejecutarse
dentro de este runner.

El comando comprueba:

- Lint/build del backend y conexion al PostgreSQL temporal.
- Esquema, aplicacion y estado de migraciones Prisma.
- Lint y build del frontend.
- Pruebas funcionales de API, Auth, roles, usuarios, CRUD, WorkSessions, modulos, campos personalizados, adjuntos, documentos, cotizaciones con productos, productos, inventario, ventas, auditoria y privacidad.
- Restricciones de integridad en base de datos (`INT-001` a `INT-006`): ventas, pagos, caja, citas superpuestas (incluidas peticiones simultaneas) y dia de reportes en la zona horaria del negocio.
- 5 pruebas de configuracion segura para produccion y modo demo.

`npm run test:business-day` prueba sin base de datos el calculo del dia de
negocio en `BusinessSettings.timeZone` (incluidos los cambios de horario de
Chile); `test:qa` tambien lo ejecuta.

Antes de aplicar la migracion `20261020120000_add_money_integrity_and_agenda_guards`
sobre una base con datos (demo o real), ejecutar el preflight read-only. Lista
las filas que harian fallar las nuevas restricciones de ventas, pagos, caja y
citas superpuestas, y termina con codigo 1 si encuentra alguna:

```bash
cd backend
npm run preflight:integrity-constraints
```

El reporte JSON tecnico se genera en `backend/test-results/` y queda ignorado
por Git. Para pruebas manuales, usar `docs/VetLite_QA_Test_Cases.xlsx`, que
incluye resultado esperado, comentarios, evidencia y estado por caso.

Preflight read-only y backfill controlado de enums LiteCore:

```powershell
cd backend
npm.cmd run preflight:litecore-enum-backfill
npm.cmd run backfill:litecore-enum -- --dry-run
npm.cmd run backfill:litecore-enum -- --apply
```

El preflight imprime conteos, colisiones y riesgos para
`CustomFieldDefinition`, `CustomFieldValue`, `Attachment`,
`GeneratedDocument` y `ActivityLog`; no modifica datos ni ejecuta SQL mutante.
El backfill es dry-run por defecto y solo muta con `--apply`, dentro de una
transaccion, si no hay colisiones bloqueantes.

Generar Prisma Client:

```bash
npm.cmd run prisma:generate
```

Probar conexion a PostgreSQL:

```bash
npm.cmd run db:check
```

Crear o aplicar migraciones de base de datos:

```bash
npm.cmd run prisma:migrate
```

Cargar datos demo:

```bash
npm.cmd run db:seed
```

Abrir Prisma Studio para mirar datos:

```bash
npm.cmd run prisma:studio
```

Compilar y verificar TypeScript:

```bash
npm.cmd run lint
npm.cmd run build
```

### Configuracion central del backend

La API carga `.env` desde `backend/` con `@nestjs/config` y transforma los valores en una configuracion tipada en `backend/src/config/app.config.ts`.

Archivo local recomendado:

```text
backend/.env
```

Archivo versionado como plantilla:

```text
backend/.env.example
```

Variables principales:

```text
DEMO_ADMIN_PASSWORD=
APP_ENV=development
PORT=3000
AUTH_ENABLED=0
AUTH_REQUIRE_2FA=0
AUTH_2FA_METHOD=none
JWT_SECRET=
JWT_EXPIRES_IN=1h
CAPTCHA_ENABLED=0
CAPTCHA_PROVIDER=none
CAPTCHA_AFTER_FAILED_LOGINS=5
RATE_LIMIT_ENABLED=1
RATE_LIMIT_WINDOW_SECONDS=60
RATE_LIMIT_AUTH_MAX_ATTEMPTS=5
SWAGGER_ENABLED=1
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

Los flags usan `0/1` en `.env`, pero el backend los convierte a booleanos reales. Por ejemplo, `SWAGGER_ENABLED=0` desactiva `/api/docs` y `/api/docs-json`; `CORS_ORIGINS` acepta origenes separados por coma.

2FA y CAPTCHA no estan implementados: `AUTH_REQUIRE_2FA=1` o `CAPTCHA_ENABLED=1` impiden el arranque con un error explicito, aunque el metodo/proveedor sea valido. Mantener ambos en `0`. Con `APP_ENV=production`, `RATE_LIMIT_ENABLED` debe ser `1`.

`AUTH_ENABLED=1` exige `Authorization: Bearer <token>` en rutas protegidas como `/tutors`, `/customers`, `/pets`, `/subjects`, `/appointments`, `/bookings`, `/work-sessions`, `/users`, `/services`, `/products`, `/inventory`, `/clinical-records`, `/subject-records`, `/reminders`, `/business-settings`, `/custom-fields`, `/attachments` y `/activity`. Con auth activa, `GET`, `POST` y `PATCH` requieren un usuario autenticado; `DELETE` requiere rol `ADMIN` en los CRUD principales. `WorkSessions` exige un actor autenticado incluso en modo demo local y acepta solo `ADMIN` o `STAFF`. En usuarios, administrar `/users` requiere `ADMIN`; `/users/professionals` permite `ADMIN` o `STAFF` para selectores operativos y devuelve solo usuarios activos. Productos permite lectura a `ADMIN` y `STAFF`, incluyendo `GET /inventory/summary`, pero crear/editar/desactivar productos, categorias, proveedores y ejecutar movimientos de inventario requiere `ADMIN`. En configuracion del negocio, `PATCH /business-settings` requiere `ADMIN`. En campos personalizados, crear/editar/borrar definiciones requiere `ADMIN` y guardar valores requiere usuario autenticado. Adjuntos requiere usuario autenticado para listar, subir, marcar principal, obtener archivo y eliminar. El historial visible de `/activity/:entityType/:entityId` requiere usuario autenticado. `AUTH_ENABLED=0` deja las demas rutas y permisos abiertos solo para desarrollo/demo local; con `APP_ENV=production`, la API exige `AUTH_ENABLED=1`.

`JWT_SECRET` firma los tokens de login y validacion de rutas protegidas. En desarrollo local, si no se define, la API usa un valor placeholder no apto para produccion; en `APP_ENV=production` es obligatorio. `JWT_EXPIRES_IN` define la duracion del token, por ejemplo `1h`.

`RATE_LIMIT_ENABLED=1` aplica limite de intentos a `POST /auth/login`, `POST /auth/logout`, `POST /auth/password-reset/request` y `POST /auth/password-reset/confirm`. Por defecto permite 5 intentos por ventana de 60 segundos. Si se supera el limite, la API responde `429 RATE_LIMIT_EXCEEDED`, registra `auth.rate_limit_exceeded` como evento `SECURITY` y no guarda passwords ni tokens en metadata. Para demo local puede desactivarse con `RATE_LIMIT_ENABLED=0`; para produccion multi-instancia se recomienda reemplazar la memoria local por Redis u otro store compartido.

`DEMO_ADMIN_PASSWORD` es opcional y solo lo usa `npm.cmd run db:seed` para generar el `passwordHash` del usuario demo `admin@vetlite.local`. Si queda vacio, el seed genera un hash Argon2 desde una clave aleatoria no impresa; no existe columna ni campo `password` en texto plano.

### Configuracion del negocio

La configuracion editable del negocio vive en base de datos, separada de las variables tecnicas `.env`.

Modelo principal:

```text
BusinessSettings
```

Esta tabla singleton guarda:

- nombre del negocio y datos de contacto.
- moneda (`currencyCode`) y zona horaria (`timeZone`).
- configuracion visual futura: `logoUrl`, `primaryColor` y `secondaryColor`.
- nombres visibles para tutor, mascota, cita, servicio, ficha clinica y recordatorio.
- flags de modulos: el seed demo activa agenda, inventario, ventas, campos personalizados y documentos; reportes queda desactivado. Cotizaciones conserva su flag con valor predeterminado activo. Pagos y caja dependen del modulo Ventas (no tienen flag propio desde la tarjeta 11).
- 2FA y CAPTCHA aparecen no disponibles y no se pueden activar. La API rechaza `true` con `400 SECURITY_FEATURE_UNAVAILABLE`. Preferencias antiguas guardadas como activas se informan en `security.unsupportedConfiguredFeatures`, sin afirmar proteccion efectiva; un ADMIN puede guardarlas explicitamente como `false`. Recuperacion de clave no es configurable desde esta pantalla: el campo legacy `passwordResetEnabled` no controla los endpoints Auth y ya no se ofrece como interruptor.

El seed carga la fila demo `default` con `VetLite Demo`, moneda `CLP`, zona horaria `America/Santiago`, agenda activa y campos personalizados activos. Estos flags de negocio no reemplazan los flags tecnicos de runtime como `AUTH_ENABLED`, `CAPTCHA_ENABLED` o `SWAGGER_ENABLED`.

Endpoints:

```text
GET /business-settings
PATCH /business-settings
```

Con `AUTH_ENABLED=1`, consultar requiere usuario autenticado y editar requiere rol `ADMIN`. `PATCH /business-settings` valida el payload con DTOs, actualiza solo la fila singleton `default` y registra `business_settings.updated` en `SystemEvent` con los campos cambiados. La pantalla `/settings` consume estos endpoints contra el backend real. No hay subida real de logo todavia y esta configuracion no toca `.env`.

### Campos personalizados

Los campos personalizados permiten que el negocio agregue datos extra sin modificar columnas de `Tutor`, `Pet`, `Appointment`, `Service`, `ClinicalRecord` o `Reminder`.

Modelos principales:

```text
CustomFieldDefinition
CustomFieldValue
```

`CustomFieldDefinition` guarda la definicion del campo: entidad (`TUTOR`, `PET`, `APPOINTMENT`, `SERVICE`, `CLINICAL_RECORD` o `REMINDER`), `key` tecnica, `label` visible, tipo (`TEXT`, `NUMBER`, `BOOLEAN`, `DATE` o `SELECT`), requerido, activo, opciones de select y orden.

`CustomFieldValue` guarda el valor de una definicion para un registro concreto mediante `entityType` + `entityId`. Como el valor puede apuntar a distintas tablas, la integridad del registro destino se valida desde el servicio antes de escribir.

Endpoints:

```text
GET /custom-fields/definitions
GET /custom-fields/definitions/:id
POST /custom-fields/definitions
PATCH /custom-fields/definitions/:id
DELETE /custom-fields/definitions/:id
GET /custom-fields/values/:entityType/:entityId
PUT /custom-fields/values/:entityType/:entityId
```

Con `AUTH_ENABLED=1`, las rutas requieren JWT. Crear, actualizar y borrar definiciones requiere rol `ADMIN`; guardar valores requiere usuario autenticado. `DELETE /custom-fields/definitions/:id` borra fisicamente solo si la definicion no tiene valores; si ya tiene valores, la desactiva con `active=false`.

Ejemplo de guardado de valores:

```json
{
  "values": {
    "microchip_number": "CHIP-123",
    "sterilized": true
  }
}
```

La API valida que la `key` sea segura, que `SELECT` tenga opciones, que los valores calcen con el tipo del campo y que la metadata de auditoria no guarde valores personalizados completos.

En el frontend, `/custom-fields` lista definiciones de campos personalizados, permite a usuarios `ADMIN` crear, editar y activar/desactivar definiciones, y bloquea la administracion para `STAFF`. `CustomFieldValuesSummary` y `CustomFieldValuesEditor` se reutilizan en Tutores, Mascotas, Citas, Servicios, Fichas clinicas y Recordatorios. Las tablas muestran hasta tres valores y un contador `+N` para evitar saturacion; el editor generico respeta labels, orden, campos activos, requeridos y tipos `TEXT`, `NUMBER`, `BOOLEAN`, `DATE` y `SELECT`. En Citas tambien puede abrirse desde el formulario de edicion de un evento del calendario.

### Historial visible de actividad

El historial visible de actividad esta separado de `SystemEvent`. `SystemEvent` se mantiene como auditoria tecnica interna, seguridad y trazabilidad; `ActivityLog` guarda eventos pensados para experiencia de usuario, con `title` legible y metadata acotada.

Modelo principal:

```text
ActivityLog
```

Campos principales:

- `entityType`: `TUTOR`, `PET`, `APPOINTMENT`, `SERVICE`, `CLINICAL_RECORD`, `REMINDER` o `CUSTOM_FIELD`.
- `entityId`: id concreto de la entidad.
- `actorUserId`: usuario que ejecuto la accion cuando hay JWT.
- `action`: nombre tecnico estable, por ejemplo `pet.created` o `custom_field_values.updated`.
- `title`: texto corto visible, por ejemplo `Se creo la mascota Luna.`
- `description`: detalle visible opcional.
- `metadata`: JSON seguro para UI, sin notas, diagnostico, tratamiento ni valores personalizados completos.
- `createdAt`: fecha de la actividad.

Endpoint:

```text
GET /activity/:entityType/:entityId
```

Devuelve las ultimas 100 actividades de la entidad, ordenadas desde la mas reciente. Con `AUTH_ENABLED=1`, requiere JWT.

En frontend, el componente reusable `ActivityTimeline` abre el historial desde Tutores, Mascotas, Citas, Servicios, Fichas clinicas y Recordatorios. Muestra accion, descripcion, fecha/hora, responsable cuando existe y solo metadata incluida en una allowlist visual. No renderiza metadata arbitraria, IDs tecnicos, valores personalizados completos, notas clinicas, diagnostico, tratamiento, tokens, hashes, secretos ni `storageKey`. La respuesta de `/activity` incluye el nombre publico del actor para evitar mostrar solo un ID.

### Archivos adjuntos

La base reusable de adjuntos vive en el modelo `Attachment`. Guarda metadata del archivo y una `storageKey` generada por el backend; no guarda bytes ni base64 en tablas de negocio como `Pet`.

Campos principales:

- `entityType` y `entityId`: referencia polimorfica al registro propietario.
- `category`: clasificacion del adjunto, por ejemplo `PHOTO`, `DOCUMENT`, `PRESCRIPTION`, `CONSENT`, `EXAM` u `OTHER`.
- `fileName`, `mimeType`, `sizeBytes`: metadata del archivo.
- `storageKey`: ruta logica interna bajo almacenamiento local.
- `isPrimary`: marca un adjunto principal dentro de una entidad/categoria.
- `createdAt`: fecha de carga.

En el MVP los archivos se guardan en `backend/uploads/`, carpeta ignorada por Git. La API no expone rutas internas: devuelve `fileUrl` como endpoint seguro (`/attachments/:id/file`) y ese endpoint requiere JWT cuando `AUTH_ENABLED=1`. La carga generica acepta JPEG, PNG, WebP y PDF hasta 5 MB, valida que firma binaria y MIME coincidan, y exige imagen para categoria `PHOTO`. Las imagenes visuales ademas deben decodificarse completamente con Sharp y no superar 40 megapixeles antes de persistirse.

Para la foto principal de mascota, `POST /attachments/pets/:id/main-photo` acepta JPEG, PNG o WebP hasta 5 MB, guarda el archivo localmente, marca ese adjunto como principal y desmarca fotos principales anteriores de la misma mascota. Solo un adjunto visual `PHOTO` puede marcarse principal. Las operaciones de adjuntos registran `SystemEvent` y, cuando aplica a una entidad visible como `PET`, tambien `ActivityLog` sin guardar contenido del archivo.

El frontend reusable `AttachmentGallery` lista archivos por `entityType` + `entityId`, carga imagenes autenticadas, destaca la foto principal, muestra miniaturas, abre lightbox/carrusel con teclado, permite subir, marcar principal y eliminar con confirmacion. Los archivos no visuales muestran nombre, categoria, tamano y descarga autenticada sin intentar renderizarlos como imagen. La primera integracion completa vive dentro de la edicion de Mascotas y deja el componente preparado para otras entidades.

### Atenciones / WorkSession

`Appointment` reserva una hora. `WorkSession` representa la atencion que
realmente se inicio, con o sin cita previa. La API permite iniciar una atencion
directa o desde una cita `SCHEDULED`/`CONFIRMED`, listar con filtros, consultar
un detalle seguro, gestionar servicios realizados, completar con ficha clinica
principal y cancelar con motivo obligatorio.

- `POST /work-sessions/direct` recibe `petId` y un `professionalId` opcional.
- `POST /work-sessions/from-appointment/:appointmentId` usa una cita una sola vez.
- `GET /work-sessions` filtra por estado, mascota, tutor, profesional y fechas.
- `GET /work-sessions/:id` devuelve relaciones publicas, snapshots y conteos.
- `POST /work-sessions/:id/services` agrega un servicio activo como realizado.
- `PATCH /work-sessions/:id/services/:serviceId` actualiza solo la cantidad.
- `DELETE /work-sessions/:id/services/:serviceId` quita el servicio realizado.
- `GET /work-sessions/:id/products` lista productos usados con snapshots.
- `POST /work-sessions/:id/products` agrega un producto usado.
- `PATCH /work-sessions/:id/products/:workSessionProductId` corrige cantidad.
- `DELETE /work-sessions/:id/products/:workSessionProductId` anula la linea y
  reversa stock cuando corresponde.
- `POST /work-sessions/:id/complete` crea o asocia la ficha clinica principal y
  cierra la atencion.
- `POST /work-sessions/:id/cancel` cancela una atencion en curso con motivo.

Mascota, tutor, profesional y snapshots se resuelven en backend. `STAFF` solo
puede asignarse a si mismo; `ADMIN` puede elegir otro usuario activo. Las
respuestas no incluyen notas, diagnostico ni tratamiento, y las cantidades
decimales de servicios y productos se serializan como string. Los estados
terminales `COMPLETED` y `CANCELLED` bloquean mutaciones posteriores de
servicios y productos usados.

En el frontend, `/work-sessions` muestra Atenciones como pantalla operativa
maestro-detalle: filtro por estado, inicio directo, inicio desde cita, selector
de profesional activo, detalle con mascota/tutor/profesional/fechas, servicios
realizados, productos usados en una seccion separada, ficha clinica asociada,
historial visible, cierre clinico y cancelacion. Productos usados permite buscar
por nombre, codigo interno o barcode, ver stock/unidad/control de stock,
agregar, corregir cantidad y anular mientras la atencion esta `IN_PROGRESS`.
Si el producto controla stock, la UI advierte que se descuenta al guardar y que
correcciones/anulaciones generan movimientos de diferencia o reversa. La lista
de Citas tambien incluye una accion simple para iniciar atencion desde citas
agendadas o confirmadas; esa accion usa el fallback del usuario autenticado. El
formulario de Citas no agrega profesional asignado en este hito porque el modelo
actual de `Appointment` solo conserva `createdById`.

### Cotizaciones / Quote

La capa comercial de cotizaciones ya tiene MVP persistente y operable con PDF
comercial no tributario. Cotizacion formal y cotizacion rapida usan la misma entidad `Quote`; el campo
`creationMode` solo registra si nacio desde flujo `STANDARD` o `QUICK`.

Endpoints principales:

- `GET /quotes`
- `GET /quotes/:id`
- `POST /quotes`
- `POST /quotes/quick`
- `PATCH /quotes/:id`
- `POST /quotes/:id/send`
- `POST /quotes/:id/accept`
- `POST /quotes/:id/reject`
- `POST /quotes/:id/cancel`
- `POST /quotes/:id/documents`
- `GET /quotes/:id/documents`

El backend acepta items `SERVICE`, `PRODUCT` y `MANUAL`. Servicios y productos
copian snapshots desde catalogos activos; manuales usan descripcion y precio
enviados por el usuario. Los productos cotizados guardan `productId`, nombre,
codigo interno opcional, barcode opcional, unidad, precio unitario snapshot,
cantidad y total de linea. La cotizacion calcula totales en backend y bloquea
la edicion normal fuera de `DRAFT`. La numeracion MVP usa formato
`Q-YYYYMMDD-XXXXXX`, generada en backend y protegida por indice unico.

En el frontend, `/quotes` permite listar, crear cotizacion rapida, crear
cotizacion formal, agregar items de servicio/producto/manual, buscar productos
por nombre, codigo interno o barcode, editar borradores, ver detalle, ejecutar
transiciones segun estado, generar PDFs, listar documentos generados y
descargar el PDF protegido mediante `/documents/:id/file`. El PDF usa snapshots
guardados de `Quote` y `QuoteItem` y muestra la leyenda
`Cotizacion no tributaria. No valida como boleta, factura ni comprobante de pago.`
No crea venta, pago, movimiento de caja, reserva ni movimiento de stock.
`Product.currentStock` no cambia por cotizaciones. Ventas, pagos, caja,
email/WhatsApp, impuestos y SII quedan fuera del alcance actual.

### Productos e inventario

Hitos 24.1 y 24.2 implementan la base backend y la pantalla frontend operativa
de productos e inventario simple siguiendo `docs/INVENTORY_MODEL.md`.

Endpoints principales:

- `GET /products`
- `GET /products/:id`
- `POST /products`
- `PATCH /products/:id`
- `DELETE /products/:id`
- `GET/POST /products/categories`
- `PATCH/DELETE /products/categories/:id`
- `GET/POST /products/suppliers`
- `PATCH/DELETE /products/suppliers/:id`
- `POST /inventory/stock-in`
- `POST /inventory/adjustments`
- `GET /inventory/summary`
- `GET /inventory/products/:productId/movements`

`Product.currentStock` existe denormalizado para consultas rapidas, pero no se
acepta en `PATCH /products/:id`. Toda entrada o ajuste de stock pasa por
`/inventory`, actualiza el producto y crea un `InventoryMovement` en una
transaccion serializable con bloqueo de fila. Cada movimiento guarda
`stockBefore`, `quantityDelta`, `stockAfter`, usuario, fecha, motivo y
observacion opcional. No se permite stock negativo por defecto.

`barcode` e `internalCode` son opcionales y se validan como unicos solo entre
productos activos mediante indices unicos parciales PostgreSQL definidos en la
migracion SQL manual. `GET /inventory/summary` entrega alertas de bajo stock,
sin stock, stock negativo, ultimos movimientos y productos con mas ajustes
recientes; solo considera productos activos que controlan stock. Esto permite
conservar productos inactivos con codigos historicos sin bloquear reutilizacion
futura. Cotizaciones, PDFs de cotizacion y cambios de estado de cotizacion
siguen sin mover stock; ventas backend base existe desde Hito 26.1 sin pagos ni
caja. Pagos, caja, lotes, vencimientos, multi-bodega y costeo avanzado quedan
para hitos posteriores.

En el frontend, `/products` muestra un workspace unico para Productos,
Categorias, Proveedores, Ingreso, Ajuste e Historial. Permite buscar por nombre,
marca, codigo interno o barcode, crear/editar/desactivar productos para
`ADMIN`, revisar stock actual como solo lectura, administrar catalogos basicos,
registrar ingresos, ajustar por stock fisico final, revisar alertas y ver
movimientos por producto. El input de busqueda acepta lector USB tipo teclado con el texto
`Escanea o escribe el codigo`; si el barcode existe selecciona el producto y si
no existe muestra un mensaje claro sin consultar APIs externas. Usuarios
`STAFF` pueden listar, buscar y revisar historial, pero la UI deshabilita
acciones administrativas y el backend conserva la proteccion con `403`. Las
alertas son informativas: navegan a producto o historial, pero no modifican
stock.

### Conexion operacional

Hito 25.0 quedo documentado en `docs/OPERATIONAL_LINKS_MODEL.md`, Hito 25.1
habilito productos en cotizaciones sin mover stock, Hito 25.2 habilito
productos usados en atenciones con movimiento transaccional de inventario y
Hito 25.3 valido integralmente la conexion operacional.

Reglas principales:

- productos en cotizaciones usan `QuoteItemType.PRODUCT`, `productId?` y
  snapshots de nombre, codigo/barcode, unidad y precio;
- cotizar, aceptar o generar PDF no mueve stock ni crea movimientos;
- productos usados en atenciones viven en `WorkSessionProduct`, tabla separada
  de `WorkSessionService`, con snapshots de producto, unidad, precio de venta y
  cantidad;
- `GET/POST/PATCH/DELETE /work-sessions/:id/products` permite listar, agregar,
  corregir cantidad y anular lineas mientras la atencion sigue `IN_PROGRESS`;
- al agregar, corregir o anular productos con `controlsStock=true`, el backend
  bloquea el producto con `FOR UPDATE`, valida stock no negativo, actualiza
  `Product.currentStock` y crea movimientos `WORK_SESSION_USE` o
  `WORK_SESSION_USE_VOID` con `sourceType=WORK_SESSION`;
- productos con `controlsStock=false` se registran como usados sin movimiento de
  inventario ni cambio de stock;
- el QA de cierre confirmo historial y resumen con `sourceType=WORK_SESSION` y
  `sourceId=WorkSessionProduct.id`, permisos `ADMIN`/`STAFF` asignado/no
  asignado, auditoria segura y bloqueo de atenciones terminales;
- la UI actual permite productos en cotizaciones, administracion de productos y
  productos usados en atenciones desde `/work-sessions`;
- ventas backend base existe desde Hito 26.1; pagos internos existen desde
  Hito 26.8 como backend base sin caja diaria, y el diseno completo quedo en
  `docs/SALES_PAYMENTS_CASH_MODEL.md`.

### Ventas, pagos y caja

Hitos 26.1 y 26.8 implementan backend base de ventas y pagos internos sin caja.
`Sale` y `SaleItem` ya existen en Prisma, junto con endpoints `/sales`,
conversion desde cotizacion aceptada y atencion completada, confirmacion con
`SALE_OUT`, anulacion con `SALE_VOID` y auditoria segura. `Payment` permite
pagos y abonos contra ventas `PENDING` o `CONFIRMED`; `CashSession`,
`CashMovement`, caja diaria, pasarelas y documentos tributarios quedan para
hitos posteriores.

Los pagos se registran separados de la venta para soportar abonos y saldo
pendiente. No se borran pagos ni ventas: se anulan con motivo, actor y fecha.
Hito 26.10 deja el diseno especifico de caja diaria en
`docs/CASH_REGISTER_MODEL.md`: una caja abierta por negocio en MVP, pagos
`CASH` bloqueados sin caja abierta, pagos no efectivo reportados por metodo sin
alterar efectivo fisico, movimientos administrativos anulables y cierre
terminal con efectivo esperado, contado y diferencia. La caja diaria futura
mantendra comprobantes internos/no tributarios hasta que se disene una
integracion tributaria separada.

### Usuarios y profesionales

El modulo de usuarios administra cuentas internas sobre el modelo `User` ya
existente. Las respuestas publicas nunca exponen `passwordHash`.

Endpoints:

```text
GET /users
GET /users/professionals
GET /users/:id
POST /users
PATCH /users/:id
```

`GET /users`, `GET /users/:id`, `POST /users` y `PATCH /users/:id` requieren
rol `ADMIN` cuando `AUTH_ENABLED=1`. `GET /users/professionals` requiere
`ADMIN` o `STAFF` y devuelve solo usuarios activos seleccionables.

Para crear usuarios se eligio clave temporal obligatoria como opcion MVP:
`temporaryPassword` llega solo al backend, se hashea con Argon2id y no se
devuelve ni se registra en auditoria. Cambios de password posteriores siguen
usando el flujo seguro de reset existente. La pantalla `/users` permite listar,
filtrar, crear, editar nombre/rol/estado y activar/desactivar usuarios.

El backend protege el invariante administrativo: no permite desactivar o
degradar al ultimo `ADMIN` activo, ni que un `ADMIN` se desactive o cambie su
propio rol desde la administracion de usuarios. Si el usuario actual se edita a
si mismo, la pantalla Equipo bloquea visualmente rol y estado, pero la fuente de
verdad sigue siendo el backend. Los bloqueos se auditan sin passwords, hashes ni
secretos.

Levantar la API:

```bash
npm.cmd run start:prod
```

Endpoints iniciales:

```text
POST http://localhost:3000/auth/login
POST http://localhost:3000/auth/logout
POST http://localhost:3000/auth/password-reset/request
POST http://localhost:3000/auth/password-reset/confirm
GET http://localhost:3000/health
GET http://localhost:3000/tutors
GET http://localhost:3000/tutors?search=camila
GET http://localhost:3000/tutors/:id
POST http://localhost:3000/tutors
PATCH http://localhost:3000/tutors/:id
DELETE http://localhost:3000/tutors/:id
GET http://localhost:3000/customers
GET http://localhost:3000/customers/:id
POST http://localhost:3000/customers
PATCH http://localhost:3000/customers/:id
DELETE http://localhost:3000/customers/:id
GET http://localhost:3000/pets
GET http://localhost:3000/pets?search=luna
GET http://localhost:3000/pets/:id
POST http://localhost:3000/pets
PATCH http://localhost:3000/pets/:id
DELETE http://localhost:3000/pets/:id
GET http://localhost:3000/subjects
GET http://localhost:3000/subjects/:id
POST http://localhost:3000/subjects
PATCH http://localhost:3000/subjects/:id
DELETE http://localhost:3000/subjects/:id
GET http://localhost:3000/appointments
GET http://localhost:3000/appointments?from=2026-06-01T00:00:00.000Z&to=2026-07-01T00:00:00.000Z
GET http://localhost:3000/appointments/:id
POST http://localhost:3000/appointments
PATCH http://localhost:3000/appointments/:id
DELETE http://localhost:3000/appointments/:id
GET http://localhost:3000/services
GET http://localhost:3000/services/:id
POST http://localhost:3000/services
PATCH http://localhost:3000/services/:id
DELETE http://localhost:3000/services/:id
GET http://localhost:3000/clinical-records
GET http://localhost:3000/clinical-records/:id
POST http://localhost:3000/clinical-records
PATCH http://localhost:3000/clinical-records/:id
DELETE http://localhost:3000/clinical-records/:id
GET http://localhost:3000/subject-records
GET http://localhost:3000/subject-records/:id
POST http://localhost:3000/subject-records
PATCH http://localhost:3000/subject-records/:id
DELETE http://localhost:3000/subject-records/:id
GET http://localhost:3000/reminders
GET http://localhost:3000/reminders/:id
POST http://localhost:3000/reminders
PATCH http://localhost:3000/reminders/:id
DELETE http://localhost:3000/reminders/:id
GET http://localhost:3000/business-settings
PATCH http://localhost:3000/business-settings
GET http://localhost:3000/custom-fields/definitions
GET http://localhost:3000/custom-fields/definitions/:id
POST http://localhost:3000/custom-fields/definitions
PATCH http://localhost:3000/custom-fields/definitions/:id
DELETE http://localhost:3000/custom-fields/definitions/:id
GET http://localhost:3000/custom-fields/values/:entityType/:entityId
PUT http://localhost:3000/custom-fields/values/:entityType/:entityId
GET http://localhost:3000/attachments/entity/:entityType/:entityId
GET http://localhost:3000/attachments/entity/:entityType/:entityId?category=PHOTO
POST http://localhost:3000/attachments/entity/:entityType/:entityId
POST http://localhost:3000/attachments/pets/:id/main-photo
PATCH http://localhost:3000/attachments/:id/primary
GET http://localhost:3000/attachments/:id/file
DELETE http://localhost:3000/attachments/:id
GET http://localhost:3000/activity/:entityType/:entityId
POST http://localhost:3000/work-sessions/direct
POST http://localhost:3000/work-sessions/from-appointment/:appointmentId
GET http://localhost:3000/work-sessions
GET http://localhost:3000/work-sessions/:id
Swagger UI: http://localhost:3000/api/docs
OpenAPI JSON: http://localhost:3000/api/docs-json
```

Swagger esta disponible solo cuando `SWAGGER_ENABLED=1`.

## Frontend web

El frontend vive en:

```text
frontend/
```

Stack actual:

- React + Vite + TypeScript.
- React Router para rutas publicas/protegidas.
- TanStack Query para estado remoto.
- React Hook Form + Zod para login y formularios MVP.
- FullCalendar para agenda visual de citas con vista mensual, semanal y diaria.
- `fetch` encapsulado para desempaquetar el envelope de la API.
- CSS propio sobrio, responsive, con pulido visual profesional, microinteracciones cortas y soporte para `prefers-reduced-motion`.
- `lucide-react` para iconos.

`frontend/src/styles.css` es el unico punto de entrada de estilos importado por
`main.tsx`. Ese archivo mantiene un indice ordenado hacia
`frontend/src/styles/`; los modulos numerados conservan la cascada global y
`99-responsive.css` concentra los overrides responsive y de movimiento
reducido. Los componentes no deben importar esos modulos directamente.

Instalar dependencias:

```bash
cd frontend
npm.cmd install
```

Levantar en desarrollo:

```bash
npm.cmd run dev
```

URL local por defecto:

```text
http://127.0.0.1:5173/
```

La API usada por defecto es:

```text
http://localhost:3000
```

Puede cambiarse con una variable local de Vite:

```text
VITE_API_BASE_URL=http://localhost:3000
```

Usar `frontend/.env.example` como referencia si se necesita un `.env` local. No guardar secretos reales en el frontend. El token JWT se guarda en `localStorage` solo como decision simple para el MVP; antes de produccion debe revisarse una estrategia de sesion mas robusta.

Verificaciones frontend:

```bash
npm.cmd run lint
npm.cmd run build
```

Pantallas actuales:

- `/`: dashboard operativo con salud de API, business settings, sesion autenticada y resumen visual.
- `/tutors`: listado con tabla legible, busqueda backend, crear, editar y eliminar tutores, resumen y edicion modal de valores personalizados.
- `/pets`: listado con tabla legible, foto principal opcional con fallback, busqueda backend, crear, editar y eliminar mascotas, resumen/edicion de valores personalizados y galeria multimedia completa dentro de la edicion.
- `/appointments`: agenda visual tipo calendario con vistas Mes/Semana/Dia, alternancia a lista/tabla, crear desde horario, editar desde evento, resumen y edicion modal de valores personalizados desde tabla o formulario, drag and drop y resize con reversa visual si el backend responde conflicto.
- `/services`: catalogo operativo con duracion, precio, estado, CRUD completo y valores personalizados.
- `/products`: catalogo de productos e inventario con busqueda/barcode, categorias, proveedores, ingreso, ajuste e historial por producto.
- `/clinical-records`: fichas clinicas con mascota, autor/fechas, CRUD completo, contenido sensible dentro del formulario y valores personalizados.
- `/reminders`: seguimiento con fecha, estado, mascota, cita asociada, CRUD completo y valores personalizados.
- `/settings`: formulario real para editar configuracion del negocio, contacto, moneda, zona horaria, colores basicos, labels y flags existentes.
- `/custom-fields`: administracion inicial de definiciones de campos personalizados.
- Tutores, Mascotas, Citas, Servicios, Fichas clinicas y Recordatorios permiten abrir un timeline visible con responsable, fecha y metadata segura; en Citas tambien se abre desde la edicion de un evento del calendario.

El frontend mantiene un estilo de software interno profesional: sidebar sobria, topbar con rol, botones e inputs consistentes, estados de carga/vacio/error, dialogos menos saturados, resumen compacto de campos personalizados, agenda visual con eventos coloreados por estado, timelines de actividad, galeria multimedia responsive y transiciones discretas para modales, menu movil, cambios de pantalla y mensajes. Los borrados, la configuracion editable, inventario, la administracion de definiciones de campos personalizados y las operaciones de adjuntos llaman al backend real y respetan permisos: con `AUTH_ENABLED=1`, `DELETE`, `PATCH /business-settings`, escrituras de `/custom-fields/definitions`, escrituras de catalogo/inventario y administracion de plantillas requieren rol `ADMIN`; guardar valores personalizados, adjuntos, historial y generar/descargar documentos requiere usuario autenticado. Los errores `401`, `403`, `404`, `409` y validacion se muestran de forma entendible para el usuario; en calendario, los conflictos al mover o redimensionar una cita revierten el cambio visual. Las fichas clinicas no muestran notas, diagnostico ni tratamiento en la tabla ni en el timeline; la metadata visible usa una allowlist para evitar contenido sensible o tecnico. Todavia no hay reportes, pagos ni integracion de galeria en entidades distintas de Mascotas.

Capturas del pulido visual:

- `docs/screenshots/hito-10-5-login.png`
- `docs/screenshots/hito-10-5-dashboard.png`
- `docs/screenshots/hito-10-5-mobile-menu.png`

### Login JWT

El login reusable vive en:

```text
POST /auth/login
```

Payload:

```json
{
  "email": "admin@vetlite.local",
  "password": "local-demo-password"
}
```

Si las credenciales son correctas, la API devuelve `accessToken`, `tokenType=Bearer`, `expiresIn` y datos publicos del usuario. El backend actualiza `lastLoginAt` y registra un evento `SECURITY` con accion `auth.login_success`.

Si las credenciales fallan, la API responde `401` con codigo `AUTH_INVALID_CREDENTIALS` y registra `auth.login_failed`. El evento no guarda password ni token.

Si se supera el rate limit del login, la API responde `429` con codigo `RATE_LIMIT_EXCEEDED` antes de validar credenciales y registra `auth.rate_limit_exceeded` con metadata segura (`path`, `method`, `keyType`, limite y ventana).

Cuando `AUTH_ENABLED=1`, las rutas de negocio requieren el token:

```http
Authorization: Bearer <accessToken>
```

Rutas publicas sin token:

```text
GET /health
POST /auth/login
POST /auth/password-reset/request
POST /auth/password-reset/confirm
GET /api/docs y GET /api/docs-json cuando SWAGGER_ENABLED=1
```

Rutas protegidas con login requerido:

```text
/tutors
/pets
/appointments
/work-sessions
/services
/clinical-records
/reminders
/custom-fields
/attachments
/activity
/privacy-requests
```

El guard agrega al request un usuario autenticado seguro con `id`, `email` y `role`. Un guard de roles reutilizable lee `@Roles(...)` y protege acciones sensibles: los `DELETE` de tutores, mascotas, citas, servicios, fichas clinicas y recordatorios aceptan solo `ADMIN`. Si un usuario autenticado no tiene rol suficiente, la API responde `403 AUTH_ROLE_DENIED` y registra `auth.role_denied` como evento `SECURITY`.

### Logout / sesiones

El logout reusable vive en:

```text
POST /auth/logout
```

Cuando `AUTH_ENABLED=1`, requiere `Authorization: Bearer <accessToken>`. El backend revoca el JWT actual usando el `jti` del token y guarda solo `jtiHash` en `AuthRevokedToken`, junto con `userId`, `expiresAt`, `revokedAt` y `createdAt`.

Respuesta exitosa:

```json
{
  "message": "Logged out."
}
```

Despues del logout, usar el mismo token en una ruta protegida responde `401 AUTH_TOKEN_REVOKED` y registra `auth.revoked_token_used` como evento `SECURITY`. El logout correcto registra `auth.logout`. Ningun evento guarda JWT plano, `jti` plano ni hash del token en metadata.

`POST /auth/logout` tambien tiene rate limit anti abuso por IP. Con `AUTH_ENABLED=0`, el modo demo local sigue abierto y no bloquea rutas por logout o sesion; si ademas se define `RATE_LIMIT_ENABLED=0`, tampoco bloquea por rate limit. Todavia no hay refresh token, 2FA ni Captcha.

### Recuperacion/reset de password

El reset de password reusable vive en:

```text
POST /auth/password-reset/request
POST /auth/password-reset/confirm
```

Payload para solicitar reset:

```json
{
  "email": "admin@vetlite.local"
}
```

La respuesta siempre es generica para no revelar si el email existe o no. Si el usuario existe y esta activo, el backend genera un token aleatorio, guarda solo `tokenHash` en `PasswordResetToken` y registra `auth.password_reset_requested`. Como aun no hay email real, en `APP_ENV=development` o `APP_ENV=test` la respuesta puede incluir `devResetToken` para pruebas locales. En `APP_ENV=production` nunca devuelve el token.

Payload para confirmar reset:

```json
{
  "token": "token-dev-recibido-en-request",
  "newPassword": "new-local-demo-password"
}
```

El confirm valida token, expiracion y `usedAt`. Si es valido, actualiza `User.passwordHash` con Argon2 y marca el token como usado. Reusar el token o enviar uno invalido responde `401 AUTH_PASSWORD_RESET_TOKEN_INVALID` y registra `auth.password_reset_failed`. Un reset correcto registra `auth.password_reset_completed`. No se guarda password plano, token plano ni hash del token en eventos.

Ambos endpoints de reset tienen rate limit anti abuso. La solicitud usa email normalizado como clave cuando viene en el body; la confirmacion usa IP para no usar tokens como clave.

### Roles y permisos iniciales

El sistema de roles reusable vive en:

```text
backend/src/auth/decorators/roles.decorator.ts
backend/src/auth/guards/roles.guard.ts
```

El diseno objetivo de Hito 27.0 vive en
`docs/ROLE_PERMISSION_MODEL.md`. Para no sobreingenierizar el MVP, el contrato
real sigue siendo `ADMIN/STAFF`; los permisos finos quedan como capa futura por
accion, por ejemplo `users.manage`, `inventory.adjust`, `cash.close`,
`payments.void`, `reports.view` y `exports.personal_data`.

Desde Hito 27.1 existe un registry tipado en
`backend/src/auth/permissions/permission.registry.ts` y un mapeo derivado por
rol en `backend/src/auth/permissions/role-permissions.ts`. Esta capa permite
consultar permisos canonicos desde codigo y pruebas, pero todavia no reemplaza
`@Roles(...)` ni agrega permisos persistidos en base de datos.

Desde Hito 27.2, `GET /users/role-permissions` devuelve una matriz informativa
con `ADMIN`, `STAFF`, permisos canonicos y labels de presentacion seguros. La
pantalla Equipo consume esa matriz para explicar que `ADMIN` administra el
sistema y acciones sensibles, mientras `STAFF` opera el dia a dia con
restricciones. No existe editor de permisos ni roles dinamicos.

Permisos actuales con `AUTH_ENABLED=1`:

| Recurso | GET | POST | PATCH | DELETE |
| --- | --- | --- | --- | --- |
| `/tutors` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/customers` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/pets` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/subjects` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/appointments` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/work-sessions` | `ADMIN` o `STAFF` | `ADMIN` o `STAFF`; asignacion segun rol | - | - |
| `/services` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/clinical-records` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/subject-records` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/reminders` | Usuario autenticado | Usuario autenticado | Usuario autenticado | `ADMIN` |
| `/products` | `ADMIN` o `STAFF` | `ADMIN` | `ADMIN` | `ADMIN` |
| `/inventory` | `ADMIN` o `STAFF` para resumen e historial | `ADMIN` | - | - |
| `/users` | `ADMIN` | `ADMIN` | `ADMIN` | - |
| `/users/professionals` | `ADMIN` o `STAFF` | - | - | - |
| `/business-settings` | Usuario autenticado | - | `ADMIN` | - |
| `/privacy-requests` | `ADMIN` | `ADMIN` | `ADMIN` | - |
| `/privacy-requests/:id/export` | `ADMIN` | - | - | - |
| `/privacy-requests/:id/block-customer` | - | `ADMIN` | - | - |
| `/privacy-requests/:id/anonymize-customer` | - | `ADMIN` | - | - |

Las definiciones de `/custom-fields/definitions` usan lectura para usuarios autenticados y escritura/borrado para `ADMIN`. Los valores de `/custom-fields/values/:entityType/:entityId` se pueden leer y guardar con usuario autenticado.

Las rutas de `/attachments` usan usuario autenticado para listar, subir, marcar principal, obtener el archivo y eliminar adjuntos cuando `AUTH_ENABLED=1`.

El historial visible de `/activity/:entityType/:entityId` usa lectura para usuarios autenticados cuando `AUTH_ENABLED=1`.

Rutas publicas:

```text
GET /health
POST /auth/login
POST /auth/password-reset/request
POST /auth/password-reset/confirm
GET /api/docs y GET /api/docs-json cuando SWAGGER_ENABLED=1
```

Comandos y pruebas usadas para este hito:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npx.cmd prisma validate
npx.cmd prisma migrate status
$env:DEMO_ADMIN_PASSWORD='temporal-local-password'; npm.cmd run db:seed; Remove-Item Env:\DEMO_ADMIN_PASSWORD
npm.cmd run start:prod
```

Pruebas HTTP principales:

```text
POST /auth/login con admin demo: 200
GET /tutors sin token y AUTH_ENABLED=1: 401
GET /tutors con token admin: 200
DELETE /tutors/:id con token admin: llega a la logica normal del endpoint
DELETE /tutors/:id con usuario STAFF temporal: 403 AUTH_ROLE_DENIED
auth.role_denied registrado en SystemEvent con categoria SECURITY y severidad WARNING
AUTH_ENABLED=0 permite demo local sin bloqueo JWT ni roles
POST /auth/login repetido sobre el limite: 429 RATE_LIMIT_EXCEEDED
POST /auth/password-reset/request repetido sobre el limite: 429 RATE_LIMIT_EXCEEDED
auth.rate_limit_exceeded registrado en SystemEvent sin passwords ni tokens
RATE_LIMIT_ENABLED=0 permite demo local sin bloqueo por rate limit
Revision QA 4.8: reset funcional, logout invalida token, Swagger disponible con SWAGGER_ENABLED=1, modo demo local verificado, API apagada al final y puerto 3000 libre
```

Respuesta exitosa de la API:

```json
{
  "success": true,
  "data": {
    "status": "ok"
  },
  "meta": {
    "timestamp": "2026-05-29T21:27:08.055Z",
    "path": "/health",
    "method": "GET",
    "requestId": "0cd4842e-2c6e-4304-a633-eb8a77f85f1d"
  }
}
```

Respuesta de error de la API:

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Cannot GET /not-found"
  },
  "meta": {
    "timestamp": "2026-05-29T21:27:46.495Z",
    "path": "/not-found",
    "method": "GET",
    "requestId": "3d1dcce1-04a5-41d5-8991-621922fe1586"
  }
}
```

## Base segura reutilizable de la API

El backend tiene una base comun para no repetir seguridad y manejo tecnico en cada modulo:

- Validacion global de DTOs con `ValidationPipe`, `class-validator` y `class-transformer`.
- Limpieza de campos no esperados con `whitelist` y rechazo con `forbidNonWhitelisted`.
- Respuestas consistentes con `success`, `data` o `error`, y `meta`.
- Manejo global de errores con mensajes seguros para cliente y logs tecnicos para servidor.
- Header `x-request-id` por request para rastrear problemas.
- Logs tecnicos por request con metodo, ruta, estado, duracion y request id.
- Headers HTTP basicos con `helmet`.
- CORS configurable desde `CORS_ORIGINS`.
- Modelo `User` preparado para Auth con `passwordHash` obligatorio, hash Argon2 en seed y `lastLoginAt` opcional.
- Login `POST /auth/login` con JWT Bearer, verificacion Argon2, actualizacion de `lastLoginAt` y eventos `SECURITY`.
- Proteccion JWT de rutas de negocio cuando `AUTH_ENABLED=1`, con modo desarrollo/demo abierto cuando `AUTH_ENABLED=0`.
- Proteccion por rol con `@Roles(...)` y `RolesGuard`; los borrados de tutores, mascotas, citas, servicios, fichas clinicas y recordatorios requieren `ADMIN`.
- Reset de password con `PasswordResetToken`, hash de token, expiracion, uso unico, endpoints publicos y eventos `SECURITY`.
- Logout `POST /auth/logout` con revocacion de JWT por `jtiHash` y rechazo de tokens revocados con `AUTH_TOKEN_REVOKED`.
- Rate limit reusable para endpoints sensibles de Auth, respuesta `429 RATE_LIMIT_EXCEEDED` y evento `auth.rate_limit_exceeded`.
- Tabla `BusinessSettings` para configuracion de negocio reutilizable, separada de variables `.env` tecnicas.
- Tablas `CustomFieldDefinition` y `CustomFieldValue` para campos personalizados reutilizables por entidad de negocio.
- Tabla `Attachment` para metadata y storage key de archivos adjuntos reutilizables.
- Tabla `SystemEvent` para eventos tecnicos, seguridad y auditoria base.
- Tabla `ActivityLog` para historial visible de actividad por entidad, separado de eventos tecnicos.
- Metadata de eventos con `layer` y `module` para ubicar si un evento viene de la capa HTTP, validacion, servicio, Prisma, sistema, seguridad o auth.

Modelo de eventos:

```text
SystemEvent
- category: SYSTEM | AUDIT | SECURITY
- severity: INFO | WARNING | ERROR
- action: nombre tecnico de la accion
- message: descripcion corta
- actorUserId: usuario asociado cuando aplica
- entityType/entityId: recurso afectado
- requestId/ipAddress/userAgent: contexto tecnico
- metadata: datos extra en JSON, incluyendo `layer` y `module` cuando aplica
```

Modelo de historial visible:

```text
ActivityLog
- entityType/entityId: recurso de negocio mostrado en el historial
- actorUserId: usuario asociado cuando aplica
- action: accion tecnica estable
- title: texto visible corto para el producto
- description: texto visible opcional
- metadata: datos extra seguros para UI, sin contenido clinico sensible ni valores personalizados completos
- createdAt: fecha de la actividad
```

## CRUD de tutores

El CRUD de tutores vive en `backend/src/tutors/` y comparte el patron base con mascotas y citas:

- DTOs con validacion usando `class-validator` y normalizacion simple de textos.
- Documentacion Swagger en los endpoints de tutores y en el alias LiteCore de clientes.
- Lectura y escritura con Prisma sobre el modelo `Tutor`.
- Busqueda opcional por nombre o apellido con `GET /tutors?search=...`.
- Auditoria base con `SystemEvent` para `tutor.created`, `tutor.updated` y `tutor.deleted`.
- Historial visible con `ActivityLog` para creacion, actualizacion y eliminacion.
- Borrado fisico por ahora para el MVP; si el tutor tiene mascotas, la API bloquea la eliminacion hasta definir una politica de borrado logico.

Desde Hito 26.4B, `Customer` es el concepto LiteCore equivalente a cliente o
responsable, mientras `Tutor` sigue siendo el label veterinario VET y el modelo
fisico actual. El backend expone `/customers` como alias compatible de
`/tutors` con las mismas validaciones, permisos JWT/RBAC, auditoria,
ActivityLog y formato de respuesta. No se renombra la tabla `Tutor`, no se
elimina `/tutors`, no se modifican seeds ni se requiere migracion Prisma.

## CRUD de mascotas

El CRUD de mascotas vive en `backend/src/pets/` y extiende el patron de tutores con reglas de relacion:

- DTOs con validacion para nombre, especie, raza, sexo, fecha de nacimiento, peso, notas y `tutorId`.
- `sex` respeta el enum Prisma `PetSex`: `UNKNOWN`, `FEMALE`, `MALE`.
- Busqueda opcional por nombre con `GET /pets?search=...`.
- Las respuestas incluyen `primaryPhoto` como metadata opcional de la foto principal, sin bytes ni base64.
- La edicion de Mascotas integra `AttachmentGallery` para fotos y documentos; la tabla sigue consumiendo solo `primaryPhoto`.
- Al crear o actualizar una mascota, la API valida que el tutor exista antes de escribir.
- Auditoria base con `SystemEvent` para `pet.created`, `pet.updated` y `pet.deleted`.
- Historial visible con `ActivityLog`, por ejemplo `Se creo la mascota Luna.`
- Borrado fisico por ahora para el MVP; si la mascota tiene citas, fichas clinicas, recordatorios o adjuntos, la API bloquea la eliminacion.

Desde Hito 26.4C, `Subject` es el concepto LiteCore equivalente a mascota,
paciente, perfil o activo atendido, mientras `Mascota` sigue siendo el label
veterinario VET y `Pet` sigue siendo el modelo fisico actual. El backend expone
`/subjects` como alias compatible de `/pets`, reutilizando `PetsService`, las
mismas validaciones, permisos JWT/RBAC, auditoria, ActivityLog y formato de
respuesta. En `POST /subjects` y `PATCH /subjects/:id`, `customerId` se acepta
como alias temporal de `tutorId`; si ambos vienen y son distintos, la API
responde `400 VALIDATION_ERROR`. No se renombra la tabla `Pet`, no se elimina
`/pets`, no se modifican seeds ni se requiere migracion Prisma.

## CRUD de citas

El CRUD de citas vive en `backend/src/appointments/` y agrega las primeras reglas de agenda del MVP:

- DTOs con validacion para `startAt`, `endAt`, `reason`, `status`, `petId`, `serviceId` y `createdById`.
- `status` respeta el enum Prisma `AppointmentStatus`: `SCHEDULED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`.
- `GET /appointments` mantiene compatibilidad sin filtros y tambien acepta `from`/`to` como fechas ISO para devolver citas que se solapan con el rango visible.
- Al crear o actualizar una cita, la API valida que existan la mascota, el servicio opcional y el usuario opcional.
- `endAt` debe ser posterior a `startAt`.
- La API bloquea citas cruzadas para la misma mascota cuando la cita nueva y la cita existente estan en estados bloqueantes.
- Para disponibilidad inicial, `CANCELLED` y `NO_SHOW` no bloquean horario.
- Auditoria base con `SystemEvent` para `appointment.created`, `appointment.updated` y `appointment.deleted`.
- Historial visible con `ActivityLog` para crear, actualizar y eliminar citas.
- Borrado fisico por ahora para el MVP; si la cita tiene recordatorios asociados, la API bloquea la eliminacion.

Desde Hito 26.4D, `Booking` es el concepto LiteCore equivalente a reserva o
cita agendada, mientras `Cita` sigue siendo el label veterinario VET y
`Appointment` sigue siendo el modelo fisico actual. El backend expone
`/bookings` como alias compatible de `/appointments`, reutilizando
`AppointmentsService`, las mismas validaciones, permisos JWT/RBAC, auditoria,
ActivityLog, reglas de conflicto horario y formato de respuesta. En
`POST /bookings` y `PATCH /bookings/:id`, `subjectId` se acepta como alias
temporal de `petId`; si ambos vienen y son distintos, la API responde
`400 VALIDATION_ERROR`. No se renombra la tabla `Appointment`, no se elimina
`/appointments`, no se modifican seeds ni se requiere migracion Prisma.

## CRUD de servicios

El CRUD de servicios vive en `backend/src/services/` y completa el catalogo agendable:

- DTOs con validacion para nombre, descripcion, duracion, precio y estado activo.
- El nombre de servicio debe ser unico.
- `durationMinutes` debe ser un entero positivo y `priceCents` debe ser un entero no negativo cuando se informa.
- Auditoria base con `SystemEvent` para `service.created`, `service.updated` y `service.deleted`.
- Historial visible con `ActivityLog` para crear, actualizar y eliminar servicios.
- Borrado fisico por ahora para el MVP; si el servicio tiene citas asociadas, la API bloquea la eliminacion.

## CRUD de fichas clinicas

El CRUD de fichas clinicas vive en `backend/src/clinical-records/` y trata sus datos como sensibles:

- DTOs con validacion para titulo, notas, diagnostico, tratamiento, `petId` y `createdById`.
- Al crear o actualizar una ficha, la API valida que la mascota exista.
- Si `createdById` viene informado, la API valida que el usuario exista; si se omite con Auth activa, se asocia el usuario autenticado.
- Auditoria base con `SystemEvent` para `clinical_record.created`, `clinical_record.updated` y `clinical_record.deleted`.
- La metadata de auditoria evita guardar notas, diagnostico o tratamiento; registra solo IDs, banderas y campos modificados.
- Historial visible con `ActivityLog`; la metadata visible tampoco guarda notas, diagnostico ni tratamiento.

Desde Hito 26.4E, `SubjectRecord` es el concepto LiteCore equivalente a la
ficha o registro del sujeto, mientras `Ficha clinica` sigue siendo el label
veterinario VET y `ClinicalRecord` sigue siendo el modelo fisico actual. El
backend expone `/subject-records` como alias compatible de
`/clinical-records`, reutilizando `ClinicalRecordsService`, las mismas
validaciones, permisos JWT/RBAC, auditoria, ActivityLog, protecciones de
contenido sensible y bloqueos de WorkSession terminal. En
`POST /subject-records` y `PATCH /subject-records/:id`, `subjectId` se acepta
como alias temporal de `petId`; si ambos vienen y son distintos, la API
responde `400 VALIDATION_ERROR`. No se renombra la tabla `ClinicalRecord`, no
se elimina `/clinical-records`, no se modifican seeds ni se requiere migracion
Prisma.

Desde Hito 26.5A, el cliente frontend `frontend/src/api/vetlite-api.ts` expone
tipos alias y APIs LiteCore compatibles: `Customer`, `Subject`, `Booking` y
`SubjectRecord`, junto a funciones y objetos `customersApi`, `subjectsApi`,
`bookingsApi` y `subjectRecordsApi` que apuntan a `/customers`, `/subjects`,
`/bookings` y `/subject-records`. Las funciones legacy (`listTutors`,
`listPets`, `listAppointments`, `listClinicalRecords`, etc.) se mantienen para
no romper imports actuales y las paginas visibles siguen en `/tutors`,
`/pets`, `/appointments` y `/clinical-records` con labels VetLite.

Desde Hito 26.5B, `frontend/src/pages/TutorsPage.tsx` usa internamente
`customersApi` y el tipo `Customer` para listar, crear, editar y eliminar
tutores contra `/customers`. La pantalla sigue siendo `/tutors`, conserva
labels VetLite, custom fields, historial visible, formularios y query keys
`['tutors']` para reducir el riesgo de cache/regresion.

Desde Hito 26.5C, `frontend/src/pages/PetsPage.tsx` usa internamente
`subjectsApi` y el tipo `Subject` para listar, crear, editar y eliminar
mascotas contra `/subjects`. La pantalla sigue siendo `/pets`, conserva labels
VetLite, `tutorId` compatible en formularios, selector de tutores, custom
fields, adjuntos, historial visible y query keys `['pets']`.

Desde Hito 26.5D, `frontend/src/pages/AppointmentsPage.tsx` usa internamente
`bookingsApi` y el tipo `Booking` para listar, crear, editar y eliminar citas
contra `/bookings`. La pantalla sigue siendo `/appointments`, conserva labels
VetLite, calendario FullCalendar, drag/drop, resize, formularios, custom
fields, historial visible, inicio de atencion desde cita y query keys
`['appointments']`.

Desde Hito 26.5E, `frontend/src/pages/ClinicalRecordsPage.tsx` usa
internamente `subjectRecordsApi` y el tipo `SubjectRecord` para listar, crear,
editar y eliminar fichas clinicas contra `/subject-records`. La pantalla sigue
siendo `/clinical-records`, conserva labels VetLite, formularios con `petId`
compatible, selector de mascotas, custom fields, historial visible y query keys
`['clinical-records']`.

Desde Hito 26.5G, los aliases LiteCore quedaron validados en runtime local con
Docker/PostgreSQL, API temporal en `3100` y frontend temporal en `5173`. Se
confirmo login ADMIN, `401` sin token, `403` para borrados sensibles con STAFF,
crear por `/customers`, `/subjects`, `/bookings` y `/subject-records`, lectura
legacy por `/tutors/:id`, `/pets/:id`, `/appointments/:id` y
`/clinical-records/:id`, conflicto horario `APPOINTMENT_TIME_CONFLICT`,
validacion clara para `subjectId` + `petId` distintos y respuestas/auditoria
sin `passwordHash`, `storageKey`, JWT plano fuera del login ni contenido
clinico sensible en metadata.

Desde Hito 26.6B, los endpoints transversales que reciben `entityType` aceptan
aliases LiteCore aditivos. Se cubren `SUBJECT` en custom fields, attachments,
activity logs y documents, y se mantiene `PET` funcionando. La regresion quedo
en `138/138`, `test:qa` paso con config safety `5/5` y frontend lint/build
sigue verde.

Desde Hito 26.6C, `custom-fields-ui.tsx` crea nuevas definiciones de entidades
principales con aliases LiteCore y las paginas de Tutores, Mascotas, Citas y
Fichas clinicas leen/guardan valores personalizados con lectura dual
LiteCore+legacy. Esto permite usar `CUSTOMER`, `SUBJECT`, `BOOKING` y
`SUBJECT_RECORD` sin ocultar definiciones o valores antiguos hasta ejecutar el
backfill controlado.

Desde Hito 26.6E, `DocumentsPage.tsx` usa `SUBJECT`/`SUBJECT_RECORD` para
recetas nuevas. El backend sigue listando documentos legacy `PET` al consultar
`SUBJECT`, y la regresion valida actividad nueva con `SUBJECT` y
`SUBJECT_RECORD` sin exponer snapshot, `storageKey` ni contenido de receta.

Desde Hito 26.6G, las filas locales legacy en columnas consultables quedaron
migradas: `CustomFieldDefinition` 1, `CustomFieldValue` 1 y `ActivityLog` 152.
`Attachment` y `GeneratedDocument` ya estaban en cero. El postflight confirma
0 legacy en las seis superficies revisadas y las acciones historicas de
`ActivityLog` se preservan.

## CRUD de recordatorios

El CRUD de recordatorios vive en `backend/src/reminders/` y completa el seguimiento operativo:

- DTOs con validacion para titulo, notas, fecha de vencimiento, estado, `petId` y `appointmentId`.
- `status` respeta el enum Prisma `ReminderStatus`: `PENDING`, `DONE`, `CANCELLED`.
- Al crear o actualizar un recordatorio, la API valida que la mascota exista.
- Si `appointmentId` viene informado, la API valida que la cita exista y pertenezca a la misma mascota.
- Auditoria base con `SystemEvent` para `reminder.created`, `reminder.updated` y `reminder.deleted`.
- Historial visible con `ActivityLog`, incluyendo cambio de estado del recordatorio.

## Configuracion del negocio

Los endpoints `GET /business-settings` y `PATCH /business-settings` viven en `backend/src/business-settings/` y devuelven la configuracion actual agrupada para consumo del frontend:

- `contact`: email, telefono y direccion.
- `localization`: moneda y zona horaria.
- `branding`: logo futuro y colores basicos editables.
- `labels`: nombres visibles de las entidades principales.
- `modules`: modulos activables del negocio, incluyendo agenda y campos personalizados.
- `security`: flags futuros a nivel negocio.
- `privacySettings`: configuracion editable no secreta de privacidad por
  negocio, con contacto, version/fecha, finalidades, proveedores, canales,
  retencion general e instrucciones para solicitudes.

Desde Hito 26.4A, `GET /business-settings` mantiene `labels` con los campos
historicos (`tutor`, `pet`, `appointment`, `service`, `clinicalRecord` y
`reminder`) y agrega campos derivados retrocompatibles: `presetId: "VET"` y
`resolvedLabels`. `resolvedLabels` expone el registry LiteCore con
`customer`, `subject`, `booking`, `subjectRecord`, `workSession`, `service`,
`product`, `quote`, `sale`, `reminder`, `team` y `settings`. Estos valores se
resuelven desde el preset versionado VET y los overrides actuales de
`BusinessSettings`; `presetId` no se persiste aun en DB para evitar una
migracion Prisma en este hito.

Con `AUTH_ENABLED=1`, `GET /business-settings` requiere JWT como las demas rutas de negocio y `PATCH /business-settings` requiere rol `ADMIN`. La edicion valida nombre del negocio, contacto, moneda, zona horaria, colores hex, labels, flags existentes y `privacySettings`; no toca variables `.env`, no guarda secretos, no redacta una politica legal definitiva ni implementa subida real de logo.

## Ventas backend

Hito 26.1 agrega el backend base de ventas internas; Hito 26.8 suma el backend
base de pagos separados, sin caja diaria ni frontend de pagos.

Modelos principales:

```text
Sale
SaleItem
Payment
```

Endpoints:

```text
POST /sales
GET /sales
GET /sales/:id
POST /sales/from-quote/:quoteId
POST /sales/from-work-session/:workSessionId
POST /sales/:id/confirm
POST /sales/:id/cancel
POST /sales/:id/void
GET /sales/:id/payments
POST /sales/:id/payments
POST /payments/:id/void
```

Estados implementados: `DRAFT`, `PENDING`, `CONFIRMED`, `CANCELLED` y
`VOIDED`. No existen `PAID` ni `PARTIALLY_PAID` como estados persistidos:
`paidCents`, `balanceCents`, `paymentCount` y `hasVoidedPayments` se derivan
desde pagos activos.

Reglas de stock:

- `DRAFT` y `PENDING` no descuentan ni reservan stock.
- Confirmar una venta directa o desde cotizacion descuenta productos
  `controlsStock=true` con `InventoryMovementType.SALE_OUT`.
- Productos sin control de stock, servicios e items manuales no crean
  movimientos.
- Ventas desde atencion copian `WorkSessionService` y `WorkSessionProduct`; los
  productos usados quedan `ALREADY_MOVED` y no vuelven a descontar stock.
- Anular una venta confirmada crea `SALE_VOID` solo para items que generaron
  `SALE_OUT`; los movimientos anteriores no se borran.

Permisos: `ADMIN` y `STAFF` pueden crear y consultar ventas operativas; `STAFF`
puede cancelar ventas propias `DRAFT`/`PENDING`, pero `POST /sales/:id/void`
de una venta confirmada requiere `ADMIN`.

Reglas de pago: se permiten pagos en ventas `PENDING` y `CONFIRMED`; se bloquean
en `DRAFT`, `CANCELLED` y `VOIDED`; el sobrepago responde
`PAYMENT_OVERPAYMENT`; anular pago es `ADMIN` y no borra el registro.

El backend registra `sale.created`, `sale.confirmed`, `sale.cancelled`,
`sale.voided`, `inventory.sale_out` e `inventory.sale_void` con metadata segura,
sin snapshots completos, notas sensibles, contenido clinico, JWT,
`passwordHash`, `storageKey` ni datos de pago. Pagos registra
`payment.created` y `payment.voided` con IDs, montos, metodo y flags
`hasReference`/`hasNotes`, sin referencia ni notas completas.

## Ventas frontend

Hito 26.9 deja `/sales` como pantalla operativa de ventas y pagos internos MVP,
sin caja diaria, sin pasarelas, sin comprobantes tributarios y sin SII.

La pantalla permite:

- listar y filtrar ventas por estado, origen y busqueda;
- ver detalle con snapshots historicos de items, totales, fechas y origen;
- ver pagado, saldo pendiente, cantidad de pagos y pagos anulados;
- listar pagos activos/anulados por fecha, metodo, monto y referencia acotada;
- crear venta directa con items `PRODUCT`, `SERVICE` y `MANUAL`;
- crear ventas desde cotizaciones `ACCEPTED` y atenciones `COMPLETED` mediante
  acciones simples en `/quotes` y `/work-sessions`;
- confirmar ventas `DRAFT`/`PENDING`;
- cancelar ventas `DRAFT`/`PENDING` con motivo;
- anular ventas `CONFIRMED` como `ADMIN`;
- registrar pago total o abono en ventas `PENDING`/`CONFIRMED`;
- anular pagos activos como `ADMIN` con motivo obligatorio.

La UI muestra que `DRAFT` y `PENDING` no mueven stock. Confirmar delega el
descuento al backend con `SALE_OUT`; anular una venta confirmada delega la
reversa con `SALE_VOID`. Si el backend responde `STOCK_NOT_ENOUGH`, el frontend
muestra un mensaje operativo claro para revisar cantidades o ajustar inventario.

La UI de pagos muestra mensajes claros para sobrepago, estado de venta no
permitido, permisos y datos de tarjeta prohibidos. El metodo `CARD` es solo un
registro interno: no procesa tarjetas y advierte no ingresar numeros completos.
Caja diaria ya tiene pantalla MVP en `/cash-register`. Comprobantes
internos/PDF de venta y dashboard financiero siguen pendientes para hitos
posteriores.

## Caja diaria frontend

Hito 26.12 agrega `/cash-register` como pantalla operativa de caja diaria sobre
el backend Hito 26.11, sin Prisma, migraciones, pasarelas, SII ni documentos
tributarios.

La pantalla permite:

- ver si hay caja abierta y abrir caja como `ADMIN`;
- consultar efectivo inicial, efectivo esperado, pagos por metodo y movimientos;
- registrar movimientos administrativos como `ADMIN`;
- anular movimientos activos como `ADMIN` mientras la caja sigue `OPEN`;
- cerrar caja con efectivo contado y nota obligatoria si hay diferencia;
- ver reporte de caja cerrada y bloquear acciones posteriores;
- listar historial corto de cajas y seleccionar una para revisar reporte.

`STAFF` puede consultar caja y recibe mensajes claros cuando necesita que un
administrador abra o gestione la caja. El reporte no muestra referencias
completas de pago y las notas largas se muestran acotadas.

## Que estamos aprendiendo

- Docker Desktop: el motor que ejecuta contenedores.
- Docker Compose: coordina varios servicios definidos en `docker-compose.yml`.
- PostgreSQL: base de datos relacional del proyecto.
- Adminer: interfaz web simple para mirar la base de datos.
- NestJS: framework de Node.js para organizar APIs en modulos, controladores y servicios.
- Prisma: cliente tipado para conectar TypeScript con PostgreSQL.
- Migracion: archivo que registra como cambia la estructura de la base de datos.
- Seed: script que carga datos demo para probar sin empezar desde cero.
- Swagger/OpenAPI: documentacion navegable de la API.
- Pipe global: regla comun que valida datos antes de llegar al controlador.
- Interceptor: capa comun que puede transformar respuestas o registrar logs.
- Exception filter: capa comun que convierte errores en respuestas consistentes.
- Auditoria: registro tecnico de acciones importantes para revisar que paso despues.

## Plantillas y documentos PDF

El modulo reusable vive en `backend/src/documents/` y separa dos conceptos:

- `DocumentTemplate`: define presentacion estructurada, tipo, estado activo, secciones permitidas y fondo opcional.
- `GeneratedDocument`: conserva la referencia de negocio, creador, PDF adjunto y una fotografia JSON inmutable de los datos usados.

La primera generacion disponible es una receta veterinaria asociada a `SUBJECT` y opcionalmente a `SUBJECT_RECORD`; `PET` y `CLINICAL_RECORD` siguen aceptados para clientes legacy. El cliente envia medicamentos/indicaciones y observaciones mediante DTOs cerrados; mascota, tutor, profesional y configuracion del negocio se resuelven en servidor. No se acepta HTML, JavaScript ni nombres de variable libres.

Variables permitidas inicialmente para `PRESCRIPTION`:

```text
business.name
business.contact
document.date
professional.name
pet.name
pet.species
pet.breed
tutor.fullName
tutor.phone
tutor.email
prescription.items
prescription.observations
clinicalRecord.title
```

Endpoints principales:

- `GET/POST /documents/templates`
- `GET/PATCH/DELETE /documents/templates/:id`
- `POST/DELETE /documents/templates/:id/background`
- `POST /documents/generate`
- `GET /documents/entity/:entityType/:entityId`
- `GET /documents/:id`
- `GET /documents/:id/file`

La administracion de plantillas requiere `ADMIN`. Generar, listar y descargar requiere usuario autenticado cuando `AUTH_ENABLED=1`. La eliminacion de plantilla es logica (`active=false`) y los documentos generados no tienen endpoint de edicion.

### Eleccion de libreria PDF

Se eligio [PDFKit](https://pdfkit.org/docs/getting_started.html) porque genera PDFs directamente en Node mediante streams, permite dibujar texto, colores y JPEG/PNG sin ejecutar HTML, y mantiene releases activas. Se comparo con [`pdf-lib`](https://pdf-lib.js.org/), descartada porque su ultima release es de 2021, y con [`Page.pdf()` de Puppeteer](https://pptr.dev/api/puppeteer.page.pdf), descartado por incorporar Chromium y un flujo HTML innecesario. La decision completa esta en `docs/adr/0002-use-pdfkit-for-structured-pdf-generation.md`.

Los fondos se cargan como JPEG/PNG validados y decodificados completamente mediante `Attachment`. El contenido se dibuja sobre una superficie blanca semitransparente para mantener legibilidad. El logo solo se incorpora cuando `BusinessSettings.logoUrl` apunta a un endpoint local protegido `/attachments/:id/file` de imagen validada; no se hacen fetch remotos.

## Como se desarrollo este proyecto

Flujo **asistido por IA con especificacion previa**: cada hito se especifico antes de
implementarse, con decisiones registradas como ADR en `docs/adr/`. Las reglas duraderas
del proyecto estan en [`AGENTS.md`](AGENTS.md) y el estado de cada sesion en
`docs/SESSION_HANDOFF.md`. La suite de regresion quedo en 162/162 casos funcionales.

**Mi rol:** definir el modelo de datos, los permisos por rol, las reglas de negocio
clinicas y las decisiones de arquitectura, revisar cada cambio y validar las pruebas
antes de aprobarlo.
