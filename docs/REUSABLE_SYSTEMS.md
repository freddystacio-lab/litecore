# Reusable Systems

## Para que sirve este documento

Este documento identifica que partes de VetLite pueden convertirse en capacidades reutilizables. Ayuda a pensar el proyecto como una base profesional, no solo como una app de veterinaria.

## Idea central

LiteCore es la base reusable de productos Lite para negocios pequenos. VetLite
es la primera implementacion vertical de esa base: un preset veterinario que
usa labels y reglas del rubro sin convertir todo el core en veterinario.

La estrategia completa queda registrada en `docs/LITECORE_STRATEGY.md`.
LiteCore mantiene un core tipado y mantenible, con presets para lenguaje,
modulos activos y defaults, y con campos personalizados para variaciones por
cliente. No se busca un motor amorfo donde toda entidad sea JSON libre.

El plan tecnico para ejecutar el renombre progresivo hacia LiteCore queda en
`docs/LITECORE_MIGRATION_PLAN.md`. Ese plan ordena Customer, Subject, Booking y
SubjectRecord como migracion por bloques, preservando VetLite como preset VET
visible.

El modelo objetivo de usuarios, roles y permisos finos queda en
`docs/ROLE_PERMISSION_MODEL.md`. La base reusable conserva `ADMIN/STAFF` en el
MVP y prepara permisos por accion como `users.manage`, `inventory.adjust`,
`cash.close`, `reports.view` y `exports.personal_data`, con labels de rol
adaptables por preset.

El modelo objetivo de notificaciones y automatizaciones queda en
`docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`. La base reusable debe empezar con
notificaciones internas in-app, categorias estables, severidad operacional,
reglas idempotentes y metadata segura, dejando canales externos para fases
posteriores.

## Capacidades reutilizables

| Capacidad | En VetLite | Reutilizable en LiteCore como |
| --- | --- | --- |
| Identidad interna | `User`, roles `ADMIN` y `STAFF` | Gestion de usuarios del panel y base futura de permisos por accion |
| Clientes | `Tutor` | Customer / CRM liviano |
| Perfiles atendidos | `Pet` | Subject: dependiente, paciente, activo, equipo, alumno o caso |
| Catalogo de servicios | `Service` | Servicios agendables con duracion y precio |
| Catalogo de productos | `Product` | Productos, items o SKUs vendibles/consumibles |
| Inventario simple | `InventoryMovement` | Ledger de stock con entradas, ajustes y salidas futuras |
| Agenda | `Appointment` | Booking, reserva o turno |
| Trabajo real | `WorkSession` | WorkSession, orden de trabajo, sesion o atencion |
| Historial | `ClinicalRecord` | SubjectRecord, notas operativas, fichas o bitacoras |
| Seguimiento | `Reminder` | Reminder o FollowUp |
| Configuracion del negocio | `BusinessSettings` | Tenant settings para adaptar nombre, contacto, moneda, zona horaria, branding, labels y flags por negocio |
| Campos personalizados | `CustomFieldDefinition`, `CustomFieldValue` | Extension dinamica de datos por entidad sin cambiar el esquema central |
| Estado de salud | `/health` | Observabilidad minima del backend |
| Documentacion API | Swagger/OpenAPI | Contrato para frontend e integraciones |
| Validacion comun | `ValidationPipe` global | Entrada confiable para modulos CRUD |
| Respuesta comun | `ResponseEnvelopeInterceptor` | Contrato HTTP estable |
| Manejo de errores | `GlobalExceptionFilter` | Errores seguros y consistentes |
| Trazabilidad | `x-request-id`, logs por request | Diagnostico operativo |
| Eventos de sistema | `SystemEvent`, `SystemEventsService` | Auditoria base y eventos tecnicos |
| Historial visible | `ActivityLog`, `/activity/:entityType/:entityId` | Timeline de actividad entendible para usuario final |
| Configuracion tecnica por flags | `app.config.ts` | Activar o preparar login, Swagger, 2FA u otras capacidades por ambiente |
| Configuracion editable de negocio | `BusinessSettings`, `GET /business-settings` | Separar datos reutilizables del negocio de secretos y flags tecnicos `.env` |
| Extension de datos por negocio | `CustomFieldDefinition`, `CustomFieldValue`, `/custom-fields` | Agregar campos extra por vertical manteniendo validacion, permisos y auditoria |
| Login reusable | `AuthModule`, `POST /auth/login` | Autenticacion inicial con JWT Bearer y hash Argon2 |
| Reset de password reusable | `PasswordResetToken`, endpoints de reset | Recuperacion de cuenta con token temporal, hash, expiracion y uso unico |
| Logout reusable | `AuthRevokedToken`, `POST /auth/logout` | Revocacion simple de access tokens por hash de `jti` |
| Rate limit reusable | `AuthRateLimitGuard`, `AuthRateLimitService` | Proteccion anti abuso configurable para endpoints sensibles |
| JWT guard reusable | `JwtAuthGuard`, `JwtStrategy`, `@Public()` | Proteccion de rutas por defecto con excepciones publicas explicitas |
| Roles reusable | `@Roles(...)`, `RolesGuard` | Autorizacion declarativa por rol para acciones sensibles |
| Permisos finos futuros | Diseno documental en `docs/ROLE_PERMISSION_MODEL.md` | Permisos por accion, roles base por preset y auditoria especial sin romper `ADMIN/STAFF` |
| Privacidad y datos personales | Diagnostico documental en `docs/PRIVACY_DATA_PROTECTION_MODEL.md` | Inventario de datos, finalidades, derechos de titulares, retencion, bloqueo/anonimizacion y proveedores por negocio |
| Notificaciones internas | Diseno documental en `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md` | Bandeja in-app, campana, reglas idempotentes y centro de avisos reutilizable |
| Automatizaciones futuras | Propuestas para recordatorios, cotizaciones, inventario, canales externos y tareas internas | Jobs auditables, idempotentes y separados de la UI de notificaciones |
| Plantillas y documentos | `DocumentTemplate`, `GeneratedDocument`, `DocumentsModule` | Generacion server-side de documentos estructurados con snapshot inmutable |
| Cotizaciones | Propuesto `Quote`, `QuoteItem`, `QuotesModule` | Propuestas comerciales formales o rapidas con snapshots, estados y PDF no tributario |
| Productos e inventario | `Product`, `ProductCategory`, `Supplier`, `InventoryMovement` | Catalogo reusable con stock protegido por movimientos |
| Conexion operacional | Futuro `QuoteItem.productId?` y `WorkSessionProduct` | Enlace reusable entre propuestas, trabajo real y stock |
| Ventas, pagos y caja | `Sale`, `SaleItem`, `Payment`, `CashSession` y `CashMovement` implementados como MVP interno | Cobro interno, abonos, saldos, caja diaria y reversas auditables |

## Patron de modulo reutilizable

Cada modulo que aspire a ser reutilizable deberia documentar:

- Proposito.
- Nombre en VetLite.
- Nombre neutral de dominio.
- Entidades involucradas.
- Reglas de negocio.
- Endpoints.
- Permisos.
- Eventos o metricas relevantes.
- Que se puede configurar por vertical.

## Ejemplo: agenda

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Citas |
| Nombre reutilizable | Agenda de atenciones |
| Entidad base | `Appointment` |
| Depende de | Perfil atendido, servicio opcional, usuario creador |
| Configurable | Estados, duracion por servicio, horarios disponibles |
| Metricas | citas por dia, cancelaciones, no asistencia, ocupacion |

## Ejemplo: historial

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Ficha clinica |
| Nombre reutilizable | Registro de historial |
| Entidad base | `ClinicalRecord` |
| Depende de | Perfil atendido y usuario creador |
| Configurable | Plantillas de campos, privacidad, permisos por rol |
| Metricas | registros por periodo, registros por perfil, usuarios activos |

## Ejemplo: campos personalizados

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Campos personalizados |
| Nombre reutilizable | Dynamic custom fields |
| Entidades base | `CustomFieldDefinition`, `CustomFieldValue` |
| Depende de | Entidades permitidas, validacion de tipo, permisos y auditoria |
| Configurable | `key`, `label`, tipo, requerido, activo, opciones de `SELECT` y orden |
| Metricas | definiciones activas por entidad, valores completos por entidad, cambios por periodo |

## Ejemplo: base comun de API

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Base segura reutilizable |
| Nombre reutilizable | API foundation |
| Piezas base | validacion, errores, envelope, logs, request id, eventos, historial visible |
| Depende de | NestJS, Prisma, HTTP adapter |
| Configurable | CORS, formato de errores, acciones auditables, niveles de log, login, reset, rate limit, Swagger, 2FA |
| Metricas | errores por endpoint, latencia, eventos por severidad |

## Ejemplo: historial visible

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Historial visible de actividad |
| Nombre reutilizable | User-facing activity feed |
| Entidad base | `ActivityLog` |
| Depende de | Entidades soportadas, usuario autenticado opcional, reglas de metadata segura |
| Configurable | Tipos de entidad, acciones visibles, titulos, descripcion opcional y metadata permitida |
| Metricas | actividad por entidad, actividad por usuario, ultimas acciones del equipo |

## Reglas para no sobregeneralizar

- Primero preservar bien VetLite como preset VET funcional.
- Extraer patrones solo cuando haya una repeticion real.
- Mantener nombres de dominio claros en la UI.
- Usar nombres neutrales en core/documentacion tecnica y labels por preset en
  UI.
- No crear abstracciones si complican el MVP.
- No convertir todo en entidades genericas o JSON libre.

## Posibles verticales futuras

- RetailLite.
- SalonLite.
- TechServiceLite.
- DentalLite o HealthLite.
- TattooLite.
- AcademyLite.

## Estado y roadmap de reutilizacion

| Fase | Objetivo |
| --- | --- |
| Actual | Mantener capacidades reutilizables documentadas y alineadas con el backend real. |
| Hito 2.5 | Base comun de API implementada como soporte de los CRUDs. |
| Hito 3 | CRUD de tutores, mascotas y citas implementado con nombres claros. |
| Hito 3.5 | Configuracion central reusable implementada con flags tipados. |
| Hito 4 | Login JWT, guard de autenticacion, roles iniciales, reset de password, logout con revocacion y rate limit anti abuso implementados; faltan refresh token, 2FA, Captcha reales y store compartido para rate limit en multi-instancia. |
| Hito 5 | CRUD operativo de servicios, fichas clinicas y recordatorios completado. |
| Hito 6 | Configuracion del negocio implementada con `BusinessSettings`, seed demo y endpoint de consulta. |
| Hito 7 | Campos personalizados implementados con definiciones, valores, validacion por tipo, permisos y auditoria. |
| Hito 8 | Historial visible de actividad implementado con `ActivityLog`, endpoint `/activity/:entityType/:entityId` y metadata segura. |
| MVP | Frontend comercial, pagos/caja internos y dashboard operativo read-only implementados; campos personalizados se renderizan en las entidades soportadas. |
| Demo vendible | Mostrar que agenda, historial, recordatorios y campos personalizados son patrones reutilizables. |
| Estabilizacion | Aislar QA, modularizar CSS sin rediseno, separar archivos TypeScript grandes y versionar E2E de navegador. |
| Futuro | Separar modulos compartidos si aparece una segunda vertical; la instancia actual sigue siendo de un negocio, no multiempresa. |

## Migracion LiteCore planificada

Hito 26.3 no extrae paquetes ni cambia codigo. Solo deja el contrato tecnico
para renombrar internamente las capacidades ya reutilizables:

- `Tutor -> Customer` para CRM liviano.
- `Pet -> Subject` para perfil, paciente, activo o caso atendido.
- `Appointment -> Booking` para reserva de tiempo.
- `ClinicalRecord -> SubjectRecord` para historial del sujeto, con reglas
  clinicas VET separadas.

La regla principal es conservar entidades tipadas, DTOs cerrados, auditoria y
pruebas. Los presets adaptan lenguaje y modulos; no reemplazan seguridad ni
validaciones backend.

## Arquitectura operativa reusable

La base tecnica no reemplaza los flujos diarios. El siguiente patron reusable
es `WorkSession`, documentado en `docs/OPERATIONAL_ARCHITECTURE.md`.

`WorkSession` representa trabajo real y puede mostrarse como Consulta, Sesion,
Atencion u Orden de trabajo. No reemplaza una Cita, porque una cita solo
reserva tiempo. Tampoco reemplaza una Ficha clinica, porque la ficha guarda
contenido clinico sensible producido durante una atencion.

Los flujos comerciales futuros se mantienen separados:

- Quote propone servicios, productos o items manuales.
- Inventory registra existencias y movimientos.
- Sale registra el cobro interno resultante.
- Payment registra abonos y pagos.

Esta separacion permite que una veterinaria use el flujo completo y que una
tienda pueda ir directamente a Venta sin fingir que tuvo una Consulta.

Los modulos se conectan mediante IDs y relaciones explicitas cuando existe
una relacion real, pero pueden funcionar de manera independiente:

- una Cotizacion no exige Consulta;
- una Consulta no exige Cotizacion;
- una receta puede originarse desde una Consulta o desde una entidad permitida;
- guardar o imprimir no genera automaticamente venta, pago ni movimiento de
  inventario.
- cotizar productos no mueve stock;
- usar productos en una Consulta debe registrarse separado de servicios y puede
  crear movimientos de inventario segun el contrato operativo.

Los modos rapidos son una capacidad reusable de experiencia de usuario. Una
Receta rapida o Cotizacion rapida crea el mismo registro validado que su
editor completo y puede continuar editandose sin conversiones especiales.
Cada accion relevante genera auditoria segura con IDs, actor, estado,
timestamp y metadata acotada, nunca con contenido sensible completo.

## Ejemplo: cotizaciones

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Cotizacion |
| Nombre reutilizable | Quote, estimate or proposal |
| Entidades propuestas | `Quote`, `QuoteItem` |
| Depende de | Usuario creador; cliente, sujeto y WorkSession opcionales; servicios para items catalogados |
| Independiente de | Inventario, ventas, pagos, caja y documentos tributarios |
| Configurable | Vigencia, terminos, plantillas/PDF futuro, labels por vertical |
| Inmutable | Snapshots de nombres, descripciones, precios y totales historicos |
| Modos de creacion | `QUICK` y `STANDARD` sobre la misma entidad |
| Auditoria segura | IDs, estado, modo, conteos, totales y flags; nunca contenido comercial completo |
| Futuro | Conversion a venta, productos, permisos finos, envio externo |

La decision clave de Hito 23.0 queda en `docs/QUOTATION_MODEL.md`: la
cotizacion rapida no es una tabla aparte ni un flujo descartable. Es una forma
mas veloz de crear un `Quote` real, validado y auditable. Esto permite que
VetLite sirva a veterinarias y que el mismo patron se reutilice en minimarkets,
tiendas, dentistas, peluquerias, talleres, tatuadores y servicios
profesionales sin obligar a todos a usar atenciones clinicas.

## Ejemplo: productos e inventario

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Productos e inventario |
| Nombre reutilizable | Product catalog and inventory ledger |
| Entidades | `Product`, `ProductCategory`, `Supplier`, `InventoryMovement` |
| Depende de | Usuario autenticado, roles, BusinessSettings, auditoria y ActivityLog |
| Independiente de | Ventas, pagos, caja, cotizaciones y WorkSessions en el MVP |
| Configurable | Modulo activo, unidades, stock minimo y futuro `allowNegativeStock` |
| Inmutable | Movimientos de inventario; no se borran ni se reescribe historia |
| Auditoria segura | IDs, tipo, motivo, delta, stock anterior/nuevo y flags; no notas extensas ni secretos |
| Futuro | Productos en quotes, sale out, devoluciones, consumo en WorkSession, lotes y dashboard |

La decision clave de Hito 24.0 queda en `docs/INVENTORY_MODEL.md`: el stock no
se edita desde el formulario normal del producto. `currentStock` puede existir
como campo denormalizado para rendimiento, pero todo cambio debe pasar por una
transaccion backend que crea un `InventoryMovement`. Este patron sirve tanto a
veterinarias como a tiendas livianas, servicios tecnicos, peluquerias con
productos, minimarkets o cualquier vertical Lite con existencias simples.

## Ejemplo: conexion operacional entre quote, work session e inventario

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Conexion entre Cotizaciones, Atenciones e Inventario |
| Nombre reutilizable | Operational links |
| Entidades futuras | `QuoteItem.productId?`, `WorkSessionProduct`, `InventoryMovement` |
| Independiente de | Ventas, pagos, caja, impuestos y reservas |
| Inmutable | Snapshots de producto cotizado/usado y movimientos de inventario |
| Regla clave | Cotizar productos no mueve stock; usar productos en trabajo real si puede mover stock |
| Auditoria segura | IDs, cantidades, stock anterior/nuevo y flags; sin contenido clinico ni snapshots completos |

La decision clave de Hito 25.0 queda en
`docs/OPERATIONAL_LINKS_MODEL.md`: una propuesta comercial no consume stock,
pero una linea de producto usado en una atencion representa salida fisica y se
recomienda descontarla al agregarla a la atencion en curso.

## Ejemplo: ventas, pagos y caja

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Ventas, pagos y caja |
| Nombre reutilizable | Sales, payments and cash register |
| Entidades futuras | `Sale`, `SaleItem`, `Payment`, `CashSession`, `CashMovement` |
| Depende de | Usuario autenticado, productos/servicios opcionales, auditoria y caja abierta para cobros |
| Independiente de | Documentos tributarios, pasarelas de pago y SII en MVP |
| Inmutable | Ventas/pagos no se borran; se anulan con motivo y actor |
| Regla clave | Stock se mueve al confirmar venta; pagos y caja no modifican inventario |
| Auditoria segura | IDs, estados, montos, metodos, saldos y flags; sin datos sensibles de tarjeta ni notas completas |

La decision clave de Hito 26.0 queda en
`docs/SALES_PAYMENTS_CASH_MODEL.md`: pago y caja son registros financieros
separados de la venta. Esto permite venta directa para retail, venta desde
cotizacion para servicios y venta desde atencion para VetLite sin doble
descuento de productos ya usados.

Hito 26.10 agrega `docs/CASH_REGISTER_MODEL.md` como contrato especifico de
caja diaria: una caja abierta por negocio en MVP, pagos `CASH` como unico
impacto en efectivo fisico, no efectivo reportable por metodo, movimientos
administrativos separados y cierre terminal con diferencia auditable.

## Ejemplo: notificaciones y automatizaciones

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Notificaciones y automatizaciones |
| Nombre reutilizable | Notifications and automation rules |
| Entidades propuestas | `Notification`, `NotificationRule`, `NotificationDelivery`, `AutomationJob` |
| Depende de | Reminder, Appointment, Product, Sale, CashSession, SystemEvent, ActivityLog y permisos |
| Independiente de | Email, WhatsApp, SMS y proveedores externos en el MVP |
| Regla clave | In-app primero; canales externos solo con configuracion explicita y payload minimo |
| Auditoria segura | IDs, categoria, severidad, estado, dedupe key y flags; sin contenido clinico, notas completas, snapshots ni referencias completas |

La decision clave de Hito 28.0 queda en
`docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`: una notificacion no reemplaza
`ActivityLog` ni `SystemEvent`. Es una bandeja de trabajo para avisos
accionables, con estado leido/no leido e idempotencia para evitar duplicados.

## Ejemplo: privacidad y datos personales

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Privacidad y proteccion de datos |
| Nombre reutilizable | Privacy and data protection model |
| Entidades base | Todas las entidades que tratan personas, sujetos, documentos, auditoria, adjuntos, ventas, pagos y reportes |
| Depende de | Auth, roles/permisos, auditoria, BusinessSettings, documentos, adjuntos, custom fields y reportes |
| Regla clave | Minimizar datos, auditar sin copiar contenido sensible y preparar exportacion, bloqueo y anonimizacion por titular |
| Auditoria segura | IDs, accion, alcance, estado y actor; sin filas exportadas, snapshots completos, documentos, tokens ni `storageKey` |
| Futuro | Catalogo de finalidades, privacy settings, solicitudes de titulares, exportacion personal, incidentes y QA especifico |

La decision clave de Hito 30.0 queda en
`docs/PRIVACY_DATA_PROTECTION_MODEL.md`: LiteCore debe entregar herramientas
tecnicas de privacidad por diseno, pero no vender cumplimiento legal automatico
sin validacion legal del negocio y del rubro.

## Preguntas para completar despues

- [ ] Que modulo seria mas valioso reutilizar primero?
- [ ] Que nombres deben mantenerse veterinarios en la UI?
- [ ] Que reglas cambian entre veterinaria y otro negocio?
- [ ] Que datos deberian ser configurables por vertical?
- [ ] Que pantallas demostraran mejor la reutilizacion?

## Ejemplo: plantillas y documentos

| Aspecto | Definicion |
| --- | --- |
| Nombre VetLite | Receta veterinaria |
| Nombre reutilizable | Documento estructurado generado |
| Entidades base | `DocumentTemplate`, `GeneratedDocument`, `Attachment` |
| Depende de | Entidad de negocio, usuario creador, configuracion de negocio, allowlist y renderer por tipo |
| Configurable | Nombre, tipo, estado, titulo, secciones, colores y fondo seguro |
| Inmutable | Snapshot y PDF generado |
| Permisos | Plantillas con `ADMIN`; generacion, listado y descarga con usuario autenticado |
| Auditoria segura | IDs, tipo, estado, conteos y banderas; nunca contenido completo |
| Motor PDF | PDFKit server-side desde datos estructurados; sin HTML ni JavaScript de usuario |
| Seguridad visual | Fondos y logos locales validados; imagenes decodificadas completamente con Sharp antes de persistirse |

Para una segunda vertical se conserva el motor y se agrega un DTO/renderer estructurado:

- Dentistas: receta, instrucciones post tratamiento y consentimiento.
- Tatuadores: consentimiento e instrucciones de cuidado.
- Masajistas: consentimiento e indicaciones posteriores.
- Otros negocios: informes o instrucciones sin HTML libre.
