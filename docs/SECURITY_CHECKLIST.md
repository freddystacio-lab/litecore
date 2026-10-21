# Security Checklist

## Para que sirve este documento

Este documento convierte seguridad en una lista de trabajo concreta. No declara que VetLite sea conforme a OWASP; ayuda a guiar decisiones, revisar riesgos y explicar madurez tecnica en contexto laboral.

## Referencias base

- OWASP ASVS 5.0.0: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Top 10:2025: https://owasp.org/Top10/2025/

Cuando se referencien controles ASVS en tareas o issues, usar identificadores con version, por ejemplo `v5.0.0-...`, para evitar ambiguedad futura.

## Estado actual del proyecto

- 2026-10-05: 2FA/CAPTCHA no implementados, controles deshabilitados en UI.
  PATCH de negocio rechaza activacion con `SECURITY_FEATURE_UNAVAILABLE` antes
  de persistir cualquier cambio. GET devuelve estado efectivo false y lista
  `unsupportedConfiguredFeatures` si existian preferencias antiguas true.
  La lectura no corrige silenciosamente esos registros; ADMIN puede guardar false.
  Runtime rechaza `AUTH_REQUIRE_2FA=1` y `CAPTCHA_ENABLED=1`, incluso con proveedor
  configurado. No se modificaron `.env` reales ni el schema.
  Se retiro tambien el interruptor de recuperacion de clave: el campo legacy
  `passwordResetEnabled` no es aplicado por Auth. El flujo existente se conserva;
  no se ofrece ese campo como control efectivo.
  Tarjeta 11 (2026-10-21): la columna `passwordResetEnabled` y la bandera
  `paymentsModuleEnabled` se eliminaron del esquema y del contrato de API
  (migracion `20261021180000_remove_dead_settings_flags`). Un PATCH que las envie
  recibe 400 `VALIDATION_ERROR`. Pagos y caja quedan bajo el modulo Ventas.
  Lint/build y verificaciones aisladas con persistencia/API simuladas OK;
  regresion con DB pendiente por Docker. Ver handoff de estabilizacion 2026-10-05.

- Hito 26.2 registra el giro estrategico a LiteCore: VetLite queda como preset
  vertical VET sobre una base reusable. Este giro es documental y no reduce
  autenticacion, autorizacion, validacion, auditoria, metadata segura,
  regresion ni controles por modulo. Cualquier renombre tecnico futuro debe
  conservar o mejorar los controles existentes.
- Hito 27.0 documenta el modelo objetivo de permisos finos en
  `docs/ROLE_PERMISSION_MODEL.md`. La decision de seguridad es mantener
  `ADMIN/STAFF` como contrato vigente y preparar permisos por accion sin
  desplazar la autoridad del backend ni abrir strings libres de permisos.
- Hito 27.1 agrega un registry backend tipado de permisos canonicos y mapeo
  derivado `ADMIN/STAFF` en codigo, cubierto por regresion. No agrega tablas,
  roles dinamicos ni reemplaza `@Roles(...)`/`RolesGuard`.
- Hito 27.2 expone `GET /users/role-permissions` como endpoint read-only
  protegido por `ADMIN`, derivado desde el registry backend y sin payload de
  escritura. La pantalla Equipo muestra la matriz informativa `ADMIN/STAFF`
  sin editor de permisos, roles dinamicos ni secretos.
- Hito 27.3 valida integralmente permisos y auditoria: registry canonico,
  endpoint read-only, bloqueos `STAFF`, acciones operativas permitidas, eventos
  `auth.role_denied` sin secretos y UI Equipo responsive. Se corrigio el
  acceso directo frontend a `/users` para que `STAFF` vea bloqueo claro antes
  de renderizar acciones administrativas; el backend conserva el `403` como
  control final.
- Hito 28.0 documenta el modelo objetivo de notificaciones y automatizaciones
  en `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`. La decision de seguridad es
  partir con notificaciones internas in-app, no copiar contenido sensible a la
  notificacion, usar deduplicacion y dejar email/WhatsApp/SMS/webhooks para
  fases con configuracion explicita.
- Hito 28.1 implementa el backend MVP de notificaciones internas con modelo
  `Notification`, API protegida por `ADMIN/STAFF`, visibilidad por destinatario
  directo/rol/global ADMIN, sanitizacion de `metadata`, dedupeKey unico y
  auditoria segura sin `title`, `summary` ni metadata completa.
- Hito 28.2 agrega el centro frontend de notificaciones in-app. La UI consume
  solo endpoints protegidos, muestra mensajes claros para `401/403` y no
  expone metadata completa, `dedupeKey` ni IDs tecnicos al usuario final.
- Hito 28.3 agrega reglas automaticas iniciales como servicio backend interno,
  sin endpoint manual ni scheduler persistente. Las reglas crean
  notificaciones in-app idempotentes para `ADMIN`, con metadata acotada y
  auditoria segura de sync.
- Hito 28.4 valida integralmente notificaciones: API protegida, visibilidad
  por usuario/rol/global `ADMIN`, acciones `read`/`dismiss`, filtros,
  idempotencia por `dedupeKey`, metadata segura, auditoria
  `notification.created/read/dismissed` y `notification_rules.synced`, y centro
  frontend responsive sin exponer secretos ni metadata completa.
- Hito 29.0 documenta el contrato de reportes y dashboard operativo en
  `docs/REPORTS_DASHBOARD_MODEL.md`. La decision de seguridad es separar datos
  operativos de datos financieros/personales, reservar reportes globales y
  exportaciones para permisos futuros `reports.view` y
  `exports.personal_data`, ocultar costos/margen/referencias completas a
  `STAFF` y auditar exportaciones futuras sin guardar filas ni notas completas.
- Hito 29.1 implementa `GET /reports/dashboard` como endpoint read-only
  protegido por `ADMIN/STAFF`. `STAFF` recibe una variante acotada: ventas y
  pagos propios/asignados, atenciones asignadas y caja sin efectivo esperado ni
  diferencias. La respuesta no expone referencias completas de pago, costos,
  margen, metadata de notificaciones, contenido clinico, snapshots completos,
  `passwordHash`, tokens ni `storageKey`.
- Hito 29.2 conecta el Dashboard frontend con `GET /reports/dashboard`.
  La UI renderiza solo agregados recibidos, no calcula diferencias de caja,
  separa ventas pendientes de ingreso confirmado, muestra campos enmascarados
  como `No disponible para tu rol` y no expone metadata sensible,
  `storageKey`, snapshots, contenido clinico, JWT ni `passwordHash`.
- Hito 30.0 documenta el modelo tecnico de privacidad y datos personales en
  `docs/PRIVACY_DATA_PROTECTION_MODEL.md`: inventario por entidad, riesgos,
  minimizacion, auditoria, derechos de titulares, bloqueo/anonimizacion,
  retencion, proveedores, politica configurable y QA. No cambia permisos,
  Prisma ni codigo funcional.
- Hito 30.1 agrega `docs/PRIVACY_DATA_CATALOG.md` como catalogo tecnico por
  entidad/campo. Define clasificacion, finalidad tecnica, origen,
  obligatoriedad, roles visibles, exportacion futura, retencion,
  bloqueo/anonimizacion, riesgos, validacion legal y campos que deben quedar
  fuera de logs/reportes/exportaciones normales. No cambia permisos, Prisma ni
  codigo funcional.
- Hito 30.2 implementa privacy settings por negocio en
  `BusinessSettings.privacySettings` como JSON estructurado no secreto.
  `PATCH /business-settings` sigue reservado a `ADMIN`; `GET` devuelve la
  configuracion no secreta a usuarios autenticados. El DTO rechaza claves
  desconocidas, valida email, limita textos/listas y la auditoria
  `business_settings.privacy_updated` guarda solo campos, flags y conteos.
- Hito 30.3A implementa `PrivacyRequest` y `/privacy-requests` como backend
  ADMIN-only para solicitudes internas de titulares. `STAFF` recibe `403`; DTOs
  cerrados validan email, enums y largos; estados terminales no se reabren; la
  auditoria guarda solo tipo, estado, flags y campos cambiados, sin textos
  completos, emails, telefonos ni payloads.
- Hito 30.3B agrega frontend `/privacy-requests` como pantalla ADMIN-only. La
  navegacion oculta `Privacidad` a `STAFF` y `AdminRoute` muestra bloqueo claro
  si entra por URL directa. La UI no pide documentos de identidad ni adjuntos,
  exige resumen para completar/rechazar, bloquea visualmente cambios de estado
  terminales y muestra que plazos/resoluciones requieren validacion legal.
- Hito 30.4A implementa backend MVP `GET /privacy-requests/:id/export`
  protegido por JWT y rol `ADMIN`. Exige `customerId`, devuelve JSON
  versionado con secciones vinculadas al cliente/titular, omite credenciales,
  hashes, localizadores internos, binarios, snapshots de documentos, metadata
  cruda de auditoria y valores personalizados sin clasificacion, y audita
  `privacy_request.export_generated` con IDs, actor, `requestId` y conteos.
- Hito 30.5A implementa backend MVP para bloqueo operativo y anonimizacion MVP
  del registro maestro. `POST /privacy-requests/:id/block-customer` y
  `POST /privacy-requests/:id/anonymize-customer` son ADMIN-only, exigen
  `customerId`, actuan en transaccion, preservan historicos y snapshots, y
  auditan con metadata minima sin PII completa ni secretos. Historicos y
  snapshots pueden conservarse por trazabilidad; requiere validacion legal.
- Hito 30.5B agrega controles frontend ADMIN en `/privacy-requests` para esas
  acciones sensibles. La UI exige confirmacion explicita, bloquea acciones sin
  `customerId`, muestra estados de carga/exito/error, refresca solicitudes y
  clientes/tutores tras terminar, y no declara borrado legal ni cumplimiento
  automatico.
- Hito 30.6 completa QA integral de privacidad: busquedas de secretos/frases
  prohibidas, Prisma, backend/frontend, regression `216/216`, config safety
  `5/5`, QA API real con Auth y QA UI desktop/mobile de `/privacy-requests`.
- API con autenticacion JWT Bearer, roles iniciales, reset de password reutilizable, logout con revocacion simple de access tokens, rate limit anti abuso en endpoints sensibles de Auth, CRUD operativo de servicios, fichas clinicas y recordatorios, base de campos personalizados e historial visible de actividad.
- Hito 8 de historial visible cerrado con pruebas integradas de Auth, Swagger y metadata segura.
- Base segura reutilizable implementada en Hito 2.5.
- Validacion global, envelope de respuestas, filtro global de errores, request id, logs tecnicos, `helmet`, CORS local y `SystemEvent` ya existen.
- Configuracion central tipada implementada para entorno, puerto, Auth futuro, 2FA futura, Captcha futuro, Swagger y CORS.
- Configuracion de negocio `BusinessSettings` implementada en base de datos para nombre, contacto, moneda, zona horaria, branding futuro, labels y flags futuros de modulos/seguridad a nivel negocio.
- Campos personalizados implementados con `CustomFieldDefinition` y `CustomFieldValue`, enums cerrados para entidad/tipo, validacion de `key`, `SELECT` y valores por tipo; su editor generico esta integrado en las seis entidades soportadas.
- Adjuntos implementados con `Attachment`, enums cerrados para entidad/categoria, almacenamiento local en `backend/uploads/`, storage key generada por servidor, endpoint binario protegido, validacion de firma/MIME para JPEG/PNG/WebP/PDF hasta 5 MB y decodificacion completa de imagenes con limite de 40 megapixeles.
- Historial visible implementado con `ActivityLog`, enum cerrado `ActivityLogEntityType` y endpoint `GET /activity/:entityType/:entityId`.
- Modelo `User` preparado para Auth con `passwordHash` obligatorio y `lastLoginAt` opcional.
- Seed demo actualizado para generar hash Argon2 del usuario `admin@vetlite.local` sin columna `password` en texto plano.
- Login JWT Bearer implementado en `POST /auth/login` con verificacion Argon2, respuesta sin `passwordHash`, actualizacion de `lastLoginAt` y eventos `SECURITY`.
- Guard JWT global implementado para proteger `/tutors`, `/customers`, `/pets`, `/subjects`, `/appointments`, `/bookings`, `/services`, `/clinical-records`, `/subject-records`, `/reminders`, `/business-settings`, `/custom-fields`, `/attachments`, `/activity`, `/privacy-requests`, `/privacy-requests/:id/export`, `/privacy-requests/:id/block-customer` y `/privacy-requests/:id/anonymize-customer` cuando `AUTH_ENABLED=1`.
- Guard de roles reusable implementado con `@Roles(...)` para proteger acciones sensibles del CRUD.
- `DELETE` de tutores, mascotas, citas, servicios, fichas clinicas y recordatorios requiere rol `ADMIN` cuando `AUTH_ENABLED=1`.
- Crear, editar y borrar definiciones de campos personalizados requiere rol `ADMIN` cuando `AUTH_ENABLED=1`; leer y guardar valores requiere usuario autenticado.
- Recuperacion/reset de password implementado con `PasswordResetToken`, hash del token, expiracion y uso unico.
- Logout implementado en `POST /auth/logout` con `AuthRevokedToken`; guarda solo `jtiHash` del JWT y rechaza tokens revocados con `401 AUTH_TOKEN_REVOKED`.
- Rate limit configurable implementado en `POST /auth/login`, `POST /auth/logout`, `POST /auth/password-reset/request` y `POST /auth/password-reset/confirm`; responde `429 RATE_LIMIT_EXCEEDED` y registra `auth.rate_limit_exceeded`.
- `AUTH_ENABLED=0` permite acceso sin token solo para desarrollo/demo local; `APP_ENV=production` exige `AUTH_ENABLED=1`.
- `RATE_LIMIT_ENABLED=0` desactiva el rate limit para demo local; `APP_ENV=production` exige `RATE_LIMIT_ENABLED=1`.
- Base de datos local con credenciales de desarrollo.
- Swagger esta habilitado para documentacion local y puede desactivarse con `SWAGGER_ENABLED=0`.
- No hay despliegue productivo.
- QA integral automatizada disponible mediante `npm.cmd run test:qa`: la regresion cubre Auth, roles, usuarios, CRUD, WorkSessions, productos usados en atenciones, documentos, cotizaciones con productos, inventario, ventas, pagos, caja diaria, notificaciones, dashboard, privacidad, solicitudes de titulares y exportacion JSON, mas 5 reglas de configuracion segura.
- Hito 23.1 implemento la capa MVP de cotizaciones sin PDF: modelos Prisma, endpoints `/quotes`, pantalla `/quotes`, estados controlados, permisos ADMIN/STAFF y auditoria segura.
- Hito 23.2 implemento PDF no tributario de cotizaciones mediante `GeneratedDocument`/`Attachment`, descarga protegida por `/documents/:id/file`, `DocumentEntityType.QUOTE`, snapshot inmutable, permisos ADMIN/STAFF propios/asignados y auditoria `quote.document_generated` sin contenido sensible.
- Hito 25.1 habilito productos en cotizaciones con `QuoteItem.productId?` y
  snapshots de producto. La auditoria registra IDs, tipos, cantidades y flags,
  sin snapshots completos; cotizar, transicionar o generar PDF no mueve stock ni
  crea `InventoryMovement`.
- Hito 25.2 habilito productos usados en atenciones mediante
  `WorkSessionProduct`, separado de servicios. Las mutaciones requieren
  atencion `IN_PROGRESS`, permisos ADMIN o STAFF asignado, DTOs cerrados,
  bloqueo `FOR UPDATE` para productos con stock, stock no negativo y auditoria
  segura sin snapshots completos ni contenido clinico.
- Hito 25.3 valido integralmente la conexion operacional entre cotizaciones,
  PDFs, atenciones e inventario: cotizaciones no mueven stock, atenciones si
  mueven/reversan cuando corresponde, permisos ADMIN/STAFF asignado/no asignado
  se cumplen, terminales bloquean mutaciones y auditoria no expone datos
  clinicos, snapshots completos, JWT, `passwordHash`, `storageKey` ni PDF.
- Hito 25.4 expuso la gestion de productos usados en `/work-sessions` sin
  cambiar permisos backend: acciones visibles solo en `IN_PROGRESS`, lineas
  anuladas bloqueadas, mensaje claro para `403 WORK_SESSION_MANAGEMENT_DENIED`
  y refresco de inventario despues de mutaciones.
- Hito 26.0 documento ventas, pagos y caja en
  `docs/SALES_PAYMENTS_CASH_MODEL.md` sin implementar Prisma ni endpoints. Las
  decisiones de seguridad quedan fijadas antes de codificar: pagos separados de
  ventas, abonos como pagos individuales, anulaciones con motivo, caja abierta
  para asociar cobros, prohibicion de datos sensibles de tarjeta y stock movido
  solo por venta confirmada, nunca por pago/caja.
- Hito 26.1 implemento backend base de ventas sin pagos/caja: `Sale`,
  `SaleItem`, `BusinessSettings.salesModuleEnabled`, endpoints `/sales`,
  conversion desde cotizacion aceptada y atencion completada, confirmacion con
  `SALE_OUT`, anulacion con `SALE_VOID`, permisos `ADMIN`/`STAFF`, anulacion
  solo `ADMIN` y auditoria segura sin notas, snapshots completos, datos
  clinicos, JWT, `passwordHash` ni `storageKey`.
- Hito 26.8 implemento backend base de pagos internos sin caja ni frontend:
  `Payment`, `PaymentMethod`, endpoints `GET/POST /sales/:id/payments` y
  `POST /payments/:id/void`, saldo derivado desde pagos activos, bloqueo de
  sobrepago, pagos permitidos solo en ventas `PENDING`/`CONFIRMED`, anulacion
  `ADMIN` y auditoria `payment.created`/`payment.voided` sin referencia/nota
  completa ni datos de tarjeta.
- Hito 26.10 documento caja diaria sin implementar schema ni codigo:
  `CashSession`/`CashMovement`, una caja abierta por negocio en MVP, bloqueo de
  pagos sin caja abierta, cierre terminal, diferencia auditable y metadata
  segura para apertura, cierre, movimientos y asociacion de pagos.
- Hito 26.11 implemento backend MVP de caja diaria: `CashSession`,
  `CashMovement`, `Payment.cashSessionId?`, indice unico parcial PostgreSQL
  para una sola caja `OPEN`, endpoints protegidos de caja, bloqueo de pagos sin
  caja abierta, bloqueo de mutaciones/anulaciones sobre caja `CLOSED` y
  auditoria segura sin notas ni motivos completos.
- Hito 26.4E agrego `/subject-records` como alias backend conservador de
  `/clinical-records`: `subjectId` se transforma temporalmente a `petId` solo
  en el borde HTTP, mientras `ClinicalRecordsService` conserva validaciones,
  auditoria sin contenido clinico y bloqueos de WorkSession terminal.
- Hito 26.5E migro `ClinicalRecordsPage.tsx` para consumir
  `subjectRecordsApi` contra `/subject-records`, manteniendo ruta visible
  `/clinical-records`, labels VetLite, payload compatible `petId`, entity type
  `CLINICAL_RECORD` para custom fields/historial y la regla de no copiar notas,
  diagnostico ni tratamiento a logs, auditoria o metadata nueva.
- Hito 26.6B agrego aliases LiteCore a enums transversales de backend
  (`CUSTOMER`, `SUBJECT`, `BOOKING`, `SUBJECT_RECORD`) sin retirar valores
  legacy ni hacer backfill. Custom fields, attachments, activity logs y
  documents aceptan legacy+nuevo, resuelven contra las tablas actuales y
  preservan snapshots, acciones historicas y labels visibles VetLite.
- Hito 26.6G ejecuto el backfill controlado de columnas consultables hacia
  enums LiteCore con preflight sin colisiones y transaccion. Se preservaron
  `GeneratedDocument.snapshot`, `ActivityLog.action`, titulos, descripciones,
  metadata y `SystemEvent`; el postflight quedo en 0 legacy para las columnas
  migradas.
- Hito 24.0 documento productos e inventario simple en `docs/INVENTORY_MODEL.md`.
  La regla de seguridad principal queda definida antes de implementar: el stock
  no se edita directamente desde producto; todo cambio debe crear un
  `InventoryMovement` en la misma transaccion backend.
- Hito 24.1 implemento backend base de productos e inventario: `Product`,
  `ProductCategory`, `Supplier`, `InventoryMovement`, endpoints `/products` y
  `/inventory`, movimientos transaccionales con bloqueo de fila, costos ocultos
  a `STAFF`, `currentStock` fuera del DTO de producto e indices unicos
  parciales para `barcode`/`internalCode` de productos activos.
- Hito 24.2 implemento frontend `/products` para productos e inventario:
  `STAFF` puede listar/buscar/ver historial, acciones administrativas quedan
  deshabilitadas visualmente y el backend sigue protegiendo catalogo y
  movimientos con `ADMIN`.
- Hito 24.3 agrego `GET /inventory/summary` como resumen de alertas de solo
  lectura para `ADMIN` y `STAFF`; las alertas solo consideran productos activos
  que controlan stock, ocultan costos a `STAFF` y no ejecutan movimientos.
- Hito 32.3 actualizo coordinadamente Nest/Express/Multer/Config/Swagger y
  elimino las 12 vulnerabilidades de produccion conocidas: `npm audit
  --omit=dev` reporta 0 al 2026-07-16.

## Checklist por area

### Identidad y acceso

- [x] Definir estrategia de autenticacion: JWT Bearer para el backend inicial.
- [x] Definir configuracion para activar o desactivar autenticacion en entornos de desarrollo, demo o pruebas.
- [x] Preparar almacenamiento seguro de password con `passwordHash` y hash Argon2.
- [x] Implementar login con almacenamiento seguro de password.
- [x] Proteger rutas de negocio con JWT cuando `AUTH_ENABLED=1`.
- [x] Bloquear `APP_ENV=production` si `AUTH_ENABLED=0`.
- [x] Usar roles iniciales `ADMIN` y `STAFF`.
- [x] Mantener roles iniciales `ADMIN` y `STAFF` en el modelo de datos.
- [x] Proteger rutas administrativas por rol.
- [x] Documentar el modelo objetivo de permisos finos, roles base futuros,
  presets por rubro y acciones auditables en `docs/ROLE_PERMISSION_MODEL.md`.
- [x] Implementar un registry backend tipado de permisos por accion con mapeo
  derivado `ADMIN/STAFF` y regresion de permisos criticos.
- [x] Exponer una matriz read-only de permisos por rol para `ADMIN` sin aceptar
  payloads de escritura ni crear roles dinamicos.
- [ ] Integrar permisos por accion en guards o decoradores solo cuando exista
  un hito especifico para migrar controles desde `@Roles(...)`.
- [ ] Auditar cambios futuros de rol/permisos con metadata segura, sin
  secretos ni datos sensibles completos.
- [x] Agregar logout o invalidacion de sesion/token.
- [x] Implementar recuperacion/reset de password con token temporal, hash del token, expiracion y uso unico.
- [x] Agregar rate limit para endpoints sensibles de autenticacion y recuperacion de cuenta.
- [x] Definir politica inicial de usuarios inactivos: no pueden iniciar sesion, no validan JWT activo y no aparecen como profesionales seleccionables.
- [x] Impedir que acciones normales de administracion de usuarios dejen el sistema sin al menos un `ADMIN` activo.
- [ ] Evaluar autenticacion de dos factores como opcion futura para usuarios administradores.

### Validacion de entrada

- [x] Validar DTOs en NestJS antes de llegar a servicios.
- [x] Rechazar campos desconocidos cuando corresponda.
- [x] Normalizar campos basicos en CRUD de tutores, mascotas, citas, servicios, fichas clinicas y recordatorios.
- [x] Validar rango de hora en citas.
- [x] Validar existencia de relaciones antes de escribir tutores, mascotas, citas, fichas clinicas y recordatorios.
- [ ] Evitar que IDs externos controlen relaciones sin autorizacion cuando exista Auth.
- [x] Validar duracion y precio en CRUD de servicios.
- [x] Validar que `appointmentId` de recordatorios exista y pertenezca a la misma mascota.
- [x] Validar entidades y tipos permitidos para campos personalizados con enums cerrados.
- [x] Validar formato seguro de `CustomFieldDefinition.key`.
- [x] Validar que campos `SELECT` tengan opciones y que los valores pertenezcan a esas opciones.
- [x] Validar que valores personalizados calcen con `TEXT`, `NUMBER`, `BOOLEAN`, `DATE` o `SELECT`.
- [x] Validar entidades y categorias permitidas para adjuntos con enums cerrados.
- [x] Validar firma binaria, MIME, categoria y tamano de adjuntos: JPEG, PNG, WebP o PDF hasta 5 MB; `PHOTO` requiere imagen.
- [x] Decodificar completamente imagenes con Sharp y limitar a 40 megapixeles antes de persistirlas.
- [x] Limitar la accion principal a adjuntos visuales de categoria `PHOTO`.
- [x] Generar `storageKey` desde el servidor y resolver rutas dentro de `backend/uploads/` para evitar path traversal.
- [x] Validar productos usados en atenciones: producto existente/activo al
  agregar, cantidad positiva, campos snapshot rechazados desde cliente y stock
  suficiente cuando `controlsStock=true`.
- [x] Validar ventas backend: items cerrados `SERVICE`/`PRODUCT`/`MANUAL`,
  cantidad positiva, snapshots derivados en backend, totales calculados por
  servidor, transiciones explicitas y stock suficiente al confirmar productos
  controlados.
- [x] Validar pagos backend: monto entero positivo, metodo controlado,
  referencia/nota acotadas, ventas permitidas `PENDING`/`CONFIRMED`, bloqueo de
  sobrepago y rechazo de datos de tarjeta completos en referencia `CARD`.
- [x] Validar caja backend: apertura `ADMIN`, monto inicial no negativo, una
  sola caja `OPEN`, movimientos administrativos positivos con tipo controlado,
  cierre con conteo no negativo y nota obligatoria ante diferencia.

### Proteccion de datos

- [x] Clasificar datos personales: tutor, contacto, direccion y notas.
- [x] Clasificar datos sensibles iniciales: fichas clinicas, diagnostico y tratamiento.
- [x] No exponer `passwordHash`, passwords, tokens planos, hashes de reset ni JWT revocados en respuestas publicas.
- [x] Usar respuesta generica en solicitud de reset para no revelar si el email existe.
- [x] Evitar guardar passwords, tokens o claves de rate limit en metadata de eventos.
- [x] Evitar guardar notas, diagnostico o tratamiento de fichas clinicas en metadata de eventos.
- [x] Evitar guardar valores personalizados completos en metadata de eventos.
- [x] Evitar guardar bytes, base64 o contenido de archivos en tablas de negocio o metadata de eventos.
- [x] Evitar exponer rutas internas de almacenamiento local en respuestas publicas; usar `fileUrl` protegido.
- [x] Evitar guardar notas, diagnostico, tratamiento o valores personalizados completos en metadata visible de `ActivityLog`.
- [ ] Evitar exponer datos internos en respuestas innecesarias.
- [ ] Definir reglas de retencion y eliminacion.
- [x] Documentar que datos se usan en seeds y demos.

### Base de datos y Prisma

- [x] Usar Prisma para reducir riesgo de SQL injection en operaciones normales.
- [ ] Revisar cualquier uso de `$queryRaw` antes de exponer datos de negocio.
- [x] Mantener migraciones versionadas.
- [x] Aplicar constraints de unicidad e integridad donde el dominio lo requiera para campos personalizados: `entityType + key` en definiciones y `fieldDefinitionId + entityType + entityId` en valores.
- [x] Proteger `WorkSessionProduct` con checks PostgreSQL de cantidad positiva,
  precio no negativo, consistencia de correccion/anulacion y trigger que bloquea
  mutaciones cuando la `WorkSession` esta terminal.
- [ ] Revisar periodicamente referencias polimorficas de `CustomFieldValue`, porque no existe una FK directa hacia cada tabla destino.
- [ ] Revisar periodicamente referencias polimorficas de `Attachment`, porque no existe una FK directa hacia cada tabla destino.
- [ ] Revisar periodicamente referencias polimorficas de `ActivityLog`, porque no existe una FK directa hacia cada tabla destino.
- [ ] Definir estrategia de backup antes de produccion.

### Configuracion y secretos

- [x] Mantener `.env` fuera de Git.
- [x] Separar configuracion tecnica `.env` de configuracion editable de negocio en `BusinessSettings`.
- [x] Verificar que no haya secretos reales en documentacion o seeds.
- [ ] Usar secretos JWT distintos por ambiente.
- [ ] Evitar credenciales por defecto en produccion.
- [x] Documentar variables requeridas en `.env.example`.

### API y errores

- [x] Definir formato comun de errores.
- [x] No filtrar stack traces en respuestas productivas.
- [x] Devolver `401` para token ausente/invalido y `403` para rol insuficiente.
- [ ] Agregar versionado de API si el contrato empieza a estabilizarse.
- [x] Permitir desactivar Swagger por ambiente con `SWAGGER_ENABLED`.
- [x] Devolver `429 RATE_LIMIT_EXCEEDED` para endpoints sensibles cuando se supera el limite configurado.
- [ ] Proteger Swagger si se publica en un entorno accesible fuera de desarrollo.
- [x] Agregar limite de payload para uploads de adjuntos.
- [ ] Definir limites por categoria cuando se implementen documentos, recetas, consentimientos o examenes.

### Navegador, CORS y frontend futuro

- [x] Definir origenes permitidos para CORS desde configuracion central.
- [ ] Revisar cookies, SameSite, Secure y HttpOnly si se usan sesiones.
- [ ] Preparar proteccion CSRF si aplica.
- [ ] Evitar renderizar HTML desde datos no confiables.

### Dependencias y supply chain

- [x] Ejecutar auditoria de dependencias en hitos relevantes.
- [x] Documentar vulnerabilidades transitivas conocidas antes de actualizar dependencias mayores.
- [x] Actualizar NestJS 10 a 11 de forma coordinada y validar Express 5,
  multipart, Swagger, guards, errores, CORS, rate limit y contratos HTTP.
- [ ] Revisar actualizaciones de Prisma y TypeScript en hitos separados.
- [x] Mantener lockfile versionado.
- [ ] Evitar paquetes innecesarios.
- [x] Documentar comandos de verificacion antes de release.
- [x] Agregar comando integral de regresion para backend, Prisma, frontend y configuracion segura.

### Regresion y configuracion segura

- [x] Probar automaticamente Auth, roles, CRUD, relaciones y validaciones principales.
- [x] Probar automaticamente campos personalizados en las seis entidades soportadas.
- [x] Probar automaticamente adjuntos, documentos PDF y privacidad de auditoria.
- [x] Probar inicio, consulta, permisos, filtros y auditoria segura de WorkSessions.
- [x] Probar automaticamente productos usados en atenciones con consumo/reversa
  de inventario, permisos STAFF asignado/no asignado, bloqueos terminales,
  auditoria segura, historial de producto y resumen de inventario.
- [x] Exponer en frontend productos usados en atenciones sin mezclar servicios,
  bloqueando visualmente terminales/lineas anuladas y manteniendo mensajes
  claros para permisos `STAFF` no asignado.
- [x] Probar automaticamente que cotizaciones con productos, PDF y transiciones
  de cotizacion no modifican stock ni crean movimientos de inventario.
- [x] Probar automaticamente ventas base: venta directa `DRAFT`/`PENDING`,
  confirmacion con `SALE_OUT`, bloqueo por stock insuficiente, conversion desde
  cotizacion, conversion desde atencion sin doble descuento, anulacion con
  `SALE_VOID`, permisos `ADMIN`/`STAFF` y auditoria segura.
- [x] Probar automaticamente pagos base: pago total, abono parcial, bloqueo de
  sobrepago, bloqueo en estados no permitidos, listado, anulacion `ADMIN`,
  bloqueo de anulacion por `STAFF`, pagos anulados fuera del saldo y auditoria
  segura.
- [x] Probar administracion base de usuarios/profesionales, bloqueo de STAFF, usuarios inactivos, invariantes de `ADMIN` activo y respuestas sin `passwordHash`.
- [x] Rechazar produccion con Auth, rate limit o JWT secret inseguros.
- [x] Verificar modo demo local con Auth y rate limit desactivados.
- [x] Limpiar datos, archivos, eventos y procesos temporales al terminar QA.
- [x] Aplicar flags de modulos tanto en frontend como en backend.
- [x] Mostrar errores globales y de conexion sin exponer informacion tecnica sensible.
- [ ] Automatizar interacciones E2E completas del navegador con Playwright u otra herramienta equivalente.

### Logging, auditoria y monitoreo

- [x] Agregar request id por request.
- [x] Agregar logs tecnicos por request.
- [x] Crear base de eventos `SystemEvent`.
- [x] Registrar cambios principales de tutores, mascotas, citas, servicios, fichas clinicas y recordatorios como eventos `AUDIT`.
- [x] Etiquetar eventos con `layer` y `module` para ubicar capa tecnica y modulo de origen.
- [x] Registrar login exitoso y fallido como eventos `SECURITY`.
- [x] Registrar intentos a rutas protegidas sin token o con token invalido como eventos `SECURITY`.
- [x] Registrar permisos denegados por rol cuando existan roles aplicados.
- [x] Registrar solicitud, confirmacion y fallos de reset de password como eventos `SECURITY`.
- [x] Registrar logout y uso de token revocado como eventos `SECURITY`.
- [x] Registrar bloqueos por rate limit como eventos `SECURITY`.
- [x] Evitar metadata de auditoria con datos clinicos sensibles.
- [x] Registrar creacion, edicion, borrado/desactivacion de definiciones de campos personalizados como eventos `AUDIT`.
- [x] Registrar cambios de valores personalizados como eventos `AUDIT` sin guardar los valores completos.
- [x] Registrar cambios de adjuntos como eventos `AUDIT` sin guardar contenido de archivo.
- [x] Registrar actividad visible para foto principal de mascota sin guardar contenido de archivo.
- [x] Definir eventos auditables para fichas clinicas y recordatorios.
- [x] Crear `ActivityLog` separado de `SystemEvent` para historial visible de usuario final.
- [x] Registrar actividad visible para tutores, mascotas, citas, servicios, fichas clinicas, recordatorios y campos personalizados.
- [x] Registrar inicio directo y desde cita de WorkSessions sin snapshots, contactos ni contenido clinico en metadata.
- [x] Registrar administracion de usuarios con metadata segura, sin password plano, hash ni secretos.
- [x] Registrar bloqueos de reglas administrativas de usuarios con metadata segura, sin password plano, hash ni secretos.
- [x] Registrar cotizaciones con metadata segura: IDs, estado, modo, conteos, totales y flags, sin items completos, terminos, observaciones extensas, snapshots PDF, pagos ni contenido clinico.
- [x] Registrar cotizaciones con productos usando IDs, tipos de item,
  cantidades y flags seguros, sin nombres/barcodes snapshot completos ni datos
  sensibles.
- [x] Registrar generacion de PDF de cotizacion con metadata segura, sin
  descripciones completas de items, notas, terminos, `storageKey`, snapshot PDF,
  pagos ni contenido clinico.
- [x] Registrar productos e inventario con metadata segura: IDs, tipo de
  movimiento, motivo, delta, stock anterior/nuevo y flags, sin notas extensas,
  costos visibles para roles no autorizados, datos clinicos ni secretos.
- [x] Registrar productos usados en atenciones con metadata segura: IDs de
  atencion, linea, producto y movimiento, cantidades, unidad, flags
  `controlsStock`/barcode, stock anterior/nuevo y origen `WORK_SESSION`, sin
  nombres, barcodes, snapshots completos, costos ni contenido clinico.
- [x] Registrar ventas con metadata segura: `sale.created`, `sale.confirmed`,
  `sale.cancelled`, `sale.voided`, `inventory.sale_out` e
  `inventory.sale_void`, usando IDs, estados, totales, conteos, flags y stock
  anterior/nuevo sin notas, snapshots completos, nombres/barcodes completos,
  contenido clinico ni secretos.
- [x] Registrar pagos con metadata segura: `payment.created` y
  `payment.voided` usan IDs, monto, metodo, flags de referencia/notas y saldos,
  sin referencia completa, notas completas ni datos de tarjeta.
- [x] Definir auditoria futura para caja: `cash_session.opened`,
  `cash_session.closed`, `cash_movement.created`.
- [x] Definir auditoria futura para anulacion de movimientos y asociacion de
  pagos a caja: `cash_movement.voided` y `payment.linked_to_cash_session`.
- [x] Implementar auditoria de caja con metadata segura: IDs, montos, estado,
  metodo, tipo de movimiento y flags; sin notas completas, motivos completos,
  referencias completas ni datos de tarjeta.
- [x] Definir auditoria especial futura para cambios de permisos, exportacion
  de datos personales, reportes sensibles, cierre de caja, ajustes de
  inventario, anulaciones y cambios de configuracion.
- [x] Definir que ventas, pagos y movimientos de caja no se borran; se anulan
  con actor, fecha y motivo.
- [x] Definir e implementar que pagos internos no guardan datos sensibles de
  tarjetas, pasarelas ni tokens, y que metadata de eventos guarda solo metodo,
  monto, IDs, saldos y flags seguros.
- [x] Proteger `GET /activity/:entityType/:entityId` con JWT cuando `AUTH_ENABLED=1`.
- [x] Mantener metadata visible sin contenido clinico sensible ni valores personalizados completos.
- [x] Verificar desde frontend que valores personalizados de Tutores y Citas no aparezcan completos en `SystemEvent`, `ActivityLog` ni logs tecnicos.
- [ ] Evitar logs con datos clinicos sensibles en futuras capas de frontend/importacion.
- [ ] Preparar alertas para errores y fallos de base de datos.

## Hito 22.2A: inicio y consulta de WorkSessions

- [x] Exigir JWT y roles `ADMIN` o `STAFF`.
- [x] Derivar tutor y snapshots exclusivamente desde registros backend.
- [x] Impedir que `STAFF` asigne otro profesional.
- [x] Exigir profesional activo y permitir asignacion alternativa solo a `ADMIN`.
- [x] Aceptar solo citas `SCHEDULED` o `CONFIRMED` y una WorkSession por cita.
- [x] Excluir notas, diagnostico y tratamiento de listado y detalle general.
- [x] Serializar cantidades Decimal mediante string estable.
- [x] Limitar metadata de auditoria a IDs, estado, timestamps, flags y conteos.

## Hito 22.2B: servicios realizados de WorkSessions

- [x] Permitir mutaciones solo en WorkSessions `IN_PROGRESS`.
- [x] Permitir a `ADMIN` cualquier atencion en curso y a `STAFF` solo la
  atencion donde es profesional asignado.
- [x] Copiar snapshots exclusivamente desde un `Service` activo y rechazar
  campos de snapshot enviados por cliente.
- [x] Validar cantidad decimal positiva y rechazar servicios duplicados.
- [x] Conservar snapshots al actualizar cantidad y mantener intacto el catalogo
  al quitar una asociacion.
- [x] Limitar eventos de servicios realizados a IDs, cantidad, estado y flags
  seguros, sin nombres, descripciones, precios, totales ni contenido clinico.

## Hito 22.2C: cancelacion controlada de WorkSessions

- [x] Permitir cancelacion solamente desde `IN_PROGRESS`, con `ADMIN` global y
  `STAFF` limitado al profesional asignado.
- [x] Validar motivo obligatorio, recortado y maximo 500 caracteres; rechazar
  estado, `closedAt`, actor y snapshots enviados por cliente.
- [x] Derivar actor, snapshot historico y `closedAt` en backend.
- [x] Aplicar checks PostgreSQL para consistencia completa de cancelacion.
- [x] Proteger WorkSessions `CANCELLED` contra borrado fisico y cambio posterior
  de estado.
- [x] Rechazar en PostgreSQL mutaciones de servicios que compitan con una
  transicion terminal.
- [x] Exponer solo presencia de motivo en resumen y limitar auditoria a IDs,
  estados, timestamp, flag de motivo y actor.

## Hito 22.3A: integridad del cierre clinico

- [x] Mantener `ClinicalRecord` independiente funcionando sin `WorkSession`.
- [x] Permitir preparar o asociar una ficha clinica principal solo mientras la
  `WorkSession` esta `IN_PROGRESS`.
- [x] Exigir que `ClinicalRecord.petId` coincida con `WorkSession.petId` al
  asociar una ficha a una atencion.
- [x] Proteger `ClinicalRecord.workSessionId` como unico cuando existe, para
  que una atencion tenga como maximo una ficha clinica principal.
- [x] Rechazar en PostgreSQL cualquier transicion a `COMPLETED` sin ficha
  clinica asociada a la misma mascota.
- [x] Rechazar en backend y PostgreSQL actualizacion o borrado fisico normal de
  fichas clinicas vinculadas a `WorkSession` terminal.
- [x] Mantener `CANCELLED` sin requisito de ficha clinica.
- [x] Evitar que `SystemEvent` y `ActivityLog` guarden notas, diagnostico,
  tratamiento o contenido clinico completo en eventos de fichas y atenciones.

## Hito 22.3B: completar atencion y generar ficha clinica

- [x] Permitir cierre solamente desde `IN_PROGRESS`, con `ADMIN` global y
  `STAFF` limitado al profesional asignado.
- [x] Rechazar cierre de `CANCELLED` y `COMPLETED` como estados terminales.
- [x] Derivar actor, `closedAt`, mascota, tutor, profesional y relacion con
  `WorkSession` en backend; rechazar campos de estado, actor o fecha enviados
  por cliente.
- [x] Ejecutar creacion/asociacion de `ClinicalRecord`, cierre de cita
  relacionada y cambio a `COMPLETED` dentro de una transaccion Prisma.
- [x] Crear una ficha clinica principal nueva, asociar una ficha independiente
  de la misma mascota o usar la ficha ya vinculada.
- [x] Exigir notas clinicas cuando el cierre debe crear una ficha nueva,
  porque `ClinicalRecord.notes` es obligatorio en el modelo actual.
- [x] Marcar la cita relacionada como `COMPLETED` cuando sigue en
  `SCHEDULED` o `CONFIRMED`.
- [x] Exponer solo `clinicalRecordId` y conteos seguros en WorkSession; no
  exponer notas, diagnostico ni tratamiento.
- [x] Registrar `work_session.completed` en `SystemEvent` y `ActivityLog` con
  IDs, estados, `closedAt`, flags seguros y actor, sin contenido clinico.

## Hito 24.0: diseno de productos e inventario

- [x] Documentar que `Product.currentStock` puede existir denormalizado, pero
  solo cambia mediante servicio/transaccion de inventario.
- [x] Documentar que el formulario normal de producto no debe aceptar cambios
  directos de stock.
- [x] Documentar `InventoryMovement` como historial inmutable de entradas,
  ajustes, salidas futuras y reversas futuras.
- [x] Definir que entradas no aceptan cantidades negativas ni cero.
- [x] Definir que ajustes MVP usan stock fisico final y backend calcula delta.
- [x] Definir que no se permite stock negativo por defecto y que
  `allowNegativeStock` queda como configuracion futura.
- [x] Definir permisos MVP: `ADMIN` administra catalogo, proveedores, entradas y
  ajustes; `STAFF` busca productos para operacion futura.
- [x] Definir que costos y observaciones no deben exponerse en auditoria visible
  ni a roles no autorizados.
- [x] Definir que codigo de barra es identificador local y no depende de API
  externa.
- [x] Definir que cotizaciones, PDFs de cotizacion y WorkSessions no mueven
  stock en Hito 24.

## Hito 24.1: backend de productos e inventario

- [x] Exigir `ADMIN` para crear, editar y desactivar productos, categorias y
  proveedores.
- [x] Permitir a `STAFF` listar/buscar productos y ver historial sin costos.
- [x] Permitir a `STAFF` ver resumen de alertas sin costos ni capacidad de
  modificar stock.
- [x] Rechazar `currentStock` desde `PATCH /products/:id` mediante DTO cerrado.
- [x] Cambiar stock solo desde movimientos de inventario transaccionales.
- [x] Bloquear producto inactivo o sin control de stock para movimientos.
- [x] Rechazar entradas con cantidad cero o negativa mediante DTO/checks.
- [x] Rechazar ajuste sin cambio con `INVENTORY_ADJUSTMENT_NO_CHANGE`.
- [x] Mantener stock no negativo por defecto mediante DTO/checks.
- [x] Registrar `stockBefore`, `quantityDelta`, `stockAfter`, usuario,
  `occurredAt`, motivo y observacion opcional.
- [x] Registrar auditoria sin copiar observaciones completas ni costos en
  `SystemEvent`/`ActivityLog`.
- [x] Usar indices unicos parciales PostgreSQL para `barcode` e
  `internalCode` solo en productos activos.

## Hito 24.2: frontend de productos e inventario

- [x] Mostrar `currentStock` como solo lectura en formularios de producto.
- [x] Evitar enviar `currentStock` desde frontend al crear o editar producto.
- [x] Deshabilitar acciones de catalogo y movimientos para `STAFF`.
- [x] Mantener mensajes entendibles para `403`, duplicados de barcode/codigo
  interno, producto inactivo, producto sin control de stock y validaciones de
  precio/cantidad.
- [x] No mostrar costos si el backend devuelve `unitCostCents=null` para
  `STAFF`.
- [x] No integrar API externa de barcode; la busqueda usa solo datos locales.

## Hito 24.3: alertas de inventario

- [x] Proteger `GET /inventory/summary` con JWT y roles `ADMIN` o `STAFF`.
- [x] Mantener el resumen como endpoint de solo lectura, sin cambios de stock.
- [x] Excluir productos inactivos y productos con `controlsStock=false` de
  bajo stock, sin stock y stock negativo.
- [x] Ocultar `unitCostCents` en movimientos recientes cuando el actor es
  `STAFF`.
- [x] Usar las alertas frontend solo para navegar a producto o historial, sin
  botones de modificacion de stock.
- [x] Cubrir con regresion automatizada que `STAFF` ve resumen pero no ejecuta
  movimientos.

## Hito 28.0: diseno de notificaciones y automatizaciones

- [x] Documentar que el MVP debe partir con notificaciones internas in-app, sin
  canales externos obligatorios.
- [x] Documentar que una notificacion no debe guardar contenido clinico,
  notas privadas completas, referencias de pago completas, snapshots completos,
  `storageKey`, JWT, hashes ni secretos.
- [x] Documentar severidad, categorias, destinatarios opcionales, entidad
  relacionada, estado leido/no leido, metadata segura e idempotencia.
- [x] Documentar que cambios de reglas y automatizaciones futuras deben
  auditarse con `SystemEvent`.
- [x] Implementar permisos backend para que un usuario no vea notificaciones
  de entidades que no puede consultar.
- [x] Implementar deduplicacion por `dedupeKey` antes de activar reglas
  automaticas.
- [x] Implementar frontend in-app sin exponer metadata completa, `dedupeKey`,
  secretos ni IDs tecnicos en la bandeja.
- [x] Mantener acciones frontend limitadas a leer y descartar; sin creacion
  manual, reglas automaticas ni canales externos desde UI.
- [x] Implementar reglas automaticas iniciales sin canales externos, sin
  scheduler persistente, con limite conservador por ejecucion y dedupeKey.
- [ ] Mantener email, WhatsApp, SMS y webhooks desactivados hasta tener
  configuracion por negocio, consentimiento/proposito y trazabilidad de
  entregas.
- [ ] Auditar toda automatizacion futura que mute datos, especialmente stock,
  ventas, pagos, caja, cotizaciones y fichas clinicas.

## Hito 29.0: diseno de reportes y dashboard operativo

- [x] Documentar dashboard operativo del dia con caja, ventas, pagos, agenda,
  atenciones, notificaciones e inventario.
- [x] Documentar reportes MVP: comercial, caja, inventario y operativo.
- [x] Definir que `STAFF` no debe ver costos, margen, diferencias financieras
  historicas amplias, referencias completas de pago ni exportaciones de datos
  personales.
- [x] Reutilizar permisos canonicos `reports.view` y
  `exports.personal_data`.
- [x] Definir que exportaciones futuras deben auditarse con metadata segura.
- [x] Documentar que reportes no deben exponer contenido clinico completo,
  notas internas completas, snapshots completos, `storageKey`, tokens, hashes
  ni secretos.
- [x] Definir criterios de exactitud para ventas pendientes, pagos anulados,
  caja cerrada, inventario por movimientos y productos usados en atencion.
- [x] Implementar primer endpoint de reportes `GET /reports/dashboard` con QA
  de permisos, privacidad y totales.
- [x] Integrar el Dashboard frontend con `GET /reports/dashboard` sin exponer
  datos enmascarados ni recalcular metricas sensibles en cliente.
- [ ] Implementar reportes detallados `/reports/sales`, `/reports/cash`,
  `/reports/inventory` y `/reports/operations` en hitos futuros.
- [ ] Implementar exportaciones solo en un hito futuro con permisos y
  auditoria especifica.

## Hito 30.0: diagnostico de privacidad y datos personales

- [x] Crear `docs/PRIVACY_DATA_PROTECTION_MODEL.md` como inventario tecnico de
  datos personales, datos indirectos, secretos tecnicos y datos
  financieros/comerciales.
- [x] Mapear pantallas y endpoints que tratan datos personales.
- [x] Documentar riesgos de logs, metadata, custom fields, adjuntos, snapshots,
  exportaciones, permisos amplios, retencion, reportes e integraciones futuras.
- [x] Definir plan MVP 30.1 a 30.7 sin tocar Prisma, migraciones, permisos,
  backend funcional ni frontend funcional.
- [x] Marcar como `requiere validacion legal` las decisiones dependientes de
  interpretacion juridica.
- [x] Implementar catalogo de finalidades/base/origen por entidad y campo en
  `docs/PRIVACY_DATA_CATALOG.md`.
- [x] Documentar campos que deben quedar fuera de logs, reportes,
  exportaciones normales y metadata visible.
- [x] Agregar checklist para nuevas features que traten datos personales.
- [x] Implementar privacy settings por negocio.
- [x] Implementar backend base de solicitudes de derechos de titulares.
- [x] Implementar backend MVP de exportacion JSON de datos personales
  protegido por `ADMIN` y auditoria segura.
- [x] Implementar UI/flujo operativo de descarga con advertencias de
  validacion legal, sin mostrar el JSON completo ni guardarlo en cliente.
- [x] Implementar backend MVP de bloqueo operativo y anonimizacion MVP del
  registro maestro desde solicitudes de titulares, con auditoria segura y sin
  borrar historicos ni snapshots.
- [x] Ejecutar QA integral de privacidad con busquedas de fuga, suites
  obligatorias, API real, UI ADMIN/STAFF y responsive `390x760`.
- [ ] Migrar exportaciones al permiso fino futuro `exports.personal_data`
  cuando existan guards por accion.
- [ ] Implementar enforcement transversal/frontend para clientes bloqueados,
  politica de retencion y tratamiento legal de snapshots/documentos/adjuntos.

## Pendientes inmediatos antes de frontend

- Revisar si otros endpoints sensibles futuros requieren `ADMIN` u otros roles.
- Definir permisos y auditoria antes de implementar edicion de `BusinessSettings`.
- Definir si algunos campos personalizados por entidad requeriran permisos mas finos o tratamiento sensible por rubro.
- Reemplazar el rate limit en memoria por Redis u otro store compartido antes de una produccion multi-instancia.
- Reemplazar almacenamiento local de adjuntos por storage externo con backups, politicas de acceso y retencion antes de produccion.
- Decidir si el borrado fisico del MVP debe pasar a borrado logico.
- Decidir que errores se consideran de cliente y cuales deben generar evento `SYSTEM`.
- Definir si las fichas clinicas necesitan permisos mas finos que `ADMIN` para borrar y usuario autenticado para leer/escribir.
- Evitar registrar datos clinicos completos en logs o errores de futuras integraciones.

## Mapeo rapido a OWASP Top 10:2025

| Riesgo OWASP | Como aplica a VetLite |
| --- | --- |
| A01 Broken Access Control | Roles, permisos por ruta, acceso a fichas y datos de tutores. |
| A02 Security Misconfiguration | CORS, Swagger, variables de entorno, errores productivos. |
| A03 Software Supply Chain Failures | Dependencias npm, Docker images y lockfiles. |
| A04 Cryptographic Failures | Passwords, tokens, TLS y secretos. |
| A05 Injection | DTOs, Prisma, busquedas y cualquier SQL raw. |
| A06 Insecure Design | Falta de reglas de negocio y autorizacion desde el diseno. |
| A07 Authentication Failures | Login, sesiones, recuperacion de cuenta, rate limit e usuarios inactivos. |
| A08 Software or Data Integrity Failures | Migraciones, seeds, deploys y datos importados. |
| A09 Security Logging and Alerting Failures | Auditoria de cambios, errores y eventos sensibles. |
| A10 Mishandling of Exceptional Conditions | Manejo de errores, estados invalidos y fallos de integraciones. |

## Preguntas para completar despues

- [ ] El sistema sera usado por una sola veterinaria o varias?
- [ ] Que rol puede ver fichas clinicas?
- [ ] Que datos deben ocultarse en reportes o demos?
- [ ] Swagger estara disponible en produccion?
- [ ] Que proceso se seguira ante perdida de datos?

## Hito 19: documentos estructurados

- [x] Rechazar HTML y JavaScript arbitrario en plantillas.
- [x] Validar definiciones de plantilla mediante DTOs cerrados y allowlist de variables por tipo.
- [x] Rechazar variables desconocidas con `DOCUMENT_TEMPLATE_VARIABLE_NOT_ALLOWED`.
- [x] Exigir `ADMIN` para crear, editar, desactivar y configurar fondos de plantillas.
- [x] Exigir usuario autenticado para generar, listar y descargar documentos.
- [x] Exigir usuario autenticado para consultar metadata individual de documentos.
- [x] Resolver profesional desde el JWT y relaciones de negocio desde base de datos.
- [x] Validar que la ficha clinica opcional pertenezca a la mascota de la receta.
- [x] Guardar snapshot inmutable separado de auditoria.
- [x] Evitar medicamentos, indicaciones, observaciones y snapshot en `SystemEvent` y `ActivityLog`.
- [x] Validar fondos JPEG/PNG por firma, MIME y decodificacion completa.
- [x] Dibujar una superficie legible sobre el fondo.
- [x] Guardar PDF y fondo mediante `Attachment` sin bytes/base64 en tablas de negocio.
- [x] No exponer `storageKey` ni rutas internas.
- [x] Descargar PDFs generados de cotizaciones mediante el endpoint protegido
  reutilizable de documentos, sin exponer `storageKey`.
- [x] Bloquear administracion de adjuntos `DOCUMENT_TEMPLATE` y `DOCUMENT` desde rutas genericas.
- [x] No hacer fetch remoto de logo o fondo para evitar SSRF.
- [x] Mantener compatibilidad `PET/SUBJECT` en adjuntos de mascota para que la
  galeria LiteCore no oculte archivos legacy ni deje adjuntos huerfanos al
  borrar mascotas.
- [x] Mantener `PetResponse.primaryPhoto` leyendo `PET/SUBJECT` sin exponer
  `storageKey`.
- [x] Generar y listar recetas nuevas desde frontend con
  `SUBJECT/SUBJECT_RECORD`, manteniendo compatibilidad legacy
  `PET/CLINICAL_RECORD`.
- [x] Listar documentos por `SUBJECT` sin perder documentos historicos `PET` y
  sin reescribir snapshots.
- [x] Registrar actividad nueva de documentos con `SUBJECT` y
  `SUBJECT_RECORD` cuando el input es LiteCore.
- [ ] Definir retencion, firma electronica y almacenamiento externo antes de produccion.

## Hito 26.7: frontend MVP de ventas

- [x] Proteger `/sales` con `ProtectedRoute` y `ModuleRoute module="sales"`.
- [x] Mostrar anulacion de ventas confirmadas como accion reservada para
  `ADMIN`; `STAFF` queda bloqueado visualmente y el backend conserva el `403`
  como fuente de verdad.
- [x] No guardar ni solicitar datos de pago, tarjetas, caja, boletas, facturas,
  SII ni pasarelas.
- [x] No modificar stock desde frontend; confirmar/anular llama endpoints
  backend que crean `SALE_OUT`/`SALE_VOID`.
- [x] Mostrar que `DRAFT` y `PENDING` no descuentan ni reservan stock.
- [x] Mostrar mensaje claro para `STOCK_NOT_ENOUGH` sin exponer detalles
  tecnicos.
- [x] Mostrar snapshots necesarios de venta sin exponer `passwordHash`, JWT,
  `storageKey`, tokens ni metadata tecnica innecesaria.
- [x] Mantener motivos de cancelacion/anulacion acotados al detalle autorizado
  y no usarlos en auditoria frontend.

## Hito 26.9: frontend de pagos en ventas

- [x] Usar `paidCents`, `balanceCents`, `paymentCount` y
  `hasVoidedPayments` del backend como fuente visible de verdad.
- [x] Permitir registrar pagos solo cuando la venta visible esta `PENDING` o
  `CONFIRMED` y tiene saldo pendiente; el backend conserva la regla final.
- [x] Mostrar mensajes claros para `PAYMENT_OVERPAYMENT`,
  `PAYMENT_SALE_STATUS_NOT_ALLOWED`, `PAYMENT_CARD_DATA_FORBIDDEN` y `403`.
- [x] Advertir que `CARD` es registro interno y no procesa tarjetas.
- [x] Bloquear en frontend numeros largos con apariencia de tarjeta completa
  en referencia/notas de pagos `CARD`, sin reemplazar la validacion backend.
- [x] Mostrar referencias de pago acotadas y no exponer metadata tecnica,
  tokens, `passwordHash` ni `storageKey`.
- [x] Mantener anulacion de pagos como accion `ADMIN` con motivo obligatorio;
  `STAFF` no ve accion ejecutable y el backend conserva el `403`.
- [x] No registrar manualmente referencia/notas en ActivityLog desde frontend.
- [x] No modificar stock, caja diaria, documentos tributarios, SII ni estado de
  venta automaticamente al registrar pagos.

## Hito 26.12: frontend de caja diaria

- [x] Proteger `/cash-register` con `ProtectedRoute` y
  `ModuleRoute module="sales"`.
- [x] Mostrar acciones de apertura, cierre, movimientos y anulacion solo para
  `ADMIN`; `STAFF` queda en consulta y el backend conserva el `403`.
- [x] No exponer referencias completas de pago en el reporte de caja.
- [x] Acotar notas/motivos largos en tablas y reservar el detalle visible a
  textos breves.
- [x] No solicitar ni guardar datos de tarjeta, tokens, `passwordHash`,
  `storageKey` ni metadata tecnica.
- [x] Mantener mensajes claros para caja requerida, caja cerrada, doble
  apertura, nota obligatoria de diferencia y movimiento ya anulado.
- [x] No implementar pasarelas, SII, boletas, facturas, multi-caja ni rol
  `CASHIER`.

## Hito 26.13: QA global flujo comercial

- [x] Validar por API que cotizaciones con productos y PDFs no mueven stock ni
  exponen `storageKey`, snapshots completos, JWT o `passwordHash`.
- [x] Validar que ventas confirmadas mueven stock solo con `SALE_OUT`, ventas
  `PENDING` no reservan/descuentan y ventas desde atencion no duplican consumo
  ya registrado como `WORK_SESSION_USE`.
- [x] Validar que pagos requieren caja abierta, quedan asociados a
  `cashSessionId`, no modifican inventario y no aceptan datos completos de
  tarjeta.
- [x] Validar que caja cerrada bloquea movimientos nuevos y anulacion de pagos
  vinculados.
- [x] Validar permisos `ADMIN`/`STAFF` para caja, inventario y flujo
  comercial; `STAFF` puede leer superficies permitidas y queda bloqueado en
  mutaciones administrativas.
- [x] Revisar `ActivityLog` visible del flujo QA sin secretos, `storageKey`,
  referencias completas de pago ni contenido clinico sensible.
- [x] Validar frontend en desktop y `390x760` sin alertas, errores de consola
  ni overflow horizontal global en Dashboard, Productos, Cotizaciones, Ventas,
  Caja y Atenciones.
