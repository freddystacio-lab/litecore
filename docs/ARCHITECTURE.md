# Architecture

## Para que sirve este documento

Este documento explica como esta armado VetLite, que decisiones tecnicas lo sostienen y como evolucionarlo sin perder claridad. Usa ideas de arc42 para mantener documentacion practica y C4 para mostrar arquitectura con diagramas simples.

## Estado actual

VetLite esta en etapa de backend API con base segura reutilizable, CRUD principal completado para tutores, mascotas y citas, CRUD operativo complementario para servicios, fichas clinicas y recordatorios, configuracion de negocio, base de campos personalizados e historial visible de actividad. Ya existe:

- API NestJS en `backend/`.
- Conexion a PostgreSQL mediante Prisma.
- Modelo de datos inicial en `backend/prisma/schema.prisma`.
- Swagger/OpenAPI en `/api/docs`.
- Endpoint de salud en `/health`.
- PostgreSQL y Adminer con Docker Compose.
- Validacion global de DTOs con `ValidationPipe`.
- Respuestas HTTP consistentes con `success`, `data` o `error`, y `meta`.
- Manejo global de errores con `GlobalExceptionFilter`.
- Logs tecnicos por request con `RequestLoggerInterceptor`.
- `x-request-id` por request.
- Headers HTTP defensivos con `helmet`.
- Configuracion central tipada para entorno, puerto, flags futuros, Swagger y CORS.
- CORS configurable por origen.
- Modelo `BusinessSettings` para configuracion de negocio reusable separada de `.env`; Agenda, Campos personalizados y Documentos aplican sus flags en frontend y backend.
- Modelos `CustomFieldDefinition` y `CustomFieldValue` para campos personalizados reutilizables por entidad de negocio.
- Modelo y API backend `WorkSession` para iniciar, listar, consultar, administrar servicios realizados y cancelar de forma trazable una atencion real, separado de la reserva `Appointment` y del contenido sensible `ClinicalRecord`.
- Modelo `SystemEvent` para eventos tecnicos, seguridad y auditoria base.
- Modelo `ActivityLog` para historial visible por entidad, separado de `SystemEvent`.
- Modulos REST para `tutors`, `pets`, `appointments`, `work-sessions`, `services`, `clinical-records`, `reminders`, `business-settings`, `custom-fields`, `attachments` y `activity`.
- `AuthModule` con `POST /auth/login`, JWT Bearer, verificacion Argon2 y eventos `SECURITY`.
- Guard JWT global con rutas publicas explicitas y modo desarrollo/demo cuando `AUTH_ENABLED=0`.
- Guard de roles global con `@Roles(...)`; los borrados sensibles del CRUD requieren `ADMIN` cuando `AUTH_ENABLED=1`.
- Recuperacion/reset de password con `PasswordResetToken`, hash de token, expiracion y uso unico.
- Rate limit anti abuso configurable para endpoints sensibles de Auth.
- Hito 4 de Auth/Login reusable cerrado tras QA 4.8.
- `APP_ENV=production` exige `AUTH_ENABLED=1` para evitar publicar rutas de negocio abiertas por error.
- Busqueda inicial en tutores y mascotas.
- Reglas basicas de agenda para evitar citas cruzadas de una misma mascota y filtros de rango `from`/`to` para la vista calendario.
- Frontend React/Vite en `frontend/` con login real, ruta protegida, layout principal pulido, dashboard operativo, logout conectado, pantallas CRUD visualmente consistentes, galeria multimedia completa en Mascotas, campos personalizados integrados en las seis entidades soportadas, agenda visual interna de citas con FullCalendar, historial visible de actividad y estados globales de 404, sesion vencida, API no disponible, modulo desactivado, cambios sin guardar y error inesperado.
- Navegacion frontend generada desde un registro TypeScript tipado, agrupada en Trabajo diario, Gestion y Administracion, con visibilidad por labels, modulos y roles.
- Estilos frontend modularizados por responsabilidad en `frontend/src/styles/`; `frontend/src/styles.css` conserva el unico indice de imports y el orden efectivo de cascada, con overrides globales en `99-responsive.css`.

Todavia no existe frontend para inventario, reportes ni pagos; tampoco existe integracion de galeria en entidades distintas de Mascotas, cloud storage, despliegue productivo ni automatizacion de pruebas.

## Objetivos de arquitectura

- Mantener una API modular y facil de extender.
- Usar una base relacional robusta para datos operativos.
- Documentar contratos HTTP con OpenAPI.
- Separar reglas de negocio, acceso a datos y transporte HTTP.
- Permitir que ciertos modulos sean reutilizables en otros sistemas de servicios.
- Facilitar aprendizaje, demo local y futura puesta en produccion.

## Vista C4 nivel 1: contexto

```mermaid
flowchart LR
  Staff["Persona: staff veterinario"]
  Tutor["Persona: tutor de mascota"]
  VetLite["Sistema: VetLite"]
  DbLocal["Sistema externo local: PostgreSQL"]
  Adminer["Herramienta local: Adminer"]

  Staff -->|"gestiona agenda, mascotas, fichas y recordatorios"| VetLite
  Tutor -->|"entrega datos y recibe atencion"| Staff
  Staff -->|"consulta datos tecnicos en desarrollo"| Adminer
  VetLite -->|"persiste datos"| DbLocal
  Adminer -->|"lee/escribe datos en desarrollo"| DbLocal
```

## Vista C4 nivel 2: contenedores

```mermaid
flowchart TB
  Browser["Frontend web\nReact + Vite"]
  Api["Backend API\nNestJS + Swagger"]
  Common["Capa comun HTTP\nvalidacion, errores, logs, envelope"]
  Domain["Modulos de dominio\ntutors, pets, appointments,\nservices, clinical-records, reminders,\nbusiness-settings, custom-fields,\nattachments, activity"]
  Prisma["Prisma Client"]
  Db[("PostgreSQL 16\nDocker")]
  Adminer["Adminer\nherramienta local"]

  Browser -->|"HTTP/JSON"| Api
  Api -->|"usa reglas transversales"| Common
  Api -->|"delegacion por modulo"| Domain
  Domain -->|"consultas tipadas"| Prisma
  Common -->|"registra errores/eventos"| Prisma
  Prisma -->|"SQL"| Db
  Adminer -->|"SQL via UI"| Db
```

## Componentes actuales

| Componente | Ubicacion | Responsabilidad |
| --- | --- | --- |
| AppModule | `backend/src/app.module.ts` | Ensambla configuracion, Prisma, modulos de la API, guard JWT global y guard de roles. |
| Frontend app | `frontend/` | App React/Vite con rutas, login real, token MVP en `localStorage`, layout principal pulido, CRUDs operativos, agenda calendario y timelines de actividad. |
| Frontend styles | `frontend/src/styles.css`, `frontend/src/styles/` | Mantiene un unico punto de entrada y modulos numerados por tramos contiguos para preservar cascada, animaciones, FullCalendar, modales y responsive. |
| Navigation registry | `frontend/src/config/navigation-registry.ts` | Declara rutas visibles, secciones, iconos, labels, modulos y roles para construir el menu sin mezclarlo con el componente visual. |
| API client frontend | `frontend/src/api/` | Encapsula `fetch`, desempaqueta el envelope comun, normaliza errores HTTP como `ApiError` y expone funciones tipadas para Auth, health, settings, CRUDs, agenda, campos personalizados, adjuntos y actividad visible. |
| ActivityTimeline frontend | `frontend/src/components/ActivityTimeline.tsx` | Abre un dialogo reusable por entidad, consulta `/activity`, aplica labels configurables y renderiza solo metadata visual incluida en una allowlist segura. |
| AttachmentGallery frontend | `frontend/src/components/AttachmentGallery.tsx` | Lista adjuntos por entidad, carga imagenes protegidas, muestra principal/miniaturas/lightbox, administra uploads y borrados, y separa documentos descargables. |
| Custom fields UI frontend | `frontend/src/pages/custom-fields-ui.tsx` | Administra definiciones y expone resumen/editor genericos de valores para Tutores, Mascotas, Citas, Servicios, Fichas clinicas y Recordatorios. |
| Auth frontend | `frontend/src/auth/` | Mantiene sesion local, ruta protegida, login y logout contra el backend. |
| App config | `backend/src/config/app.config.ts` | Convierte variables `.env` a valores tipados reutilizables, incluyendo Auth, Swagger, CORS y rate limit. |
| Common HTTP | `backend/src/common/` | Define validacion, request id, respuestas consistentes, logs y manejo global de errores. |
| HealthModule | `backend/src/health/` | Expone `GET /health` y verifica conexion a PostgreSQL. |
| AuthModule | `backend/src/auth/` | Expone login JWT, reset de password, logout, valida Bearer tokens, define rutas publicas, permisos por rol, aplica rate limit en endpoints sensibles y registra eventos de seguridad. |
| TutorsModule | `backend/src/tutors/` | CRUD de tutores, busqueda y auditoria de cambios. |
| PetsModule | `backend/src/pets/` | CRUD de mascotas, validacion de tutor y proteccion de borrado con relaciones. |
| AppointmentsModule | `backend/src/appointments/` | CRUD de citas, filtro opcional por rango visible, validacion de relaciones y conflicto de horario por mascota. |
| WorkSessionsModule | `backend/src/work-sessions/` | Inicia atenciones directas o desde cita, deriva snapshots server-side, expone listado/detalle seguro, administra servicios realizados y cancela atenciones en curso con actor historico. |
| ServicesModule | `backend/src/services/` | CRUD de servicios agendables, validacion de duracion, precio, estado activo y proteccion de borrado con citas. |
| ClinicalRecordsModule | `backend/src/clinical-records/` | CRUD de fichas clinicas, validacion de mascota/usuario y auditoria sin contenido clinico sensible en metadata. |
| RemindersModule | `backend/src/reminders/` | CRUD de recordatorios, validacion de mascota/cita opcional y estados de seguimiento. |
| BusinessSettingsModule | `backend/src/business-settings/` | Consulta la configuracion de negocio: contacto, moneda, zona horaria, branding futuro, labels, modulos futuros y flags de seguridad a nivel negocio. |
| CustomFieldsModule | `backend/src/custom-fields/` | CRUD de definiciones de campos personalizados y lectura/escritura de valores por entidad soportada. |
| AttachmentsModule | `backend/src/attachments/` | Lista, sube, marca principal, elimina y sirve archivos adjuntos desde almacenamiento local seguro para MVP. |
| ActivityLogsModule | `backend/src/activity-logs/` | Registra y expone historial visible para usuario final mediante `GET /activity/:entityType/:entityId`. |
| PrismaModule | `backend/src/prisma/` | Centraliza el ciclo de vida de Prisma Client. |
| SystemEventsModule | `backend/src/system-events/` | Registra eventos tecnicos, seguridad y auditoria base. |
| Prisma schema | `backend/prisma/schema.prisma` | Define entidades, relaciones, enums y migraciones. |
| WorkSession foundation | `backend/prisma/schema.prisma`, `backend/src/work-sessions/`, `docs/WORK_SESSION_MODEL.md` | Define atencion real, participantes y snapshots historicos; la API permite iniciar, listar, consultar, administrar servicios en curso y cancelar de forma terminal, sin completar ni frontend. |
| Docker Compose | `docker-compose.yml` | Levanta PostgreSQL y Adminer para desarrollo local. |

## Flujo actual: health check

```mermaid
sequenceDiagram
  participant Client as Cliente HTTP
  participant API as NestJS API
  participant Prisma as PrismaService
  participant DB as PostgreSQL

  Client->>API: GET /health
  API->>Prisma: query current_database(), current_user
  Prisma->>DB: SQL
  DB-->>Prisma: database_name, current_user
  Prisma-->>API: resultado
  API-->>Client: envelope success + data + metadata
```

## Flujo actual: CRUD con auditoria

```mermaid
sequenceDiagram
  participant Client as Cliente HTTP
  participant API as Controller REST
  participant Service as Servicio de dominio
  participant Prisma as PrismaService
  participant Events as SystemEventsService
  participant DB as PostgreSQL

  Client->>API: POST/PATCH/DELETE recurso
  API->>Service: DTO validado + contexto request
  Service->>Prisma: valida reglas y relaciones
  Prisma->>DB: lectura/escritura de negocio
  Service->>Events: registra evento AUDIT
  Events->>DB: inserta SystemEvent
  Service-->>API: entidad resultante
  API-->>Client: envelope success + data + metadata
```

## Flujo actual: campos personalizados

```mermaid
sequenceDiagram
  participant Client as Cliente HTTP
  participant API as CustomFieldsController
  participant Service as CustomFieldsService
  participant Prisma as PrismaService
  participant Events as SystemEventsService
  participant DB as PostgreSQL

  Client->>API: PUT /custom-fields/values/PET/demo-pet-luna
  API->>Service: entityType + entityId + values por key
  Service->>Prisma: valida que PET exista
  Service->>Prisma: lee definiciones activas de PET
  Service->>Service: valida tipo, required y SELECT options
  Service->>Prisma: upsert/delete de CustomFieldValue
  Service->>Events: custom_field_values.updated sin guardar valores completos
  Service-->>API: definiciones activas + valores actuales
  API-->>Client: envelope success + data + metadata
```

## Flujo actual: historial visible

```mermaid
sequenceDiagram
  participant Client as Cliente HTTP
  participant API as Controller REST
  participant Service as Servicio de dominio
  participant Activity as ActivityLogsService
  participant DB as PostgreSQL

  Client->>API: POST/PATCH/DELETE recurso
  API->>Service: DTO validado + usuario autenticado cuando existe
  Service->>DB: escritura de negocio
  Service->>Activity: registra ActivityLog visible
  Activity->>DB: inserta ActivityLog con title y metadata segura
  Client->>API: GET /activity/PET/demo-pet-luna
  API->>Activity: consulta por entityType + entityId
  Activity-->>API: ultimas 100 actividades
  API-->>Client: envelope success + historial visible
```

## Flujo actual: adjuntos

```mermaid
sequenceDiagram
  participant Client as Frontend web
  participant API as AttachmentsController
  participant Service as AttachmentsService
  participant Disk as backend/uploads
  participant Prisma as Prisma Client
  participant DB as PostgreSQL
  participant Events as SystemEvents/ActivityLogs

  Client->>API: POST /attachments/pets/:id/main-photo multipart
  API->>Service: file + petId + usuario autenticado
  Service->>Service: valida entidad, categoria, firma/MIME, tamano y decodificacion visual
  Service->>Disk: escribe archivo con storageKey generado
  Service->>Prisma: crea Attachment y desmarca primary anterior
  Prisma->>DB: metadata sin bytes/base64
  Service->>Events: registra auditoria y actividad visible
  Service-->>API: metadata + fileUrl seguro
  Client->>API: GET /attachments/:id/file con Bearer token
  API->>Service: valida Attachment y resuelve ruta dentro de uploads
  Service-->>API: stream del archivo local
  API-->>Client: imagen binaria sin envelope JSON
```

## Flujo actual: reset de password

```mermaid
sequenceDiagram
  participant Client as Cliente HTTP
  participant Auth as AuthController
  participant Service as AuthService
  participant Prisma as PrismaService
  participant Events as SystemEventsService
  participant DB as PostgreSQL

  Client->>Auth: POST /auth/password-reset/request
  Auth->>Service: email normalizado + contexto request
  Service->>Prisma: invalida tokens pendientes y crea tokenHash
  Prisma->>DB: PasswordResetToken
  Service->>Events: auth.password_reset_requested
  Auth-->>Client: respuesta generica
  Client->>Auth: POST /auth/password-reset/confirm
  Auth->>Service: token + newPassword
  Service->>Prisma: valida tokenHash, expiresAt y usedAt
  Service->>Prisma: actualiza User.passwordHash Argon2
  Service->>Events: auth.password_reset_completed o failed
  Auth-->>Client: envelope success/error
```

## Vista de despliegue local

- PostgreSQL corre como contenedor `vetlite-postgres`.
- Adminer corre como contenedor `vetlite-adminer`.
- El frontend corre localmente desde `frontend/` en `http://127.0.0.1:5173/`.
- La API corre localmente desde `backend/`.
- El frontend llama por defecto a `http://localhost:3000`; puede cambiarse con `VITE_API_BASE_URL`.
- El host publica PostgreSQL en `127.0.0.1:5433` para evitar conflicto con un PostgreSQL local en `5432`.
- Dentro de Docker, el servicio se referencia como `postgres:5432`.

## Conceptos transversales

- Configuracion tecnica: variables `.env` locales, no versionadas, centralizadas en `backend/src/config/app.config.ts`.
- Configuracion de negocio: tabla `BusinessSettings` en PostgreSQL para datos editables del negocio como nombre, contacto, moneda, zona horaria, branding futuro, labels y flags futuros.
- Campos personalizados: `CustomFieldDefinition` separa la definicion del campo y `CustomFieldValue` guarda el valor por registro concreto. La API valida entidad destino, formato de `key`, opciones de `SELECT`, tipo de valor y permisos. El frontend reutiliza resumen compacto y editor modal en las seis entidades; Citas tambien abre el editor desde el formulario lanzado por FullCalendar.
- Adjuntos: `Attachment` guarda metadata y `storageKey` para archivos asociados por `entityType` + `entityId`. En MVP usa `backend/uploads/`; la API valida firma, MIME, categoria y tamano para JPEG/PNG/WebP/PDF. Las imagenes se decodifican completamente con Sharp y tienen limite de 40 megapixeles antes de persistirse. Solo imagenes `PHOTO` pueden ser principales y los archivos se sirven por endpoint protegido sin exponer rutas internas.
- Historial visible: `ActivityLog` guarda `entityType`, `entityId`, `actorUserId`, `action`, `title`, `description`, `metadata` segura y `createdAt` para construir timelines de producto. No reemplaza a `SystemEvent`.
- Atencion real: `WorkSession` organiza estado, tiempos reales, mascota, tutor responsable, profesional y snapshots historicos. La API deriva todos los snapshots server-side, limita asignacion/administracion/cancelacion por rol, administra servicios solo durante `IN_PROGRESS`, cancela con motivo y actor historicos y selecciona respuestas sin contenido clinico sensible. `Appointment` sigue reservando tiempo y `ClinicalRecord` sigue guardando contenido clinico sensible.
- Contratos API: Swagger/OpenAPI generado desde NestJS.
- Persistencia: Prisma como capa de acceso tipada.
- Migraciones: Prisma Migrate para evolucionar esquema.
- Datos demo: Prisma seed para preparar escenarios de prueba.
- Observabilidad inicial: endpoint `/health`.
- Validacion: `ValidationPipe` global con whitelist y rechazo de campos no esperados.
- Respuestas: envelope comun para exito y error.
- Trazabilidad: `x-request-id`, logs por request y eventos `SystemEvent`.
- Actividad de producto: `ActivityLog` expone historial entendible para usuario final en `/activity/:entityType/:entityId`.
- Seguridad HTTP: `helmet`, `x-powered-by` desactivado, Swagger apagable por ambiente y CORS configurable.
- Autenticacion y autorizacion: JWT Bearer obligatorio en rutas de negocio cuando `AUTH_ENABLED=1`; `GET /health`, login y reset de password quedan publicos. `@Roles(...)` permite declarar permisos por ruta y los borrados de tutores, mascotas, citas, servicios, fichas clinicas y recordatorios requieren `ADMIN`. En produccion, `AUTH_ENABLED=1` es obligatorio.
- Recuperacion de cuenta: `PasswordResetToken` guarda solo hash de token, expiracion y uso unico; en desarrollo/test puede devolver `devResetToken`, pero en produccion no.
- Logout y sesiones: `POST /auth/logout` revoca el JWT actual usando hash del `jti`; tokens revocados se rechazan con `AUTH_TOKEN_REVOKED`.
- Rate limit: `AuthRateLimitGuard` usa memoria local, claves hasheadas y configuracion central para limitar login, logout y reset. En produccion multi-instancia debe cambiarse a Redis u otro store compartido.
- Modulos CRUD: controladores REST, DTOs, servicios de dominio y auditoria funcional.
- Permisos de campos personalizados: lectura de definiciones y valores con usuario autenticado; creacion, edicion y borrado de definiciones con `ADMIN`; escritura de valores con usuario autenticado.
- Frontend operativo: React Router protege rutas si no existe sesion local; TanStack Query consulta salud, settings y CRUDs operativos; el cliente HTTP agrega `Authorization: Bearer <token>` cuando corresponde; las pantallas manejan `401`, `403`, `404` y `409` con mensajes visibles. `AttachmentGallery` reutiliza estos contratos para cualquier entidad y Mascotas es su primera integracion completa.
- Pantallas operativas: Tutores, Mascotas, Citas, Servicios, Fichas clinicas y Recordatorios reutilizan tablas, dialogos, estados comunes, `CustomFieldValuesSummary` y `CustomFieldValuesEditor`. La tabla de fichas clinicas evita mostrar notas, diagnostico y tratamiento.
- Historial visible frontend: `ActivityTimeline` consulta actividad al abrirse, muestra responsable y fecha, respeta labels de negocio y usa una allowlist de metadata para no renderizar IDs tecnicos, contenido clinico sensible, valores personalizados completos, tokens, hashes, secretos ni `storageKey`.
- Agenda visual interna: FullCalendar renderiza las citas como eventos por estado, usa `GET /appointments?from&to` para el rango visible y llama `PATCH /appointments/:id` al mover o redimensionar; si la API responde conflicto, el frontend revierte el cambio visual.
- Sesion frontend MVP: el JWT se guarda en `localStorage` por simplicidad local. No es una decision final para produccion.

## Riesgos y decisiones pendientes

- Ficha clinica y recordatorios ya tienen CRUD operativo; antes de produccion debe revisarse su politica de retencion, privacidad y borrado.
- La API `WorkSession` ya deriva snapshots, valida el origen desde cita, administra servicios realizados y cancela de forma terminal; siguen pendientes completar atenciones y validar futuras asociaciones de ficha/recordatorio desde sus APIs.
- Los checks y trigger de PostgreSQL que protegen `WorkSession` no se expresan completamente en Prisma schema; deben conservarse al revisar o editar migraciones futuras.
- Los campos personalizados consultan valores por fila en las tablas operativas; si aumenta mucho el volumen de registros debe evaluarse un endpoint batch para evitar multiples requests.
- La agenda visual todavia no separa disponibilidad por profesional; por ahora el conflicto se calcula por mascota.
- El almacenamiento de JWT en `localStorage` es aceptable para MVP local, pero debe revisarse antes de produccion junto con refresh token, expiracion y manejo de sesiones.
- `CustomFieldValue` usa referencia polimorfica (`entityType` + `entityId`), por lo que la integridad del registro destino depende de validacion de servicio y no de una FK directa a cada tabla de negocio.
- `Attachment` usa referencia polimorfica (`entityType` + `entityId`) y almacenamiento local MVP. Antes de produccion se debe definir migracion a S3, R2, Supabase Storage, Cloudinary u otro storage con backups y politicas de retencion.
- `ActivityLog` tambien usa referencia polimorfica (`entityType` + `entityId`) para soportar varias entidades; no guarda FKs directas hacia cada tabla de negocio.
- La politica exacta de eventos auditables debe madurar con mas operaciones y flujos de negocio.
- El borrado fisico del MVP debe revisarse antes de produccion.
- No hay tests automatizados todavia.
- No existe despliegue productivo ni politica de backups.
- Falta decidir refresh token, 2FA, Captcha reales y store compartido para rate limit en despliegues multi-instancia.
- Swagger debe restringirse o protegerse si se publica en produccion.

## Como mantener este documento

Actualizar este archivo cuando cambie:

- Un contenedor principal del sistema.
- La forma de desplegar o ejecutar el proyecto.
- Una decision arquitectonica relevante.
- Un flujo clave del negocio.
- Una responsabilidad entre modulos.

## Flujo actual: documentos PDF

```mermaid
sequenceDiagram
  participant Client as Frontend web
  participant Documents as DocumentsModule
  participant Prisma as Prisma Client
  participant PDF as PDFKit
  participant Attachments as AttachmentsService
  participant Disk as backend/uploads

  Client->>Documents: POST /documents/generate con receta estructurada
  Documents->>Prisma: valida plantilla activa, mascota, tutor, profesional y ficha opcional
  Documents->>Prisma: crea GeneratedDocument con snapshot inmutable
  Documents->>PDF: dibuja PDF desde definicion y allowlist
  PDF-->>Documents: bytes con firma %PDF-
  Documents->>Attachments: guarda PDF administrado
  Attachments->>Disk: escribe archivo con storageKey generado
  Documents->>Prisma: asocia attachmentId
  Documents-->>Client: metadata + downloadUrl sin storageKey
```

`DocumentsModule` es responsable de plantillas, allowlist, snapshot y generacion. `AttachmentsModule` sigue siendo responsable del almacenamiento local, validacion binaria y descarga protegida. Los adjuntos `DOCUMENT_TEMPLATE` y `DOCUMENT` no pueden subirse, borrarse ni marcarse principales por las rutas genericas.

La definicion de plantilla es JSON estructurado con `version`, `title`, `showBusinessHeader` y secciones `FIELD`, `TEXT` o `LIST`. No existe renderer HTML ni ejecucion de JavaScript. `GeneratedDocument` no tiene `updatedAt` ni endpoint de actualizacion; cambiar una plantilla despues no modifica el snapshot ya guardado.

PDFKit se ejecuta server-side y recibe solo datos estructurados resueltos por el modulo. Logo y fondo pasan primero por la validacion y decodificacion completa de imagenes de `Attachment`. La eleccion y comparacion de alternativas se documenta en `docs/adr/0002-use-pdfkit-for-structured-pdf-generation.md`.

Riesgos pendientes: el almacenamiento sigue siendo local, el logo solo admite un adjunto local ya validado, no hay firma electronica, y futuras clases de documento deben agregar su propio DTO estructurado y renderer antes de habilitar generacion.

## Referencias

- arc42: https://arc42.org/documentation/
- C4 Model: https://c4model.com/diagrams
- ADR: https://adr.github.io/
