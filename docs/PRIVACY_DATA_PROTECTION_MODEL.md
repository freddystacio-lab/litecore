# Privacy and Data Protection Model

## 1. Objetivo y alcance

Este documento deja el diagnostico tecnico de privacidad y datos personales para
LiteCore/VetLite. Es una guia de producto, arquitectura y QA para preparar el
sistema con privacidad desde el diseno, sin prometer cumplimiento legal
automatico.

Alcance del hito:

- inventariar datos personales y datos relacionados;
- clasificar entidades y campos implementados o preparados;
- detectar riesgos tecnicos actuales;
- proponer cambios MVP futuros pequenos;
- definir estrategias de minimizacion, auditoria, derechos de titulares,
  bloqueo, eliminacion logica, anonimizacion y retencion.

Fuera de alcance:

- asesoria legal definitiva;
- redaccion final de politica legal para un negocio real;
- cambios de Prisma, migraciones, backend, frontend, permisos o `.env`;
- integraciones externas reales.

Toda decision que dependa de interpretacion normativa queda marcada como
`requiere validacion legal`.

## 2. Referencias normativas y criterio tecnico

Fuentes institucionales revisadas:

- Biblioteca del Congreso Nacional, Ley 21.719:
  https://www.bcn.cl/leychile/navegar?idNorma=1209272
- Secretaria de Gobierno Digital, guia practica:
  https://wikiguias.digital.gob.cl/datos-personales/guia-practica-implementacion-nueva-ley-datos-personales

Puntos usados como referencia tecnica:

- La guia de Gobierno Digital indica que la Ley 21.719 fue publicada el
  2024-12-13 y que su entrada en vigencia general esta prevista para el
  2026-12-01.
- La ley incorpora derechos de acceso, rectificacion, supresion, oposicion,
  portabilidad y bloqueo.
- La ley explicita principios de finalidad, proporcionalidad, calidad,
  responsabilidad, seguridad, transparencia y confidencialidad.
- La ley indica que los datos personales se conservan solo por el tiempo
  necesario para cumplir sus fines, salvo excepciones o bases habilitantes.

Lectura tecnica para LiteCore:

- guardar solo lo necesario;
- explicar para que se guarda;
- proteger quien lo puede ver;
- registrar acciones relevantes sin copiar contenido sensible;
- permitir exportar, bloquear o anonimizar datos cuando corresponda;
- conservar integridad historica de ventas, pagos, caja, documentos y auditoria
  mediante bloqueo o anonimizacion controlada, no borrado fisico por defecto.

## 3. Clasificacion usada

| Nivel | Definicion operativa | Ejemplos LiteCore |
| --- | --- | --- |
| Dato personal directo | Identifica o contacta directamente a una persona natural. | Nombre, email, telefono, direccion de tutor o usuario. |
| Dato personal indirecto | Puede identificar a una persona al combinarse con relaciones del sistema. | Mascota vinculada a tutor, cita, atencion, venta asociada. |
| Dato operacional no personal | Describe operacion, catalogo o estado sin identificar por si mismo a una persona. | Servicio, producto generico, stock, estado de caja. |
| Dato sensible o potencialmente sensible | Puede revelar informacion privada, de salud, familiar, socioeconomica o contenido muy reservado. | Ficha clinica, adjuntos personales, notas libres, documentos, campos personalizados mal usados. |
| Secreto tecnico | Permite acceso, autenticacion o exposicion de infraestructura. | `passwordHash`, token plano, `jtiHash`, `tokenHash`, `storageKey`, `.env`. |
| Dato financiero/comercial | Refleja transacciones, pagos, saldos, caja o compras. | Venta, pago, caja, cotizacion, proveedor, monto, referencia. |

## 4. Inventario de datos personales

| Area | Entidades/modelos | Datos principales | Clasificacion | Observaciones |
| --- | --- | --- | --- | --- |
| Usuarios internos | `User` | `name`, `email`, `role`, `active`, `lastLoginAt` | Personal directo; seguridad operacional | `passwordHash` es secreto tecnico y no se expone en respuestas publicas. |
| Recuperacion y sesiones | `PasswordResetToken`, `AuthRevokedToken` | `tokenHash`, `jtiHash`, expiracion, usuario | Secreto tecnico | Guardar hashes evita token plano, pero requiere retencion corta y limpieza futura. |
| Clientes/tutores | `Tutor` / alias `Customer` | nombre, telefono, email, direccion, notas | Personal directo; potencialmente sensible en notas | Email unico opcional; direccion y notas deben minimizarse. |
| Sujetos/mascotas | `Pet` / alias `Subject` | nombre, especie, raza, sexo, fecha nacimiento, peso, notas, tutor | Personal indirecto; potencialmente sensible por vinculacion | No identifica solo por si mismo, pero si al unirse con tutor/atenciones. |
| Agenda | `Appointment` / alias `Booking` | fecha, hora, motivo, estado, mascota, servicio, creador | Personal indirecto; potencialmente sensible en motivo | Motivos libres pueden contener datos privados. |
| Atenciones | `WorkSession`, `WorkSessionService`, `WorkSessionProduct` | profesional, mascota, tutor, snapshots, servicios, productos, cancelacion | Personal indirecto; financiero/comercial; potencialmente sensible | Snapshots preservan historia; no deben copiar notas clinicas a eventos. |
| Fichas | `ClinicalRecord` / alias `SubjectRecord` | titulo, notas, diagnostico, tratamiento, mascota, autor | Sensible o potencialmente sensible | En VetLite debe tratarse como contenido altamente privado aunque el sujeto sea mascota, porque se vincula con personas. |
| Recordatorios | `Reminder` | titulo, notas, fecha, estado, mascota, cita, atencion | Personal indirecto; potencialmente sensible en notas | Reglas automaticas ya deben evitar copiar notas completas. |
| Cotizaciones | `Quote`, `QuoteItem` | cliente/sujeto opcional, snapshots, items, notas, terminos, totales | Personal directo/indirecto; financiero/comercial | PDFs guardan snapshot comercial; auditoria no debe copiar items completos. |
| Ventas | `Sale`, `SaleItem` | cliente/sujeto opcional, snapshots, items, estado, montos, motivos | Personal directo/indirecto; financiero/comercial | No borrar fisicamente por defecto; usar anulacion y futura anonimizacion. |
| Pagos | `Payment` | metodo, monto, referencia, notas, receptor, anulacion | Financiero/comercial; potencialmente personal | No guardar PAN/CVV/tokens de tarjeta; referencias y notas deben acotarse. |
| Caja | `CashSession`, `CashMovement` | apertura/cierre, usuarios, montos, notas/motivos | Financiero/comercial; personal indirecto por actor | Caja cerrada debe ser terminal; retencion requiere validacion contable/legal. |
| Productos/proveedores | `Product`, `ProductCategory`, `Supplier`, `InventoryMovement` | proveedor, contacto, telefono/email, notas, usuario creador | Operacional; proveedor puede ser personal directo; financiero/comercial | Contacto de proveedor puede ser persona natural. |
| Adjuntos | `Attachment` | nombre archivo, MIME, tamano, `storageKey`, entidad, bytes en storage local | Potencialmente sensible; `storageKey` secreto tecnico | Puede contener documentos personales, examenes, consentimientos o imagenes. |
| Documentos generados | `GeneratedDocument`, `DocumentTemplate` | snapshot, PDF adjunto, creador, entidad, plantilla | Potencialmente sensible; snapshot puede contener personales | Snapshot es necesario para reproducir documento, pero no debe entrar a logs/eventos. |
| Campos personalizados | `CustomFieldDefinition`, `CustomFieldValue` | definicion, tipo, valor JSON | Riesgo alto: puede ser personal directo o sensible | Sin clasificacion por campo aun; requiere catalogo tecnico y advertencias. |
| Auditoria tecnica | `SystemEvent` | categoria, severidad, accion, requestId, IP, user agent, metadata | Auditoria; personal indirecto; metadata riesgosa | Debe mantener metadata minima sin payloads sensibles. |
| Historial visible | `ActivityLog` | entidad, actor, accion, titulo, descripcion, metadata | Auditoria visible; personal indirecto | Debe ser seguro para UI y no incluir contenido completo. |
| Notificaciones | `Notification` | destinatario, rol, titulo, resumen, categoria, metadata, entidad | Personal indirecto; potencialmente sensible | Ya esta disenada con metadata acotada y sin canales externos. |
| Reportes/dashboard | `ReportsModule`, `DashboardPage` | agregados de caja, ventas, pagos, agenda, atenciones, inventario | Agregado operacional; riesgo de reidentificacion por filtros | Exportaciones futuras son el mayor riesgo. |
| Configuracion negocio | `BusinessSettings` | nombre, contacto, direccion, labels, flags | Personal directo si contacto es persona natural | No debe guardar secretos tecnicos ni politica legal como texto no versionado sin revision. |

## 5. Clasificacion por entidad/modelo

| Modelo | Campos/relaciones clave | Nivel principal | Recomendacion MVP |
| --- | --- | --- | --- |
| `User` | `name`, `email`, `role`, `active`, `lastLoginAt` | Personal directo | Mantener respuesta sin `passwordHash`; auditar cambios de rol/estado. |
| `PasswordResetToken` | `tokenHash`, `expiresAt`, `usedAt` | Secreto tecnico | Limpieza por expiracion en hito futuro; nunca exportar a titular. |
| `AuthRevokedToken` | `jtiHash`, `expiresAt` | Secreto tecnico | Retener solo hasta expiracion operativa del JWT. |
| `Tutor` / `Customer` | `firstName`, `lastName`, `phone`, `email`, `address`, `notes` | Personal directo | Direccion/notas opcionales; futura marca de bloqueo/anonimizacion. |
| `Pet` / `Subject` | datos del sujeto + `tutorId` | Personal indirecto | Considerarlo parte del paquete de datos del tutor. |
| `Appointment` / `Booking` | horarios, motivo, estado, `petId` | Personal indirecto | Motivo libre acotado y no copiado en logs. |
| `WorkSession` | snapshots de tutor/mascota/profesional, estado, motivo cancelacion | Personal indirecto; sensible potencial | Mantener snapshots por historia, pero preparar bloqueo/anonimizacion. |
| `ClinicalRecord` / `SubjectRecord` | `notes`, `diagnosis`, `treatment` | Sensible o potencialmente sensible | Requiere permisos finos futuros y exclusion estricta de logs/reportes. |
| `Reminder` | `title`, `notes`, `dueAt` | Personal indirecto | No usar notas completas en notificaciones. |
| `Quote` / `QuoteItem` | snapshots, items, notas, terminos, montos | Personal/comercial | Exportar solo con permiso; snapshot no va a auditoria. |
| `Sale` / `SaleItem` | snapshots, items, motivos, montos | Personal/comercial | No borrar; anular y anonimizar identidad cuando aplique. |
| `Payment` | metodo, referencia, notas, monto | Financiero/comercial | Mantener prohibicion de datos de tarjeta y acotar referencias. |
| `CashSession` / `CashMovement` | actores, montos, diferencias, notas | Financiero/comercial | Mantener cierre terminal y preparar retencion contable configurable. |
| `Product` | nombre, codigo, precio, costo, proveedor | Operacional/comercial | Costos no visibles a roles no autorizados. |
| `Supplier` | contacto, telefono, email, notas | Personal directo si persona natural | Tratar como dato de contacto comercial. |
| `InventoryMovement` | usuario, producto, delta, notas, proveedor | Operacional/comercial | No incluir notas extensas en auditoria visible. |
| `CustomFieldValue` | `value` JSON | Variable; alto riesgo | Agregar clasificacion de campo antes de exportaciones o reportes. |
| `Attachment` | metadata, `storageKey`, bytes externos | Potencialmente sensible; secreto tecnico | No exponer `storageKey`; validar retencion y borrado de bytes. |
| `GeneratedDocument` | `snapshot`, PDF | Potencialmente sensible | Retener por tipo; evitar busquedas/reportes sobre snapshot completo. |
| `SystemEvent` | IP, user agent, requestId, metadata | Auditoria; personal indirecto | Politica de minimizacion y retencion especifica. |
| `ActivityLog` | actor, entidad, titulo, metadata | Auditoria visible | Allowlist estricta de metadata visible. |
| `Notification` | titulo, resumen, destinatario, metadata | Personal indirecto | Canales externos solo con configuracion, finalidad y consentimiento/proposito. |
| `BusinessSettings` | contacto negocio, direccion, flags | Personal directo posible | Separar politica publica configurable de secretos y `.env`. |

## 6. Mapa de pantallas y endpoints

| Superficie | Endpoints o paginas | Datos tratados | Riesgo |
| --- | --- | --- | --- |
| Login/logout/reset | `POST /auth/login`, `/auth/logout`, `/auth/password-reset/*`, `/login` | email, password en transito, tokens | Alto por credenciales; ya usa hash y eventos seguros. |
| Equipo | `GET/POST/PATCH /users`, `GET /users/role-permissions`, `/users` | usuarios internos, roles, estado, ultimo login | Alto por administracion y accesos. |
| Tutores/Clientes | `/customers`, `/tutors`, `/tutors` UI | datos personales directos | Alto. |
| Mascotas/Sujetos | `/subjects`, `/pets`, `/pets` UI | datos indirectos, adjuntos, custom fields | Medio/alto. |
| Agenda/Citas | `/bookings`, `/appointments`, `/appointments` UI | horarios, motivos, sujeto, tutor indirecto | Medio/alto. |
| Atenciones | `/work-sessions`, `/work-sessions` UI | snapshots, profesional, productos, ficha asociada | Alto. |
| Fichas | `/subject-records`, `/clinical-records`, `/clinical-records` UI | notas, diagnostico, tratamiento | Muy alto. |
| Recordatorios | `/reminders`, `/reminders` UI | notas, fechas, sujeto | Medio/alto. |
| Servicios | `/services`, `/services` UI | catalogo operacional | Bajo, salvo campos personalizados. |
| Productos e inventario | `/products`, `/inventory`, `/products` UI | catalogo, proveedores, costos, movimientos | Medio; proveedor/contacto puede ser personal. |
| Cotizaciones | `/quotes`, `/quotes` UI | cliente/sujeto, items, notas, PDF | Alto comercial y personal. |
| Ventas/pagos | `/sales`, `/payments`, `/sales` UI | cliente/sujeto, saldos, pagos, motivos | Alto financiero/personal. |
| Caja | `/cash-sessions`, `/cash-register` UI | pagos agrupados, diferencias, actores | Alto financiero. |
| Adjuntos | `/attachments`, `/attachments/:id/file` | archivos y metadata | Muy alto por contenido no estructurado. |
| Documentos | `/documents/*`, `/documents` UI | snapshots, PDFs, recetas/cotizaciones | Muy alto. |
| Campos personalizados | `/custom-fields/*`, UI generica | valores libres tipados | Muy alto si se usan para sensibles. |
| Actividad visible | `/activity/:entityType/:entityId` | historial visible, actor, metadata | Medio/alto. |
| Notificaciones | `/notifications`, campana UI | resumen, entidad relacionada, destinatario | Medio/alto. |
| Dashboard/reportes | `/reports/dashboard`, `/` | agregados y datos enmascarados por rol | Medio; exportaciones futuras alto. |
| Configuracion | `/business-settings`, `/settings` | datos de negocio, contacto, flags | Medio. |

## 7. Riesgos actuales

| Riesgo | Estado observado | Impacto | Mitigacion propuesta |
| --- | --- | --- | --- |
| Logs con datos personales de mas | El diseno existente ya evita muchos payloads completos, pero no hay politica central de clasificacion por campo. | Alto | Crear catalogo de finalidades y campos con regla "no loggear valor completo". |
| Metadata excesiva en auditoria | `SystemEvent.metadata` es flexible y depende de cada servicio. | Alto | Definir allowlist por accion y pruebas que busquen nombres de campos sensibles. |
| Campos personalizados sensibles | `CustomFieldValue.value` puede guardar cualquier valor compatible con tipo. | Alto | Agregar clasificacion de campo, advertencias y bloqueo futuro de tipos sensibles sin permiso. |
| Adjuntos no estructurados | PDFs/imagenes pueden contener documentos personales o sensibles. | Muy alto | Reglas por categoria, retencion, antivirus/firma futura, storage externo con politicas. |
| Snapshots de documentos | `GeneratedDocument.snapshot` puede contener datos personales y comerciales completos. | Alto | Mantener inmutable pero excluir de logs/reportes; retencion por tipo. |
| Exportaciones de datos personales | Hitos 30.4A y 30.4B agregan backend y UI ADMIN para descargar JSON por solicitud con `customerId`, con auditoria, minimizacion y advertencia de validacion legal. Aun falta permiso fino por accion. | Alto | Mantener auditoria segura, revisar alcance legal, clasificar campos personalizados y migrar a `exports.personal_data` cuando existan guards por permiso. |
| `STAFF` demasiado amplio | `STAFF` puede operar muchas superficies; dashboard ya enmascara algunas. | Alto | Migrar gradualmente a permisos finos y roles base por accion. |
| Falta de retencion/anonimizacion | No hay modelo de retencion ni bloqueo por titular. | Alto | Hitos 30.2 y 30.5 para settings y anonimizacion controlada. |
| Borrado fisico rompe historia | Varias entidades usan relaciones y snapshots historicos. | Alto | No borrar ventas/pagos/caja/documentos/auditoria; bloquear o anonimizar identidad. |
| Reportes agregan datos sensibles | Dashboard actual es agregado, pero reportes detallados futuros pueden exponer. | Medio/alto | Disenar reportes con columnas permitidas por rol y sin contenido clinico. |
| Integraciones futuras | Email, WhatsApp, pagos, IA, analytics y storage externo pueden transferir datos. | Alto | Registro de proveedores por negocio, finalidad, payload minimo y auditoria. |
| IP/user agent en auditoria | `SystemEvent` guarda IP y user agent. | Medio | Retencion limitada y documentada; acceso solo administrativo. |
| Notas libres | Motivos, notas, terminos, observaciones pueden incluir datos personales no previstos. | Alto | Longitud, ayuda en UI y clasificacion; nunca copiar a eventos completos. |
| Proveedor como persona natural | `Supplier` puede contener telefono/email personales. | Medio | Tratar proveedor/contacto como dato personal cuando aplique. |

## 8. Cambios recomendados MVP

### Hito 30.1 - Catalogo tecnico de finalidades

Completado en `docs/PRIVACY_DATA_CATALOG.md`.

El catalogo declara por entidad/campo:

- finalidad;
- origen del dato;
- si es obligatorio u opcional;
- responsable de captura;
- roles que lo consultan;
- retencion recomendada;
- exportacion futura;
- bloqueo/anonimizacion futura;
- riesgos;
- si requiere validacion legal.

La decision de cierre es no implementar automatizacion, exportaciones,
privacy settings ni solicitudes de titulares antes de usar este catalogo como
fuente de diseno.

### Hito 30.2 - Privacy settings por negocio

Completado. `BusinessSettings` se extendio con `privacySettings` como JSON
estructurado no secreto:

- responsable/contacto de privacidad del negocio;
- email de contacto de privacidad;
- version y fecha de ultima actualizacion de politica;
- finalidades declaradas activas;
- proveedores/integraciones declaradas;
- canales de comunicacion declarados;
- descripcion general de conservacion/retencion;
- instrucciones generales para solicitudes.

Decisiones implementadas:

- `GET /business-settings` devuelve defaults estructurados a usuarios
  autenticados.
- `PATCH /business-settings` conserva permiso `ADMIN`.
- El frontend `/settings` agrega seccion Privacidad con aviso
  `Texto sujeto a validacion legal`.
- La auditoria usa `business_settings.privacy_updated` con campos cambiados,
  flag de email y conteos de finalidades/proveedores/canales.
- No se guardan secretos, payload completo, emails completos ni textos largos
  en `SystemEvent.metadata`.

Fuera de alcance respetado: solicitudes de titulares, exportacion,
bloqueo/anonimizacion, redaccion legal definitiva, canales externos reales y
promesas de cumplimiento automatico.

`requiere validacion legal`: texto final de politica, bases de tratamiento,
plazos y responsable formal.

### Hito 30.3 - Solicitudes de derechos de titulares

Hito 30.3A implementa la base backend `PrivacyRequest` para:

- acceso;
- rectificacion;
- supresion;
- oposicion;
- portabilidad;
- bloqueo;
- otros casos administrativos acotados.

Registra solicitante, titular, tipo, estado, vencimiento operativo opcional,
relacion opcional con `Tutor/Customer`, descripcion acotada, notas internas,
resumen de resolucion y actores internos. `ADMIN` puede crear/listar/ver/editar
en `/privacy-requests`; `STAFF` no administra solicitudes en el MVP. Las
acciones se auditan con `privacy_request.created`,
`privacy_request.updated` y `privacy_request.status_changed` usando solo
metadata minima (`type`, `status`, estados previo/siguiente, `hasCustomer` y
`changedFields`).

Fuera de alcance respetado: exportacion real, bloqueo real, supresion,
anonimizacion, portal publico, adjuntos/documentos de identidad, emails y
resolucion legal automatica.

`requiere validacion legal`: plazos, causales de rechazo, identidad del
solicitante y comunicaciones formales.

Hito 30.3B completa la UI operativa en `/privacy-requests`:

- entrada de navegacion `Privacidad` visible solo para `ADMIN`;
- bloqueo frontend claro para `STAFF` por URL directa, manteniendo `403`
  backend como autoridad;
- listado con filtros por estado, tipo, busqueda y cliente vinculado;
- creacion de solicitudes sin adjuntos ni documentos de identidad;
- detalle con datos acotados de solicitante/titular, notas internas y resumen
  de resolucion;
- actualizacion de estado, notas internas, vencimiento operativo y resumen;
- exigencia visual de `resolutionSummary` al completar o rechazar;
- bloqueo visual de cambios de estado cuando la solicitud esta terminal;
- aviso visible `Gestion operativa. Plazos y resoluciones requieren validacion
  legal.`.

La UI mantiene fuera de alcance exportacion real, bloqueo real, supresion,
anonimizacion, portal publico, emails y cualquier promesa de cumplimiento legal
automatico.

### Hito 30.4A - Backend de exportacion JSON por persona

Completado como backend MVP en `GET /privacy-requests/:id/export`.

Decision implementada:

- endpoint protegido con JWT y rol `ADMIN`;
- exige solicitud existente y `customerId`;
- devuelve JSON versionado `1.0` con contexto de generacion, solicitud,
  titular y secciones por `customer`, `subjects`, `bookings`,
  `subjectRecords`, `reminders`, `workSessions`, `quotes`, `sales`,
  `payments`, `documents`, `attachments` y solicitudes previas del mismo
  cliente;
- documentos y adjuntos se incluyen solo como metadata, sin archivos binarios,
  rutas internas ni localizadores de almacenamiento;
- pagos omiten referencias/notas/motivos libres por riesgo de datos bancarios
  o de tarjeta;
- valores personalizados quedan excluidos hasta contar con clasificacion de
  sensibilidad por campo;
- `SystemEvent` registra `privacy_request.export_generated` con
  `privacyRequestId`, `customerId`, `requestId`, actor y conteos por seccion,
  sin copiar datos personales completos.

Fuera de alcance respetado: frontend, CSV, Excel, PDF, archivo persistente,
email, endpoint publico, portal de titulares, bloqueo, supresion,
anonimizacion y promesa de cumplimiento legal automatico.

`requiere validacion legal`: entrega formal al titular, alcance definitivo de
portabilidad/acceso, excepciones por rubro y revision de documentos/adjuntos.

Permiso fino futuro: migrar desde `ADMIN` hacia `exports.personal_data` cuando
los guards por accion reemplacen gradualmente el contrato MVP `ADMIN/STAFF`.

### Hito 30.4B - UI y flujo operativo de exportacion

Completado en frontend para `/privacy-requests`.

Decision implementada:

- boton `Descargar exportacion JSON` en el detalle de la solicitud;
- descarga ADMIN usando el JWT vigente contra
  `GET /privacy-requests/:id/export`;
- archivo generado en navegador con nombre
  `privacy-request-<id>-export.json`;
- la UI exige solicitud con `customerId`; si no existe, muestra
  `La solicitud necesita un cliente vinculado para exportar datos.`;
- se mantiene el aviso operativo de validacion legal y se agrega la nota
  `Revisa el contenido antes de entregarlo formalmente. Puede requerir
  validacion legal.`;
- errores `400`, `401`, `403` y `404` se muestran con mensajes simples;
- el JSON exportado no se guarda en `localStorage`, no se imprime completo en
  consola y no se renderiza en pantalla.

Fuera de alcance respetado: Excel, PDF, envio por email, portal publico,
bloqueo, supresion, anonimizacion y promesas de cumplimiento legal
automatico.

`requiere validacion legal`: revision del contenido descargado antes de
entrega formal, excepciones aplicables y alcance de acceso/portabilidad.

### Hito 30.5 - Bloqueo y anonimizacion controlada

Hito 30.5A implementa backend MVP para bloqueo operativo y anonimizacion MVP
del registro maestro actual de cliente (`Tutor` / alias `Customer`). Hito
30.5B completa el MVP frontend ADMIN en `/privacy-requests`.

Decision implementada:

- enum Prisma `TutorPrivacyStatus` con `ACTIVE`, `BLOCKED` y `ANONYMIZED`;
- campos de trazabilidad en `Tutor`: `privacyStatus`, fechas de bloqueo/
  anonimizacion, actor interno y solicitud fuente;
- endpoints ADMIN-only `POST /privacy-requests/:id/block-customer` y
  `POST /privacy-requests/:id/anonymize-customer`;
- ambas acciones exigen solicitud existente con `customerId`, actuan en
  transaccion y derivan actor desde JWT;
- bloqueo operativo marca el cliente como `BLOCKED` sin modificar nombre,
  email, telefono, direccion ni notas;
- anonimizacion MVP del registro maestro cambia nombre visible a `Cliente
  Anonimizado`, limpia email, direccion y notas, y deja telefono obligatorio
  como valor neutro `Anonimizado`;
- la respuesta de `tutors/customers` expone `privacyStatus` y fechas/actores de
  accion de forma controlada;
- auditoria `privacy_request.customer_blocked` y
  `privacy_request.customer_anonymized` guarda IDs, actor, estados previo/
  nuevo y `requestId`, sin nombre completo, email, telefono, direccion, notas,
  contenido clinico, snapshots, hashes, tokens ni `storageKey`.
- la UI muestra `Acciones de datos` en solicitudes con o sin `customerId`,
  expone el estado de privacidad del cliente si esta disponible, exige
  confirmacion explicita, muestra carga/exito/error e invalida caches de
  solicitudes y clientes al terminar;
- las acciones quedan bloqueadas visualmente si no hay cliente vinculado y la
  anonimizacion fuerza refresco de datos para no seguir mostrando
  nombre/contacto maestro antiguo.

Fuera de alcance respetado: portal publico, emails, borrado fisico,
anonimizacion de mascotas/sujetos, snapshots historicos, ventas, pagos, caja,
cotizaciones, atenciones, documentos, adjuntos, auditoria y enforcement
transversal de clientes bloqueados. Historicos y
snapshots pueden conservarse por trazabilidad operacional, contable o legal.

`requiere validacion legal`: cuando procede supresion versus bloqueo,
conservacion contable, tratamiento de snapshots/documentos/adjuntos y
excepciones por rubro.

### Hito 30.6 - QA integral de privacidad

Completado como cierre tecnico del bloque MVP de privacidad.

Validaciones ejecutadas:

- `npx.cmd prisma validate` y `npx.cmd prisma migrate status`;
- backend `lint`, `build`, `db:check`, `test:regression` y `test:qa`;
- frontend `lint` y `build`;
- busquedas de `passwordHash`, `tokenHash`, `jtiHash`, `storageKey`, `JWT`,
  `base64` y frases de cumplimiento automatico;
- QA API real con Auth activa para settings, solicitudes, exportacion,
  permisos `STAFF`, bloqueo y anonimizacion;
- QA UI en `/privacy-requests` para ADMIN, creacion de solicitud, bloqueo
  STAFF, responsive `390x760` y consola sin errores.

Resultado: el sistema queda preparado tecnicamente para catalogar finalidades,
configurar privacidad por negocio, registrar solicitudes, exportar JSON,
bloquear operativamente y anonimizar el registro maestro actual del cliente
sin borrar historicos. La entrega formal al titular, plazos, causales,
retencion y tratamiento de snapshots/documentos/adjuntos siguen como
`requiere validacion legal`.

Backlog no bloqueante:

- enforcement transversal de clientes bloqueados;
- revision legal formal;
- exportaciones Excel/PDF;
- portal publico de solicitudes;
- notificaciones/email;
- clasificacion de campos personalizados por sensibilidad;
- anonimizacion mas profunda por preset/rubro.

### Hito 30.7 - Registro de incidentes de seguridad

Crear modelo/documento para incidentes:

- fecha/hora;
- tipo;
- sistemas afectados;
- categorias de datos;
- cantidad estimada de titulares;
- acciones de contencion;
- estado;
- responsable interno;
- evidencia tecnica acotada.

No guardar datos personales expuestos dentro del incidente; guardar referencias.

`requiere validacion legal`: criterios de notificacion, plazos y autoridad.

### QA privacidad y seguridad continua

Agregar matriz de pruebas para:

- no exposicion de `passwordHash`, tokens, `storageKey`;
- metadata segura en `SystemEvent` y `ActivityLog`;
- permisos `ADMIN/STAFF` y futuros permisos finos;
- exportacion por titular;
- bloqueo/anonimizacion;
- retencion y limpieza;
- reportes sin contenido sensible;
- integraciones externas con payload minimo.

## 9. Mejoras futuras

- Clasificacion de `CustomFieldDefinition` por sensibilidad y finalidad.
- Permisos finos reales para fichas, exportaciones, reportes y documentos.
- Retencion configurable por tipo de documento, adjunto, auditoria y token.
- Limpieza automatica de `PasswordResetToken` y `AuthRevokedToken` expirados.
- Storage externo con cifrado, backups, control de acceso y politicas de
  borrado.
- Registro de proveedores y contratos/encargados por negocio.
- Consentimientos o registros de autorizacion cuando el rubro lo requiera.
- Data discovery: reporte interno de columnas/campos con datos personales.
- Pseudonimizacion para reportes historicos.
- Portal o flujo seguro para solicitudes de titulares.
- Doble factor para administradores.
- Revision periodica de `npm audit`, dependencias y configuracion productiva.

## 10. Estrategia de minimizacion

Reglas para nuevas features:

- Todo campo nuevo debe declarar si trata datos personales.
- No pedir RUT/documento, direccion, fecha de nacimiento del tutor ni datos
  similares si el flujo no los necesita.
- Mantener direccion, telefono secundario, notas y campos libres como
  opcionales.
- Usar snapshots solo cuando preserven historia operacional o comercial.
- No copiar contenido clinico, notas, documentos, snapshots ni valores
  personalizados completos a `SystemEvent`, `ActivityLog`, `Notification` ni
  reportes.
- Reportes deben preferir agregados.
- Exportaciones deben ser accion explicita, permissionada y auditada.
- Canales externos deben enviar payload minimo.

Reglas por datos libres:

- `notes`, `reason`, `terms`, `reference`, `voidReason`, `closingNote` y campos
  personalizados se consideran de riesgo elevado.
- La UI debe advertir en hitos futuros que no se ingresen secretos, datos de
  tarjeta ni informacion no necesaria.
- Backend debe mantener limites de longitud y validaciones especificas por
  metodo, como ya ocurre para pagos con tarjeta.

## 11. Estrategia de auditoria

Mantener separadas tres capas:

- `SystemEvent`: auditoria tecnica, seguridad y trazabilidad interna.
- `ActivityLog`: historial visible por entidad.
- `Notification`: bandeja accionable, no historial ni auditoria.

Reglas:

- registrar actor, accion, entidad, estado, timestamp, requestId y flags;
- registrar conteos, IDs y cambios de estado;
- no registrar valores completos de campos personales/sensibles;
- no registrar documentos, bytes, snapshots, JWT, password, hashes ni
  `storageKey`;
- auditar exportaciones futuras con motivo, alcance, formato y actor, sin filas
  exportadas;
- auditar bloqueo/anonimizacion con metadata minima;
- mantener `auth.role_denied`, login fallido y rate limit sin secretos.

Acciones futuras sensibles:

- `privacy_request.created`;
- `privacy_request.resolved`;
- `personal_data.exported`;
- `personal_data.blocked`;
- `personal_data.anonymized`;
- `privacy_settings.updated`;
- `security_incident.created`;
- `external_integration.enabled`;
- `external_delivery.sent`.

## 12. Estrategia de derechos de titulares

Modelo operativo recomendado:

1. Identificar titular o representante.
2. Localizar datos por `Tutor/Customer.email`, telefono, nombre y relaciones.
3. Revisar si existen datos en sujetos/mascotas, citas, atenciones, fichas,
   documentos, cotizaciones, ventas, pagos, caja y adjuntos.
4. Preparar respuesta o accion segun tipo de solicitud.
5. Registrar resolucion y auditoria minima.
6. Ejecutar exportacion, rectificacion, bloqueo o anonimizacion cuando
   corresponda.

Tipos:

- Acceso: entregar datos tratados, origen tecnico, finalidades y categorias.
- Rectificacion: actualizar datos directos, manteniendo historia cuando sea
  necesario.
- Supresion: no hacer borrado fisico automatico; evaluar bloqueo o
  anonimizacion. `requiere validacion legal`.
- Oposicion: suspender usos especificos como marketing o canales externos.
  `requiere validacion legal`.
- Portabilidad: exportar en formato estructurado comun cuando aplique.
  `requiere validacion legal`.
- Bloqueo: marcar datos para impedir ciertos tratamientos mientras se resuelve
  una solicitud o por causa definida. `requiere validacion legal`.

## 13. Estrategia de bloqueo, eliminacion logica, anonimizacion y retencion

Principio base:

- entidades historicas comerciales, financieras, documentos y auditoria no se
  borran fisicamente por defecto;
- se bloquean usos no necesarios y se reduce identificabilidad;
- entidades maestras pueden desactivarse o anonimizarse segun impacto.

| Area | Estrategia MVP recomendada | Motivo |
| --- | --- | --- |
| `User` | Desactivar, no borrar; anonimizar email/nombre solo si procede y no rompe auditoria. | Mantiene trazabilidad de acciones internas. |
| `Tutor/Customer` | Bloquear contacto y anonimizar datos directos; conservar ID. | Protege historia de ventas/atenciones. |
| `Pet/Subject` | Mantener o anonimizar nombre/notas si queda vinculado a titular anonimizado. | Dato indirecto por relacion. |
| `Appointment/Booking` | Conservar fechas/estado; anonimizar motivo si contiene datos personales. | Historico operacional. |
| `WorkSession` | Conservar estado/fechas/snapshots minimos; anonimizar snapshots de tutor cuando proceda. | Integridad operacional. |
| `ClinicalRecord` | Bloquear acceso y evaluar anonimizacion/supresion caso a caso. | Alto riesgo; requiere validacion legal. |
| `Quote/Sale/Payment/Cash` | No borrar; conservar montos, fechas y estados; anonimizar identidad visible cuando corresponda. | Historia comercial/contable. |
| `Attachment` | Borrado o bloqueo por categoria; revisar si el archivo es evidencia historica. | Puede contener datos sensibles. |
| `GeneratedDocument` | Retencion por tipo; bloquear descarga o anonimizar snapshot futuro si procede. | Snapshot inmutable tiene datos. |
| `SystemEvent/ActivityLog` | Retencion limitada; no reescribir salvo politica aprobada. | Auditoria e integridad. |
| Tokens | Eliminar expirados periodicamente. | No tienen valor historico largo. |

`requiere validacion legal`: plazos concretos de retencion por rubro, contables,
tributarios, salud, consumidores y prescripcion.

## 14. Proveedores externos e integraciones

Estado actual:

- Base local PostgreSQL via Docker para desarrollo.
- Almacenamiento local de adjuntos en `backend/uploads/`.
- PDF generado server-side con PDFKit.
- Sin email/WhatsApp/SMS/webhooks reales.
- Sin pasarelas de pago.
- Sin SII/facturacion tributaria.
- Sin analytics externo ni IA integrada.

Riesgo futuro por proveedor:

| Proveedor/integracion | Datos posibles | Reglas antes de activar |
| --- | --- | --- |
| Hosting/DB administrada | Toda la base, logs, backups | Cifrado, backups, region, contratos, accesos, retencion. |
| Storage externo | Adjuntos, PDFs, imagenes | URLs firmadas, control de acceso, borrado, versionado, backups. |
| Email | nombres, emails, contenido de notificacion/documento | Finalidad, plantilla minima, unsubscribe si marketing, auditoria. |
| WhatsApp/SMS | telefono, mensajes, estado entrega | Consentimiento/proposito, payload minimo, proveedor documentado. |
| Pagos/pasarela | monto, venta, identificadores, posible titular | No guardar PAN/CVV; tokens solo si proveedor lo exige y esta disenado. |
| Analytics | eventos de uso, usuario, ruta | Seudonimizar y evitar datos de negocio/personales. |
| IA | texto libre, documentos, fichas | No enviar contenido sensible sin flujo, base, consentimiento/proposito y controles. |
| SII/documentos tributarios | datos fiscales/comerciales | Diseno separado y validacion legal/tributaria. |

## 15. Politica de privacidad configurable por negocio

LiteCore debe permitir que cada negocio configure informacion visible de
privacidad sin tocar `.env`:

- nombre del responsable/negocio;
- contacto de privacidad;
- finalidades activas;
- categorias de datos tratadas;
- proveedores externos usados;
- canales de comunicacion;
- plazo o politica de retencion por categoria;
- mecanismo de solicitud de derechos;
- fecha de ultima actualizacion;
- version de politica.

No conviene guardar solo texto libre. Recomendacion:

- campos estructurados para finalidades/proveedores/canales;
- texto publico opcional generado desde esos campos;
- historial de versiones;
- auditoria de cambios.

`requiere validacion legal`: texto final publicado, bases de licitud, clausulas
contractuales, autorizaciones y avisos por rubro.

## 16. Criterios de QA y seguridad

Checks minimos para hitos 30.x:

- `passwordHash`, `tokenHash`, `jtiHash`, JWT, `.env` y `storageKey` no aparecen
  en respuestas publicas, frontend ni exportaciones.
- `SystemEvent` y `ActivityLog` no contienen notas clinicas, diagnostico,
  tratamiento, documentos, snapshots completos, valores personalizados completos
  ni referencias de pago completas.
- `STAFF` no puede administrar usuarios, permisos, caja, exportaciones ni
  reportes sensibles.
- Dashboard y reportes detallados respetan enmascaramiento por rol.
- Exportaciones de datos personales requieren permiso futuro
  `exports.personal_data`.
- Toda exportacion queda auditada sin copiar el archivo exportado en metadata.
- Solicitudes de titulares tienen estados y no se resuelven por borrado fisico
  automatico.
- Bloqueo/anonimizacion preserva integridad de ventas, pagos, caja,
  documentos y auditoria.
- Adjuntos y documentos se descargan por endpoint protegido y no exponen rutas
  internas.
- Integraciones externas estan apagadas por defecto y documentan proveedor,
  finalidad y payload.
- Retencion de tokens expirados y logs tecnicos tiene job o procedimiento.

Comandos de revision documental usados en este hito:

```powershell
rg --files docs
rg -n "personal|privacidad|privacy|datos personales|passwordHash|metadata|storageKey|snapshot|SystemEvent|ActivityLog|Attachment|CustomField" README.md docs backend/prisma backend/src frontend/src
git diff --check
git status --short
```

## 17. Decision de cierre del diagnostico

LiteCore/VetLite ya tiene buenas bases de privacidad tecnica: Auth con hashes,
respuestas sin `passwordHash`, roles iniciales, auditoria separada, activity
visible, adjuntos protegidos, documentos con descarga autenticada, dashboard
agregado y varias reglas explicitas para no copiar contenido sensible a logs.

La brecha principal no es una sola vulnerabilidad puntual; es que aun falta un
modelo transversal de privacidad: finalidades por campo, retencion,
solicitudes de titulares, exportaciones, bloqueo/anonimizacion, proveedores y
permisos finos. El MVP debe avanzar con hitos pequenos 30.1 a 30.7 antes de
activar exportaciones, canales externos o reportes detallados con datos
personales.
