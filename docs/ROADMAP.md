# VetLite Roadmap

Historial de hitos realizados. El plan hacia adelante (multiempresa, producción, recordatorios y negocio SaaS) está en [SAAS_ROADMAP.md](SAAS_ROADMAP.md).

## Hito 0: entorno base

Estado: completado.

- Git instalado y configurado.
- WSL2 + Ubuntu 24.04 funcionando.
- Docker Desktop funcionando.
- PostgreSQL y Adminer corriendo con Docker Compose.

## Hito 1: API base

Estado: completado.

Objetivo: crear una API NestJS conectada a PostgreSQL.

- Crear estructura backend.
- Configurar TypeScript/NestJS.
- Agregar Prisma.
- Conectar Prisma a PostgreSQL.
- Crear primer endpoint de salud: `GET /health`.
- Agregar Swagger/OpenAPI.

## Hito 2: modelo de datos inicial

Estado: completado.

Objetivo: representar la logica base de una veterinaria pequena.

- Usuarios.
- Tutores.
- Mascotas.
- Servicios.
- Citas.
- Fichas clinicas.
- Recordatorios.

## Hito 2.5: base segura reutilizable para la API

Estado: completado.

Objetivo: dejar una base comun antes de avanzar a CRUD y Auth.

- Validacion global de DTOs.
- Manejo global de errores.
- Respuestas consistentes.
- Seguridad HTTP basica.
- Logs tecnicos por request.
- Modelo `SystemEvent` para eventos tecnicos, seguridad y auditoria base.
- Estructura reutilizable para login futuro.

## Hito 3: CRUD principal

Estado: completado.

Objetivo: operar tutores, mascotas y citas desde API.

- CRUD de tutores completado como primera parte.
- CRUD de mascotas completado como segunda parte.
- CRUD de citas completado como tercera parte.
- Busqueda por nombre de tutor o mascota completada con `GET /tutors?search=...` y `GET /pets?search=...`.
- Validaciones basicas completadas con DTOs, `class-validator` y reglas de negocio por servicio.

## Hito 3.5: configuracion central reusable

Estado: completado.

Objetivo: preparar una configuracion tipada y reutilizable antes de Auth, frontend y despliegue.

- Configuracion central creada en `backend/src/config/app.config.ts`.
- Variables `.env` documentadas en `backend/.env.example`.
- Flags `0/1` convertidos a booleanos reales en TypeScript.
- Flags preparados para Auth, 2FA, Captcha, Swagger, CORS y entorno.
- `main.ts` usa la configuracion para puerto, Swagger y CORS.
- Swagger puede desactivarse con `SWAGGER_ENABLED=0`.
- CORS acepta origenes separados por coma con `CORS_ORIGINS`.

## Hito 4: Auth/Login reusable

Estado: completado.

Objetivo: agregar identidad y permisos antes de exponer CRUDs en una interfaz real.

- Hito 4.1 completado: `User.passwordHash` obligatorio agregado, `lastLoginAt` opcional agregado y usuario demo actualizado con hash Argon2 desde seed.
- Hito 4.2 completado: `POST /auth/login` agregado con JWT Bearer, verificacion Argon2, respuesta con usuario publico y actualizacion de `lastLoginAt`.
- Hito 4.3 completado: guard JWT global agregado para proteger rutas de negocio cuando `AUTH_ENABLED=1`, con `GET /health` y `POST /auth/login` publicos.
- Hito 4.4 completado: `@Roles(...)` y `RolesGuard` agregados para proteger acciones sensibles del CRUD; `DELETE` de tutores, mascotas y citas requiere `ADMIN`.
- Hito 4.5 completado: `POST /auth/password-reset/request` y `POST /auth/password-reset/confirm` agregados con token temporal, hash del token, expiracion y uso unico.
- Hito 4.6 completado: `POST /auth/logout` agregado con revocacion simple de JWT por `jtiHash` y rechazo de tokens revocados.
- Hito 4.7 completado: rate limit anti abuso agregado en login, logout y reset de password con respuesta `429 RATE_LIMIT_EXCEEDED`.
- Hito 4.8 completado: revision QA general de Auth, seguridad, pruebas integradas y documentacion; Hito 4 cerrado.
- Login reutilizable con configuracion por ambiente.
- Passwords guardadas con hash seguro.
- Roles iniciales `ADMIN` y `STAFF`.
- Proteccion de CRUDs segun autenticacion.
- Proteccion por rol inicial aplicada a borrados sensibles.
- Logout reusable con revocacion de access token actual.
- Eventos `SECURITY` para login exitoso y login fallido.
- Eventos `SECURITY` para intentos sin token o con token invalido.
- Eventos `SECURITY` para permisos denegados por rol.
- Eventos `SECURITY` para solicitud, confirmacion y fallos de reset de password.
- Eventos `SECURITY` para logout correcto y uso de token revocado.
- Eventos `SECURITY` para bloqueo por rate limit con `auth.rate_limit_exceeded`.
- Recuperacion/reset de password con token temporal, hash del token, expiracion y uso unico.
- Rate limit configurable por ambiente con memoria local para MVP.
- Preparacion para 2FA y Captcha segun configuracion central.
- Pendiente: refresh token, uso real de 2FA/Captcha y store compartido tipo Redis para rate limit en produccion multi-instancia.

## Hito 5: CRUDs complementarios del dominio

Estado: completado.

Objetivo: completar la base funcional de la veterinaria.

- CRUD de servicios/catalogo completado con validacion de nombre, duracion, precio y estado activo.
- CRUD de fichas clinicas completado con validacion de mascota, usuario creador opcional y auditoria sin contenido clinico sensible en metadata.
- CRUD de recordatorios completado con validacion de mascota, cita opcional y estados `ReminderStatus`.
- Borrados de servicios, fichas clinicas y recordatorios protegidos por rol `ADMIN`.
- Reglas de auditoria agregadas para `service.*`, `clinical_record.*` y `reminder.*`.
- Swagger actualizado y probado para documentar `401` y `403` en rutas protegidas.

## Hito 6: configuracion del negocio

Estado: completado.

Objetivo: crear una base de configuracion reusable para que VetLite pueda adaptarse a un negocio real sin mezclar datos de negocio con variables tecnicas `.env`.

- Modelo `BusinessSettings` agregado como configuracion singleton del negocio.
- Nombre del negocio y datos de contacto preparados.
- Moneda y zona horaria preparadas.
- Configuracion visual futura preparada con logo, color principal y color secundario.
- Nombres visibles configurables preparados para tutor, mascota, cita, servicio, ficha clinica y recordatorio.
- Flags de modulos futuros preparados para agenda, inventario, reportes, campos personalizados, pagos y documentos.
- Flags de seguridad futuros a nivel negocio preparados para 2FA requerido, captcha requerido y reset de password habilitado.
- Seed demo carga `VetLite Demo` con `CLP` y `America/Santiago`.
- Endpoint `GET /business-settings` agregado y documentado en Swagger.
- No se implemento frontend; la base de configuracion quedo lista para activar modulos futuros.

## Hito 7: campos personalizados

Estado: completado.

Objetivo: permitir que el cliente final cree campos extra para entidades del negocio sin modificar codigo por cada necesidad.

- Enums Prisma `CustomFieldEntityType` y `CustomFieldType` agregados para evitar entidades o tipos libres.
- Modelo `CustomFieldDefinition` agregado para definir campos por entidad, con `key`, `label`, tipo, requerido, activo, opciones de `SELECT`, orden y timestamps.
- Modelo `CustomFieldValue` agregado para guardar valores por `fieldDefinitionId`, `entityType` y `entityId`.
- Entidades iniciales soportadas: `TUTOR`, `PET`, `APPOINTMENT`, `SERVICE`, `CLINICAL_RECORD` y `REMINDER`.
- Tipos iniciales soportados: `TEXT`, `NUMBER`, `BOOLEAN`, `DATE` y `SELECT`.
- API CRUD de definiciones agregada en `/custom-fields/definitions`.
- API de valores por entidad agregada en `/custom-fields/values/:entityType/:entityId`.
- Validaciones agregadas para formato seguro de `key`, opciones obligatorias en `SELECT`, existencia del registro destino y valor compatible con el tipo del campo.
- Crear, editar y borrar definiciones requiere rol `ADMIN` cuando `AUTH_ENABLED=1`; leer y guardar valores requiere usuario autenticado.
- Borrar una definicion sin valores hace borrado fisico; si ya tiene valores se desactiva con `active=false`.
- Auditoria agregada con `SystemEvent` para definiciones y valores sin guardar valores personalizados completos en metadata.
- Swagger documenta rutas, enums y respuestas.
- No se implemento frontend, reportes ni formularios visuales.

## Hito 8: historial visible de actividad

Estado: completado.

Objetivo: crear una base reusable de historial visible para usuario final, separada de la auditoria tecnica interna.

- Modelo Prisma `ActivityLog` agregado para eventos visibles por entidad.
- Enum `ActivityLogEntityType` agregado con `TUTOR`, `PET`, `APPOINTMENT`, `SERVICE`, `CLINICAL_RECORD`, `REMINDER` y `CUSTOM_FIELD`.
- `ActivityLog` guarda `entityType`, `entityId`, `actorUserId` opcional, `action`, `title`, `description`, `metadata` segura y `createdAt`.
- Endpoint `GET /activity/:entityType/:entityId` agregado y documentado en Swagger.
- Con `AUTH_ENABLED=1`, `/activity` requiere JWT como las demas rutas de negocio.
- Los CRUDs principales registran actividad visible para creacion, actualizacion y eliminacion.
- Los cambios de campos personalizados registran actividad visible sin guardar valores completos en metadata.
- Las fichas clinicas registran actividad visible sin guardar notas, diagnostico ni tratamiento en metadata.
- `SystemEvent` se mantiene separado para auditoria tecnica, seguridad y trazabilidad interna.
- No se implemento frontend.

## Hito 9: frontend base profesional

Estado: completado.

Objetivo: crear una base frontend usable, sobria y conectada al backend real.

- App React + Vite + TypeScript creada en `frontend/`.
- React Router agregado con ruta publica de login y ruta protegida.
- TanStack Query agregado para consultas remotas.
- React Hook Form + Zod agregado para validar login.
- `fetch` encapsulado para consumir el envelope comun de la API.
- Login real contra `POST /auth/login`.
- Token JWT guardado de forma simple en `localStorage` para MVP.
- Layout principal con navegacion lateral, topbar y responsive basico.
- Dashboard inicial con estado de `GET /health`, `GET /business-settings` y usuario autenticado.
- Logout conectado contra `POST /auth/logout`.
- Manejo basico de 401/403: redireccion a login cuando la sesion ya no es valida y mensaje visible si falta permiso.
- No se implemento CRUD completo de tutores, mascotas, citas, campos personalizados, reportes, inventario ni pagos.

## Hito 10: pantallas operativas iniciales

Estado: completado.

Objetivo: agregar las primeras pantallas de trabajo sobre la base frontend.

- Navegacion real agregada para Dashboard, Tutores, Mascotas y Citas.
- Ruta `/tutors` agregada con listado real, busqueda backend, crear, editar y eliminar tutores.
- Ruta `/pets` agregada con listado real, busqueda backend, crear, editar y eliminar mascotas.
- Ruta `/appointments` agregada con agenda/listado real, crear, editar y eliminar citas.
- Estados de carga, vacio y error por pantalla.
- Manejo de `401` limpiando sesion y volviendo a login.
- Mensajes entendibles para `403` por permisos y `409` por reglas de negocio.
- Formularios MVP con React Hook Form + Zod, sin campos personalizados visuales todavia.
- Tablas y formularios sobrios, responsive basico y botones con `lucide-react`.

## Hito 10.5: pulido visual profesional

Estado: completado.

Objetivo: mejorar la calidad visual del frontend antes de agregar nuevas funcionalidades.

- Login pulido con tono de panel operativo demo.
- Layout principal refinado con sidebar mas clara, topbar con rol y logout en espanol.
- Dashboard convertido en panel operativo mas demo-ready.
- Tablas/listados mejorados con conteos, jerarquia visual, filas mas legibles y acciones compactas.
- Formularios y dialogos refinados con mejor espaciado, cabeceras sobrias y estados de error consistentes.
- Botones, inputs, badges, estados de carga, vacio y error alineados en CSS propio.
- Responsive basico revisado en vista movil con menu lateral.
- Capturas guardadas en `docs/screenshots/` para login, dashboard y menu movil.
- No se cambiaron endpoints, backend, permisos ni CRUDs disponibles.
- No se instalaron librerias visuales nuevas.

## Hito 10.6: transiciones y microinteracciones UI

Estado: completado.

Objetivo: mejorar la suavidad percibida del frontend sin cambiar logica de negocio.

- Tokens CSS de duracion y easing agregados para transiciones sobrias entre 140ms y 220ms.
- Entrada de pantallas principales suavizada con animacion corta.
- Modales de formularios y confirmaciones con entrada/salida de superficie y overlay.
- Menu movil con panel y backdrop animados, cierre con Escape y control de foco del backdrop cerrado.
- Mensajes de error, estados vacios/carga, tablas, botones, inputs, badges y chips con microinteracciones discretas.
- Respeto por `prefers-reduced-motion` para reducir animaciones y transiciones.
- No se cambiaron endpoints, backend, permisos ni logica CRUD.
- No se agregaron librerias nuevas.

## Hito 10.7: ajuste fino de suavidad UI

Estado: completado.

Objetivo: hacer mas perceptible la suavidad del frontend sin cambiar logica de negocio.

- Duraciones y easing de transiciones ajustados.
- Cambios de pantalla principales mas visibles y sobrios.
- Titulo activo de topbar con entrada breve por ruta.
- Favicon SVG estatico agregado para evitar error visual de consola.
- No se cambiaron endpoints, backend ni CRUDs disponibles.

## Hito 11: agenda visual interna de citas

Estado: completado.

Objetivo: convertir la administracion de citas en una agenda visual tipo calendario, manteniendo la tabla/formulario como apoyo.

- FullCalendar agregado al frontend con vistas Mes, Semana y Dia.
- `/appointments` ahora alterna entre calendario y lista/tabla.
- Citas existentes se muestran como eventos con mascota, motivo, hora y estado.
- Colores por estado: `SCHEDULED`, `CONFIRMED`, `COMPLETED`, `CANCELLED` y `NO_SHOW`.
- Click en horario abre formulario de nueva cita con hora precargada.
- Click en evento abre formulario de edicion.
- Drag and drop mueve citas llamando `PATCH /appointments/:id`.
- Resize cambia duracion llamando `PATCH /appointments/:id`.
- Si el backend responde conflicto, el calendario revierte el cambio visual y muestra un error entendible.
- `GET /appointments` mantiene compatibilidad sin filtros y acepta `from`/`to` para rangos de calendario.
- Responsive basico agregado para agenda, con scroll horizontal interno en grilla semanal cuando el ancho es pequeno.
- No se implemento Google Calendar, OAuth, webhooks, agenda por profesional ni notificaciones externas.

## Hito 12: configuracion editable del negocio

Estado: completado.

Objetivo: convertir la configuracion del negocio en una pantalla editable sin mezclarla con variables tecnicas `.env`.

- `PATCH /business-settings` agregado para actualizar la fila singleton `default`.
- DTOs agregados para validar nombre del negocio, contacto, moneda, zona horaria, colores basicos, labels, flags de modulos y flags de seguridad del negocio.
- Edicion protegida por rol `ADMIN` cuando `AUTH_ENABLED=1`; `GET /business-settings` se mantiene protegido para usuarios autenticados.
- Auditoria agregada con `SystemEvent` para `business_settings.updated`, incluyendo actor, contexto de request y campos cambiados.
- Pantalla `/settings` agregada al frontend con formulario real conectado al backend.
- Mensajes claros agregados para sesion expirada, permiso insuficiente y validacion.
- No se implemento subida real de logo, multiempresa ni cambios en `.env`.

## Hito 13: demo vendible

Estado: en progreso.

Objetivo: dejar el proyecto presentable para portafolio.

- Campos personalizados en frontend completado como primer bloque visual:
  - Cliente API frontend agregado para definiciones y valores de `/custom-fields`.
  - `/custom-fields` lista definiciones y permite a `ADMIN` crear, editar y activar/desactivar campos personalizados.
  - La administracion respeta tipos `TEXT`, `NUMBER`, `BOOLEAN`, `DATE` y `SELECT`.
  - Usuarios `STAFF` ven la seccion sin permisos de administracion.
  - `/pets` muestra resumen de valores personalizados por mascota.
  - `/pets` permite editar valores personalizados de una mascota desde un modal generico.
  - `CustomFieldValuesSummary` y `CustomFieldValuesEditor` se reutilizan en Tutores, Mascotas, Citas, Servicios, Fichas clinicas y Recordatorios.
  - Citas permite editar valores personalizados desde la tabla y desde el formulario abierto por un evento del calendario.

Pendiente para cerrar la demo vendible:

- Datos demo.
- README completo.
- Documentacion exportable a PDF/Word desde Markdown.
- Capturas.
- Deploy simple.
- Texto comercial para portafolio/LinkedIn.

## Hito 14: archivos adjuntos y foto principal de mascota

Estado: completado.

Objetivo: crear una base reusable de archivos adjuntos y usarla primero para foto principal opcional de mascota.

- Modelo Prisma `Attachment` agregado con `entityType`, `entityId`, `category`, `fileName`, `mimeType`, `sizeBytes`, `storageKey`, `isPrimary` y `createdAt`.
- Enums `AttachmentEntityType` y `AttachmentCategory` agregados para evitar entidades/categorias libres.
- Entidades preparadas para adjuntos: tutores, mascotas, citas, servicios, fichas clinicas, recordatorios y futuros modulos de recetas, consentimientos, examenes y documentos.
- Archivos locales guardados en `backend/uploads/`, carpeta ignorada por Git.
- La API no guarda bytes ni base64 en `Pet`; las respuestas de mascota exponen `primaryPhoto` como metadata y `fileUrl` seguro.
- Endpoints protegidos agregados para listar adjuntos por entidad, subir adjunto, subir foto principal de mascota, marcar adjunto como principal, obtener archivo y eliminar adjunto.
- La foto principal de mascota acepta JPEG, PNG y WebP hasta 5 MB.
- `storageKey` se genera server-side para evitar path traversal y no exponer rutas internas del servidor.
- Auditoria `SystemEvent` y actividad visible `ActivityLog` agregadas para cambios de adjuntos cuando corresponden a entidades visibles.
- `/pets` muestra foto principal opcional con fallback sobrio y permite subir, cambiar o eliminar la foto desde el formulario de edicion.
- No se implemento cloud storage, recetas PDF ni carrusel multimedia completo.

## Hito 15: pantallas operativas complementarias

Estado: completado.

Objetivo: exponer los CRUD complementarios existentes desde pantallas frontend operativas y consistentes.

- Navegacion agregada para Servicios, Fichas clinicas y Recordatorios usando labels de `BusinessSettings`.
- `/services` permite listar, crear, editar y eliminar servicios; muestra nombre, duracion, precio, estado y valores personalizados.
- `/clinical-records` permite listar, crear, editar y eliminar fichas; muestra mascota, autor y fechas sin exponer notas, diagnostico ni tratamiento en la tabla.
- `/reminders` permite listar, crear, editar y eliminar recordatorios; muestra fecha, estado, mascota y cita asociada.
- Estados `PENDING`, `DONE` y `CANCELLED` editables desde Recordatorios.
- `CustomFieldValuesEditor` y `CustomFieldValuesSummary` reutilizados para `SERVICE`, `CLINICAL_RECORD` y `REMINDER`.
- Mensajes visibles para validacion, `401`, `403`, `404` y `409`.
- No se modifico Prisma ni se crearon migraciones.

## Hito 16: historial visible de actividad en frontend

Estado: completado.

Objetivo: exponer el `ActivityLog` existente como historial visible, entendible y seguro para usuario final.

- Componente reusable `ActivityTimeline` agregado con estados de carga, vacio y error.
- Timeline disponible desde Tutores, Mascotas, Citas, Servicios, Fichas clinicas y Recordatorios.
- Citas permite abrir historial desde la tabla y desde la edicion de un evento del calendario.
- Cada actividad muestra accion entendible, descripcion opcional, fecha/hora y usuario responsable cuando esta disponible.
- Metadata visual limitada por allowlist y traducida a lenguaje de usuario.
- Labels configurables de `BusinessSettings` respetados en triggers, titulos y contenido visible.
- Manejo de `401` reutiliza el cierre de sesion y redireccion a login.
- Responsive movil y transiciones alineados con el diseno existente.
- `/activity` incluye nombre publico del actor; no se modifico Prisma ni se crearon migraciones.

## Hito 17: galeria multimedia reusable

Estado: completado.

Objetivo: convertir `Attachment` en una galeria multimedia reusable y usar Mascotas como primera integracion completa.

- Componente frontend reusable `AttachmentGallery` agregado para cualquier `AttachmentEntityType`.
- Mascotas muestra foto principal destacada, miniaturas, lightbox/carrusel, navegacion con teclado, subida, cambio de principal y borrado con confirmacion.
- Archivos no visuales se muestran como documentos con nombre, categoria, tamano y descarga autenticada.
- Backend ampliado de forma compatible para aceptar JPEG, PNG, WebP y PDF hasta 5 MB, validando firma binaria y MIME; las imagenes se decodifican completamente con Sharp y tienen limite de 40 megapixeles.
- Categoria `PHOTO` y accion principal limitadas a imagenes visuales.
- Estados de carga, vacio y error, responsive movil, tooltips y `prefers-reduced-motion` respetados.
- JWT, permisos, storage local seguro y auditoria sin contenido de archivo se mantienen.
- Base preparada para integrar la galeria en Tutores, Citas, Fichas clinicas, Servicios, Recordatorios y documentos futuros.
- No se modifico Prisma ni se crearon migraciones.

## Hito 18: campos personalizados completos

Estado: completado.

Objetivo: cerrar la integracion visual reusable de campos personalizados en las seis entidades actualmente soportadas.

- Tutores muestra resumen compacto de valores personalizados y permite editarlos desde un modal generico.
- Citas muestra resumen compacto en lista/tabla y permite editar valores desde la tabla o desde el formulario abierto por FullCalendar.
- Se mantienen los componentes genericos `CustomFieldValuesSummary` y `CustomFieldValuesEditor`; no se crearon formularios por entidad.
- Tipos `TEXT`, `NUMBER`, `BOOLEAN`, `DATE` y `SELECT`, requeridos, campos activos/inactivos, orden y valores vacios verificados.
- Resumen limitado a tres valores mas contador `+N` para evitar saturar tablas.
- JWT, permisos, validaciones y manejo de `401`, `403` y errores de campos personalizados se mantienen.
- `SystemEvent`, `ActivityLog` y logs tecnicos verificados sin valores personalizados completos.
- Responsive movil y flujo desde calendario verificados.
- No se modifico Prisma, no se crearon migraciones y no se agregaron dependencias.

## Hito 19: plantillas y documentos PDF reusables

Estado: completado.

Objetivo: crear una base reusable de plantillas estructuradas y documentos PDF inmutables, usando receta veterinaria como primer caso.

- Modelos `DocumentTemplate` y `GeneratedDocument` agregados con tipos iniciales `PRESCRIPTION`, `CONSENT`, `REPORT`, `INSTRUCTIONS` y `OTHER`.
- Plantillas activas/inactivas con definicion JSON estructurada, secciones cerradas y variables por allowlist.
- Snapshot inmutable guardado al generar; no existe endpoint para editar un documento generado.
- PDF server-side real generado con PDFKit, branding de negocio y fondo JPEG/PNG seguro, decodificado y opcional.
- PDF generado y fondo de plantilla guardados mediante `Attachment`, sin exponer `storageKey`.
- CRUD administrativo de plantillas y fondo requiere `ADMIN`; generar, listar, consultar metadata y descargar requiere usuario autenticado.
- Receta veterinaria funcional asociada a mascota y opcionalmente a ficha clinica.
- Auditoria y actividad registran IDs, tipo, estado, banderas y conteos seguros; no guardan medicamentos, indicaciones, observaciones ni snapshot.
- Frontend `/documents` agregado con formulario estructurado, selector de plantilla, listado, descarga y accion desde Mascotas.
- Fuera de alcance mantenido: editor visual, firma electronica, envio externo, cloud storage y PDFs tributarios.

## Hito 20.1: QA integral y regresion automatizada

Estado: completado.

Objetivo: comprobar de forma repetible que los hitos existentes funcionan juntos y entregar una matriz de pruebas manuales entendible.

- Suite automatizada de regresion con 46 casos funcionales sobre API, Auth, roles, CRUD, configuracion, modulos, campos personalizados, adjuntos, documentos, actividad y auditoria.
- Suite de seguridad de configuracion con 5 casos para validar requisitos de produccion y modo demo.
- Comando integral `npm.cmd run test:qa` para backend, Prisma, frontend y suites automatizadas.
- QA visual manual en las diez rutas principales, desktop y movil.
- Excel `docs/VetLite_QA_Test_Cases.xlsx` con 80 casos manuales, resultados esperados, comentarios, evidencia y riesgos conocidos.
- Limpieza automatica de usuarios, datos, archivos y eventos temporales de QA.
- Sin fallos funcionales bloqueantes detectados al cierre.
- Riesgos pendientes documentados: dependencias transitivas, bundle frontend grande, rate limit en memoria, almacenamiento local y falta de automatizacion E2E completa del navegador.

## Hito 20.2: resiliencia y estados esenciales de aplicacion

Estado: completado.

Objetivo: definir y aplicar comportamientos profesionales cuando la navegacion,
la sesion, la configuracion o la interfaz no siguen el camino feliz.

- Pagina 404 frontend agregada; ya no existe redireccion silenciosa al panel.
- Error boundary global agregado para evitar pantallas blancas ante errores inesperados.
- Errores de conexion con la API normalizados como `API_UNAVAILABLE`.
- Banner global de servicio no disponible con accion Reintentar y recuperacion de consultas activas.
- Sesion vencida centralizada: limpia sesion y explica el motivo en Login.
- Advertencia reusable de cambios sin guardar para navegacion, logout, recarga y cierre de modales.
- Navegacion accesible con skip link y titulos de navegador por ruta.
- Mensaje `noscript` para explicar que el panel necesita JavaScript.
- Componente seguro preparado para futuros enlaces externos HTTP/HTTPS.
- Flags de Agenda, Campos personalizados y Documentos aplicados en frontend y backend.
- Endpoint de modulo desactivado responde `409 BUSINESS_MODULE_DISABLED`.
- Nueva regresion `SET-005` agregada; suite integral queda en `46/46`.
- Estandares documentados en `docs/WEB_APPLICATION_STANDARDS.md`.
- Operacion offline, PWA y sincronizacion quedan fuera de alcance.

## Hito 21: arquitectura operativa reusable

Estado: completado como fundacion.

Objetivo: separar claramente plataforma tecnica, datos maestros, trabajo
diario y administracion antes de construir Consultas, Cotizaciones,
Inventario y Pagos.

- Mapa maestro agregado en `docs/OPERATIONAL_ARCHITECTURE.md`.
- `WorkSession` definido como futuro nucleo reusable de una atencion real,
  separado de Cita y Ficha clinica.
- Flujo de Cotizaciones acotado para evitar construir Consultas, Inventario,
  stock reservado, pagos y permisos finos en un solo hito.
- Menu frontend movido a un registro TypeScript tipado y declarativo.
- Navegacion existente agrupada en Trabajo diario, Gestion y Administracion.
- Labels, flags de modulo y roles quedan contemplados por el registro.
- Seguridad se mantiene en backend; ocultar un menu no concede ni revoca
  permisos.
- No se muestran funcionalidades futuras que todavia no existen.

## Hito 22: consultas / WorkSession

Estado: en progreso; Hitos 22.1, 22.1.1, 22.2A, 22.2B, 22.2C, 22.3A, 22.3B, 22.4, 22.5 y 22.5B completados.

Objetivo: construir el flujo que representa una atencion real y conecta los
registros que hoy existen separados.

- Estados controlados para iniciar, atender, completar o cancelar.
- Relacion opcional con Cita y relacion requerida con la entidad atendida.
- Espacio de trabajo para historial, servicios, ficha clinica, documentos,
  adjuntos y seguimiento.
- Acciones visibles de Nueva atencion y Atenciones en curso.

### Hito 22.1: modelo reusable de consultas

- Modelo `WorkSession` agregado como atencion real, separado de `Appointment`
  y `ClinicalRecord`.
- Cita opcional y relaciones obligatorias con mascota, tutor responsable y
  profesional.
- Snapshots explicitos de identidad y contacto para conservar historia.
- Estados iniciales `IN_PROGRESS`, `COMPLETED` y `CANCELLED`, con tiempos
  reales y checks de consistencia.
- Sesiones completadas protegidas en PostgreSQL contra borrado fisico y cambio
  a otro estado.
- Relaciones preparadas para fichas clinicas, servicios, documentos, adjuntos,
  actividad y recordatorios.
- Sin API, seed nuevo, frontend, cotizaciones, inventario ni pagos.

### Hito 22.1.1: snapshot de servicios realizados

- `WorkSessionService` conserva relacion con `WorkSession` y `Service`.
- Nombre, descripcion opcional y precio unitario opcional se copian como
  snapshot historico del servicio realizado.
- Cantidad decimal positiva permite representar repeticiones o unidades
  reutilizables sin duplicar el mismo servicio dentro de una consulta.
- Checks PostgreSQL rechazan cantidad cero/negativa y precio historico
  negativo.
- No se guardan subtotales ni totales y no se implementan ventas, pagos,
  inventario, movimientos de stock, API ni frontend.

### Hito 22.2A: inicio y consulta backend de atenciones

- Endpoints protegidos agregados para iniciar atencion directa, iniciar desde
  cita, listar y consultar detalle.
- Tutor y snapshots siempre derivados desde mascota, tutor y profesional en
  backend; DTOs cerrados rechazan valores arbitrarios del cliente.
- Profesional por defecto tomado del JWT; `ADMIN` puede asignar otro usuario
  activo y `STAFF` solo puede asignarse a si mismo.
- Citas `SCHEDULED` y `CONFIRMED` pueden originar una sola `WorkSession`; no se
  cambia todavia el estado de la cita.
- Listado con filtros por estado, mascota, tutor, profesional y rango de inicio,
  ordenando atenciones `IN_PROGRESS` primero.
- Detalle con relaciones publicas seleccionadas, snapshots, servicios seguros,
  conteos y cantidades Decimal serializadas como string.
- `SystemEvent` y `ActivityLog` agregados para inicio directo y desde cita con
  metadata limitada a IDs, estado, timestamps, flags y conteos.
- Regresion ampliada a `55/55` casos funcionales.
- Sin actualizar atencion, agregar/quitar servicios, cancelar, completar,
  historial medico, frontend, cotizaciones, inventario ni pagos.

### Hito 22.2B: servicios realizados durante la atencion

- Endpoints protegidos agregados para agregar servicios realizados, actualizar
  su cantidad y quitarlos de una `WorkSession` en curso.
- `ADMIN` administra cualquier atencion `IN_PROGRESS`; `STAFF` solo administra
  atenciones donde es el profesional asignado.
- Al agregar se acepta solo `serviceId` activo y cantidad decimal positiva;
  nombre, descripcion y precio unitario se copian exclusivamente desde
  `Service`.
- Un servicio aparece una sola vez por atencion; las repeticiones se cambian
  mediante `quantity`.
- Actualizar cantidad conserva snapshots y eliminar la asociacion no modifica
  el catalogo `Service`.
- No se guardan subtotales ni totales y no se realizan movimientos de stock.
- Auditoria `work_session.service_added`,
  `work_session.service_quantity_updated` y `work_session.service_removed`
  limitada a IDs, cantidad, estado y flags seguros.
- Regresion ampliada a `64/64` casos funcionales.
- Sin modificar Prisma ni crear migraciones; sin frontend, cierre, cancelacion,
  cotizaciones, pagos ni stock.

### Hito 22.2C: cancelacion controlada de atenciones

- `POST /work-sessions/:id/cancel` agregado para cancelar solamente una
  `WorkSession` `IN_PROGRESS`.
- Motivo obligatorio, recortado y limitado a 500 caracteres; estado,
  `closedAt`, actor y snapshots no se aceptan desde frontend.
- `ADMIN` cancela cualquier atencion en curso; `STAFF` solo cuando es el
  profesional asignado.
- `cancelledById`, `cancelledByNameSnapshot` y `closedAt` se derivan en backend.
- Resumen expone solo `hasCancellationReason`; detalle autenticado puede mostrar
  motivo y actor historico.
- Migraciones incrementales agregan campos, relacion opcional con `User`,
  checks PostgreSQL, proteccion terminal contra borrado fisico/cambio de estado
  y bloqueo de mutaciones de servicios despues del cierre.
- Cancelar conserva cita, servicios, fichas, recordatorios, adjuntos y
  documentos relacionados.
- Auditoria `work_session.cancelled` limitada a IDs, estado anterior/nuevo,
  `closedAt`, presencia de motivo y actor, sin copiar el motivo completo.
- Regresion ampliada a `74/74` casos funcionales.
- Sin completar atencion, historial medico ni frontend.

### Hito 22.3A: integridad del cierre clinico

- `ClinicalRecord.workSessionId` queda protegido como ficha clinica principal
  unica por `WorkSession`; las fichas independientes sin atencion siguen
  funcionando.
- El CRUD de fichas clinicas permite preparar o asociar una ficha solo mientras
  la `WorkSession` esta `IN_PROGRESS` y exige que pertenezca a la misma mascota.
- PostgreSQL rechaza pasar una `WorkSession` a `COMPLETED` si no existe una
  ficha clinica asociada a esa misma mascota.
- Las fichas clinicas vinculadas a atenciones terminales quedan bloqueadas
  contra actualizacion y borrado fisico por CRUD normal y por triggers de base
  de datos.
- Las atenciones `CANCELLED` no requieren ficha clinica para cerrar, pero una
  ficha ya vinculada a una atencion terminal se preserva como historia.
- Auditoria de fichas y atenciones mantiene solo IDs, flags, estados y campos
  cambiados; no guarda notas, diagnostico, tratamiento ni contenido clinico.
- Regresion ampliada para cubrir ficha independiente, asociacion en curso,
  mismatch de mascota, unicidad, completado sin ficha y bloqueo terminal.
- Sin implementar endpoint `complete`, frontend, ventas, pagos, inventario ni
  caja.

### Hito 22.3B: completar atencion y generar ficha clinica

- `POST /work-sessions/:id/complete` agregado para completar solamente una
  `WorkSession` `IN_PROGRESS`.
- `ADMIN` puede completar cualquier atencion; `STAFF` solo puede completar
  atenciones donde es el profesional asignado.
- El cliente no envia estado, actor ni `closedAt`; el backend deriva actor,
  fecha de cierre y relaciones.
- El cierre se ejecuta en transaccion Prisma: crea una ficha clinica principal,
  asocia una ficha independiente existente o usa la ficha ya vinculada antes
  de cambiar la atencion a `COMPLETED`.
- Si la atencion viene desde una cita `SCHEDULED` o `CONFIRMED`, la cita queda
  `COMPLETED` en la misma transaccion.
- La respuesta de WorkSession expone `clinicalRecordId` y conteos seguros, sin
  notas, diagnostico ni tratamiento.
- Las fichas clinicas vinculadas quedan protegidas despues del cierre por el
  CRUD normal y por los triggers existentes.
- Auditoria `work_session.completed` y actividad visible agregadas con IDs,
  estados, `closedAt`, flags de ficha/cita y actor, sin contenido clinico.
- Regresion ampliada a `83/83` casos funcionales.
- Sin frontend, inventario, ventas, pagos, caja ni migracion nueva.

### Hito 22.4: pantalla operativa de atenciones

- Ruta frontend `/work-sessions` agregada como workspace maestro-detalle para
  operar atenciones sin depender de Swagger.
- Navegacion agrega Atenciones dentro de Trabajo diario.
- La pantalla permite filtrar por estado, abrir detalle, distinguir atencion
  directa o desde cita, ver mascota, tutor, profesional, fechas, servicios,
  ficha clinica asociada e historial visible.
- Crear atencion directa usa la mascota seleccionada y el profesional
  autenticado por defecto porque todavia no existia API de usuarios para
  seleccionar profesionales.
- Crear atencion desde cita queda disponible desde la nueva pantalla y como
  accion simple en la lista de Citas para citas `SCHEDULED` o `CONFIRMED`.
- Servicios realizados se pueden agregar, editar en cantidad y eliminar solo
  mientras la atencion esta `IN_PROGRESS`.
- Completar atencion envia notas, diagnostico y tratamiento al endpoint de
  cierre clinico, muestra el estado `COMPLETED` y bloquea acciones posteriores.
- Cancelar atencion exige motivo, muestra `CANCELLED` y bloquea acciones
  posteriores.
- Mensajes de `401`, `403`, `400` y `409` fueron ampliados para errores de
  WorkSessions.
- No se modifico Prisma, no se crearon migraciones y no se agregaron
  dependencias.

### Hito 22.4 QA: validacion pantalla operativa de atenciones

- QA end-to-end ejecutado sobre navegador local con backend en puerto temporal
  `3100` y frontend en `5174`.
- Flujo admin validado: login, pantalla Atenciones, atencion directa,
  detalle, agregar/editar/eliminar servicio, completar con ficha clinica,
  bloqueo posterior visual y por API.
- Flujo de cancelacion validado: nueva atencion directa, motivo obligatorio,
  estado `CANCELLED` y bloqueo posterior visual y por API.
- Flujo desde Citas validado: accion `Iniciar atencion` desde lista de citas,
  WorkSession vinculada a la cita y cita marcada `COMPLETED` al completar la
  atencion.
- Privacidad revisada: respuestas, auditoria y ActivityLog de WorkSession no
  expusieron notas, diagnostico, tratamiento, `passwordHash`, `storageKey`,
  JWT plano ni secretos.
- Responsive aproximado `390x760` sin overflow horizontal y consola del
  navegador sin warnings ni errores.
- Verificaciones automatizadas: backend lint/build/db check, regresion
  `83/83`, QA integral `83/83` + config safety `5/5`, frontend lint/build.
- No se modifico codigo funcional, no se modifico Prisma, no se crearon
  migraciones, no se instalaron dependencias y no se hizo commit.

### Hito 22.5: usuarios y profesionales

- Modulo backend `/users` agregado para listar usuarios, consultar detalle,
  crear usuarios y editar nombre, rol y estado activo.
- Administracion de usuarios protegida por rol `ADMIN`; `STAFF` queda
  bloqueado por `AUTH_ROLE_DENIED`.
- `GET /users/professionals` disponible para `ADMIN` y `STAFF`, devolviendo
  solo usuarios activos seleccionables.
- Las respuestas publicas de usuarios usan select explicito y no exponen
  `passwordHash`.
- Creacion de usuarios usa `temporaryPassword` obligatoria, hasheada con
  Argon2id; la clave temporal no se devuelve ni se registra en auditoria.
- Auditoria segura agregada para `user.created`, `user.updated`,
  `user.deactivated` y `user.activated`.
- Auth existente ya impide login/JWT de usuarios inactivos.
- Pantalla `/users` agregada como Equipo para `ADMIN`, con listado, filtros,
  creacion y edicion de nombre, rol y estado.
- Atenciones directas y desde cita ahora pueden seleccionar un profesional
  activo; si no se selecciona, se conserva el fallback backend al usuario
  autenticado.
- Citas queda sin selector propio de profesional porque el modelo actual de
  `Appointment` solo tiene `createdById`; se documenta como pendiente si se
  disena una asignacion de profesional en agenda.
- Sin migraciones, sin roles nuevos y sin invitaciones por email.
- Regresion ampliada con casos `USR-001` a `USR-006`; suite esperada:
  `89/89` casos funcionales y `5/5` reglas de configuracion segura.

### Hito 22.5B: hardening de usuarios administradores

- Backend impide desactivar o degradar al ultimo `ADMIN` activo con
  `USER_LAST_ACTIVE_ADMIN_REQUIRED`.
- Backend impide que un `ADMIN` se desactive a si mismo desde `/users` con
  `USER_SELF_DEACTIVATION_BLOCKED`.
- Backend impide que un `ADMIN` cambie su propio rol desde `/users` con
  `USER_SELF_ROLE_CHANGE_BLOCKED`.
- Un `ADMIN` puede editar su propio nombre sin cambiar rol ni estado.
- Activar/desactivar `STAFF`, promover `STAFF` a `ADMIN` y degradar/desactivar
  otro `ADMIN` siguen permitidos cuando queda al menos otro `ADMIN` activo.
- Los bloqueos por reglas administrativas registran evento `SECURITY`
  `user.admin_rule_blocked` con metadata segura, sin passwords, hashes ni
  secretos.
- La pantalla Equipo bloquea visualmente rol/estado del usuario actual cuando
  puede detectarlo y traduce los errores del backend a mensajes claros.
- Sin migraciones, sin roles nuevos, sin permisos granulares y sin invitaciones.
- Regresion ampliada con casos `USR-007` a `USR-009`; suite esperada:
  `92/92` casos funcionales y `5/5` reglas de configuracion segura.

## Hito 23: cotizaciones y cotizacion rapida

Estado: en progreso; Hitos 23.0, 23.1 y 23.2 completados.

Objetivo: agregar una capa comercial reusable que permita crear cotizaciones
formales y rapidas sin depender todavia de inventario, ventas, pagos ni caja.

### Hito 23.0: diseno tecnico de cotizaciones

- Documento central agregado en `docs/QUOTATION_MODEL.md`.
- Decision confirmada: Cotizacion rapida y Cotizacion formal crean la misma
  entidad propuesta `Quote`; `creationMode=QUICK|STANDARD` solo describe el
  origen de experiencia.
- Entidades propuestas: `Quote`, `QuoteItem`, `QuoteStatus`,
  `QuoteCreationMode` y `QuoteItemType`.
- Estados propuestos: `DRAFT`, `SENT`, `ACCEPTED`, `REJECTED`, `EXPIRED`,
  `CONVERTED` y `CANCELLED`, con transiciones explicitas.
- Items iniciales: `SERVICE` y `MANUAL`; `PRODUCT` queda reservado para cuando
  exista catalogo/inventario.
- Totales y snapshots quedan bajo responsabilidad del backend; cotizaciones
  antiguas no dependen del precio actual de `Service`.
- Relacion opcional con tutor, mascota y `WorkSession`; una cotizacion puede
  existir independiente.
- PDF de cotizacion recomendado como documento no tributario usando la base de
  `GeneratedDocument`/`Attachment`, pero sin implementar en este hito.
- Auditoria segura definida para creacion rapida, cambios, impresion y
  transiciones, sin guardar contenido comercial completo en `SystemEvent`.
- Fuera del MVP: inventario, rebaja/reserva de stock, ventas, pagos, caja,
  SII, email/WhatsApp y revisiones avanzadas.

### Hito 23.1: MVP backend y frontend sin PDF

- Migracion Prisma `20260619120000_add_quotes` agregada y aplicada para
  `Quote`, `QuoteItem`, `QuoteStatus`, `QuoteCreationMode` y `QuoteItemType`.
- `QuoteItemType.PRODUCT` queda reservado en enum, pero el backend MVP solo
  acepta `SERVICE` y `MANUAL`.
- `QuotesModule` agregado con listado, detalle, creacion estandar, creacion
  rapida, edicion de `DRAFT` y transiciones `send`, `accept`, `reject` y
  `cancel`.
- Totales, subtotales y totales de linea se calculan exclusivamente en backend
  usando snapshots de items.
- Numeracion MVP documentada como `Q-YYYYMMDD-XXXXXX`, generada en backend y
  protegida por indice unico.
- Auditoria `SystemEvent` y `ActivityLog` agregada con metadata segura, sin
  descripciones completas, notas, terminos, pagos ni contenido clinico.
- Pantalla `/quotes` agregada con listado, detalle, cotizacion rapida, formal,
  items de servicio/manual y acciones por estado.
- Fuera de alcance respetado: PDF, productos funcionales, inventario, ventas,
  pagos, caja, email/WhatsApp, impuestos y SII.

### Hito 23.2: PDF no tributario de cotizaciones

- PDF no tributario de cotizaciones completado con `POST /quotes/:id/documents`
  y `GET /quotes/:id/documents`.
- `GeneratedDocument` ahora permite documentos sin plantilla editable, mientras
  conserva snapshot inmutable, metadata y descarga protegida mediante
  `/documents/:id/file`.
- `DocumentEntityType.QUOTE` agregado para asociar documentos generados a
  cotizaciones.
- El PDF se renderiza server-side con PDFKit desde snapshots guardados de
  `Quote` y `QuoteItem`, sin recalcular desde `Service`.
- El PDF incluye la leyenda visible:
  `Cotizacion no tributaria. No valida como boleta, factura ni comprobante de pago.`
- La pantalla `/quotes` permite generar, listar y descargar PDFs desde el
  detalle de la cotizacion.
- Auditoria `quote.document_generated` y actividad visible agregadas con
  metadata segura.
- Se mantiene fuera ventas, pagos, caja, inventario, documentos tributarios,
  SII, email/WhatsApp y firma digital.

## Hito 24: productos e inventario simple

Estado: completado en su bloque inicial; Hitos 24.0, 24.1, 24.2 y 24.3 completados.

Objetivo: agregar catalogo de productos e inventario simple sin mezclarlo aun
con ventas, pagos, caja, cotizaciones ni consumo de atenciones.

### Hito 24.0: diseno tecnico de productos e inventario

- Documento central agregado en `docs/INVENTORY_MODEL.md`.
- Decision confirmada: `Product.currentStock` puede guardarse denormalizado por
  rendimiento, pero solo debe cambiar en una transaccion backend que cree un
  `InventoryMovement`.
- El formulario normal de producto no edita stock.
- Entidades propuestas: `Product`, `ProductCategory`, `Supplier` opcional e
  `InventoryMovement`.
- Enums propuestos: unidad de medida, tipo de movimiento, motivo y origen del
  movimiento.
- MVP de ajuste definido por stock fisico final; el backend calcula
  `quantityDelta`.
- Codigo de barra definido como identificador local compatible con lector USB
  tipo teclado, sin depender de API externa.
- Cotizaciones, PDF de cotizacion y WorkSessions no mueven stock en este hito.
- Ventas deben rebajar stock al confirmar venta o consumo, no al pagar; esta
  regla queda implementada para ventas base desde Hito 26.1.
- Fuera de alcance del MVP: lotes, vencimientos, multi-bodega, FIFO/promedio,
  reservas, productos en Quote, ventas, pagos, caja e integraciones externas.

### Hito 24.1: modelo y backend base

- Migracion Prisma `20260620170000_add_products_inventory` agregada para
  productos, categorias, proveedores, movimientos y enums.
- Indices unicos parciales PostgreSQL agregados por SQL manual para
  `Product.barcode` e `Product.internalCode` solo en productos activos.
- Modulos backend `products` e `inventory` agregados con Swagger y DTOs
  cerrados.
- CRUD de catalogo implementado sin edicion directa de
  `Product.currentStock`.
- Endpoints transaccionales `POST /inventory/stock-in` y
  `POST /inventory/adjustments` implementados con aislamiento serializable y
  bloqueo de fila antes de calcular stock.
- Busqueda por nombre, marca, codigo interno y codigo de barra implementada.
- `ActivityLogEntityType.PRODUCT` agregado para historial visible de producto.
- Auditoria segura y regresion automatizada de reglas criticas agregadas.
- Se mantiene fuera frontend, ventas, pagos, caja, productos en cotizaciones,
  consumo desde WorkSessions, integraciones externas de barcode, lotes,
  vencimientos y multi-bodega.

### Hito 24.2: frontend operativo

- Ruta frontend `/products` agregada bajo el modulo `inventory`.
- Pantalla operativa de Productos con busqueda por nombre, marca, codigo
  interno o barcode, filtros por estado/categoria/proveedor y detalle
  maestro-detalle.
- Formulario de producto permite crear/editar datos de catalogo y muestra
  `currentStock` como solo lectura; el stock no se edita desde producto.
- Administracion basica de categorias y proveedores integrada en pestañas,
  con crear, editar y desactivar para `ADMIN`.
- Ingreso de stock conectado a `POST /inventory/stock-in`, con producto,
  cantidad, motivo, proveedor/documento/fecha/observacion opcionales y
  refresco del producto/historial.
- Ajuste de stock conectado a `POST /inventory/adjustments`, pidiendo stock
  fisico final, motivo obligatorio y metadata opcional.
- Historial por producto conectado a
  `GET /inventory/products/:productId/movements`, mostrando fecha, tipo,
  delta, stock anterior/nuevo, motivo e indicadores de proveedor/documento.
- Soporte MVP de barcode con input `Escanea o escribe el codigo`; si existe
  selecciona el producto y si no existe informa claramente sin API externa.
- UI distingue `ADMIN` y `STAFF`: STAFF puede listar/buscar/revisar, mientras
  las acciones administrativas quedan deshabilitadas y el backend conserva
  proteccion `403`.

### Hito 24.3: QA y alertas iniciales

- `GET /inventory/summary` agregado como resumen de solo lectura para `ADMIN` y
  `STAFF`.
- El resumen considera solo productos activos con `controlsStock=true`.
- Alertas incluidas: productos bajo stock (`currentStock <= minimumStock`),
  productos sin stock (`currentStock = 0`), stock negativo (`currentStock < 0`),
  ultimos movimientos y productos con mas ajustes recientes.
- Frontend `/products` muestra un bloque de alertas/resumen y permite navegar a
  producto o historial sin modificar stock.
- Dashboard muestra una card simple de inventario con bajo stock, sin stock y
  stock negativo.
- Regresion automatizada ampliada para permisos, exclusion de productos sin
  control de stock y refresco de alertas tras ingreso/ajuste.
- QA de cierre ejecutada sin agregar ventas, pagos, caja, compras completas ni
  API externa de barcode.

## Hito 25: conexion operacional entre consultas, cotizaciones e inventario

Estado: completado; Hitos 25.0, 25.1, 25.2 y 25.3 completados.

Objetivo: conectar atenciones, cotizaciones y productos sin mezclar todavia
ventas, pagos ni caja.

### Hito 25.0: diseno tecnico de conexion operacional

- Documento central agregado en `docs/OPERATIONAL_LINKS_MODEL.md`.
- Decision confirmada: cotizar productos no mueve stock, no reserva stock y el
  PDF de cotizacion tampoco mueve stock.
- `QuoteItemType.PRODUCT` queda como tipo funcional futuro; Hito 25.1 debe
  agregar `QuoteItem.productId?` y snapshots de nombre, codigo interno,
  barcode, unidad y precio antes de aceptarlo en DTOs.
- Decision confirmada: productos usados en atenciones no deben mezclarse con
  `WorkSessionService`; se propone `WorkSessionProduct` o nombre equivalente.
- `WorkSessionProduct` debe guardar `workSessionId`, `productId`, cantidad,
  snapshots historicos, motivo/uso opcional y relacion con movimiento de
  inventario cuando aplique.
- Recomendacion MVP: descontar stock al agregar un producto a una
  `WorkSession` `IN_PROGRESS`, generando movimiento idempotente con origen
  `WORK_SESSION` y tipo futuro `WORK_SESSION_USE` o equivalente.
- Corregir o anular un producto usado que ya movio stock debe crear movimiento
  reverso; no borrar el movimiento original.
- Ventas quedan como modulo separado; desde Hito 26.1 al confirmar venta
  mueven stock con `SALE_OUT`, no al registrar pago.
- Quedan fuera del MVP de conexion: ventas, pagos, caja, reservas, documentos
  tributarios, lotes, vencimientos, multi-bodega y costeo avanzado.

### Hito 25.1: productos en cotizaciones sin mover stock

- `QuoteItem.productId?` agregado con relacion opcional a `Product`.
- Snapshots de producto agregados: nombre, codigo interno opcional, barcode
  opcional y unidad; precio, cantidad y total siguen en los campos historicos
  existentes.
- DTOs de cotizacion aceptan `QuoteItemType.PRODUCT` solo con `productId`.
- Backend valida que el producto exista y este activo, copia precio desde
  catalogo, calcula totales y rechaza productos inexistentes/inactivos.
- Crear, editar, enviar, aceptar, rechazar, cancelar o generar PDF no crea
  `InventoryMovement`, no reserva stock y no cambia `Product.currentStock`.
- PDF no tributario renderiza productos desde snapshots guardados.
- Auditoria de cotizaciones registra IDs, tipos, cantidades y flags seguros,
  sin snapshots completos ni datos sensibles.
- Frontend `/quotes` permite agregar productos, buscar por nombre/codigo/barcode
  y muestra unidad, precio y stock solo como informacion.
- Regresion automatizada ampliada con casos de producto, mixto
  producto/servicio/manual, permisos STAFF, auditoria segura e inventario
  intacto.

### Hito 25.2: productos usados en atenciones con movimiento de inventario

- Modelo `WorkSessionProduct` agregado con relaciones a `WorkSession`,
  `Product`, movimiento inicial opcional y usuarios creador/corrector/anulador.
- Snapshots historicos de producto agregados: nombre, codigo interno, barcode,
  unidad, precio de venta y cantidad.
- `InventoryMovementType.WORK_SESSION_USE` y `WORK_SESSION_USE_VOID`
  implementados.
- Endpoints agregados para listar/agregar/corregir/anular productos usados:
  `GET/POST /work-sessions/:id/products` y
  `PATCH/DELETE /work-sessions/:id/products/:workSessionProductId`.
- Productos con `controlsStock=true` bloquean la fila con `FOR UPDATE`,
  validan stock suficiente, crean movimiento, actualizan `currentStock` y
  guardan `inventoryMovementId` inicial dentro de una transaccion serializable.
- Productos con `controlsStock=false` registran uso sin movimiento ni cambio de
  stock.
- Correcciones crean movimiento por diferencia; anulaciones marcan la linea y
  crean reversa si habia stock controlado, sin borrar historia.
- Atenciones `COMPLETED` o `CANCELLED` bloquean cambios desde API y trigger
  PostgreSQL.
- Auditoria segura agregada para WorkSession e inventario, sin snapshots
  completos ni contenido clinico.

### Hito 25.3: QA de conexion operacional

- QA integral completada sin cambios funcionales.
- Se valido que crear cotizaciones con productos, editar a mixto
  PRODUCT/SERVICE/MANUAL, enviar, aceptar, rechazar, cancelar y generar PDF no
  modifican `Product.currentStock` ni crean `InventoryMovement`.
- Se valido que productos usados en atenciones con `controlsStock=true`
  descuentan stock con `WORK_SESSION_USE`, correcciones crean movimientos por
  diferencia y anulaciones crean `WORK_SESSION_USE_VOID` sin borrar historia.
- Se valido que productos con `controlsStock=false` se registran en
  `WorkSessionProduct` sin movimiento de inventario.
- Se confirmo separacion de servicios realizados (`WorkSessionService`) y
  productos usados (`WorkSessionProduct`), con detalle/listado seguro.
- Se confirmo bloqueo de mutaciones en atenciones `COMPLETED` y `CANCELLED`
  desde API y trigger PostgreSQL.
- Se confirmo historial/resumen de inventario con `sourceType=WORK_SESSION` y
  `sourceId=WorkSessionProduct.id`.
- Se confirmaron permisos: `ADMIN` gestiona, `STAFF` asignado gestiona su
  atencion y `STAFF` no asignado recibe `403`.
- Auditoria `SystemEvent` y `ActivityLog` verificada sin notas clinicas,
  diagnostico, tratamiento, snapshots completos, JWT, `passwordHash`,
  `storageKey` ni contenido PDF.
- QA navegador: login admin, `/quotes`, `/products`, `/work-sessions`,
  responsive 390x760 sin overflow horizontal y consola sin errores. La UI aun
  no permite productos usados en atencion; ese flujo queda validado por API
  para este hito.
- Sin ventas, pagos ni caja; no se mezclaron con inventario.

### Hito 25.4: UI de productos usados en atenciones

- `/work-sessions` agrega la seccion visual `Productos usados` en el detalle de
  atencion, separada de `Servicios realizados`.
- La lista muestra snapshot de nombre, codigo interno/barcode, cantidad, unidad,
  precio snapshot, estado activo/anulado y referencia al movimiento inicial
  cuando existe.
- La UI permite buscar productos activos por nombre, codigo interno o barcode,
  seleccionar producto, ver stock actual, unidad y si controla stock, y agregar
  cantidad positiva con hasta tres decimales.
- La UI advierte que si el producto controla stock se descontara al guardar; al
  corregir cantidad explica que el backend crea movimiento por diferencia, y al
  anular explica la reversa de inventario.
- Acciones de agregar, corregir y anular quedan disponibles solo para
  atenciones `IN_PROGRESS`; terminales y lineas anuladas quedan bloqueadas
  visualmente.
- Las mutaciones refrescan detalle/listado de atenciones, productos, resumen de
  inventario e historial del producto afectado mediante queries compartidas.
- No se modifico Prisma, no se crearon migraciones y no se cambiaron reglas
  backend.

## Hito 26: ventas, pagos, caja y giro LiteCore

Estado: en progreso; Hitos 26.0, 26.1, 26.2, 26.3, 26.4A, 26.4B, 26.4C, 26.4D, 26.4E, 26.5A, 26.5B, 26.5C, 26.5D, 26.5E, 26.5G, 26.6A, 26.6B y 26.6C completados.

Objetivo: agregar una capa comercial interna para ventas, pagos, abonos,
saldos y caja diaria sin implementar todavia documentos tributarios, pasarelas
de pago ni SII. Antes de seguir con pagos/caja, el proyecto registra el giro
estrategico: LiteCore sera la base reusable multi-rubro y VetLite queda como
primer preset vertical veterinario.

### Hito 26.0: diseno tecnico de ventas, pagos y caja

- Documento central agregado en `docs/SALES_PAYMENTS_CASH_MODEL.md`.
- Entidades propuestas: `Sale`, `SaleItem`, `Payment`, `CashSession`,
  `CashMovement` y anulaciones/reversas.
- Metodos de pago iniciales definidos: efectivo, tarjeta, transferencia y otro,
  sin guardar datos sensibles de tarjeta ni integrar pasarelas.
- Regla critica de stock: venta directa confirmada descuenta stock con
  `SALE_OUT`; venta pendiente no descuenta ni reserva; venta desde atencion no
  vuelve a descontar productos ya usados en `WorkSessionProduct`.
- Regla critica de dinero: pagos viven separados de ventas para soportar pago
  total, abonos, saldo pendiente y anulaciones de pago.
- Caja diaria propuesta con apertura, cierre, pagos asociados, movimientos
  administrativos y diferencias de efectivo.
- Se proponen endpoints futuros `/sales`, `/sales/:id/payments`,
  `/payments/:id/void`, `/cash-sessions/*`, `/cash-movements` y
  `/sales/dashboard-summary`.
- Se proponen pantallas futuras: Venta / Caja, Historial de ventas, Detalle de
  venta, Pagos pendientes, Caja diaria, Cierre de caja y Dashboard financiero.
- Auditoria segura definida para `sale.*`, `payment.*`, `cash_session.*`,
  `cash_movement.*`, `inventory.sale_out` e `inventory.sale_void`.
- Comprobantes iniciales quedan explicitamente como internos/no tributarios.
- No se modifico Prisma, no se crearon migraciones, no se implementaron
  endpoints, no se implemento frontend y no se instalaron dependencias.

### Hito 26.1: backend base de ventas sin pagos/caja

- Migracion Prisma `20260622214337_add_sales_backend` agregada para `Sale`,
  `SaleItem`, enums de venta y `BusinessSettings.salesModuleEnabled`.
- `SaleStatus` implementa solo `DRAFT`, `PENDING`, `CONFIRMED`, `CANCELLED` y
  `VOIDED`; `PAID` y `PARTIALLY_PAID` quedan fuera hasta pagos.
- `SaleSourceType` soporta `DIRECT`, `QUOTE` y `WORK_SESSION`.
- `SaleItem` soporta `PRODUCT`, `SERVICE` y `MANUAL`, con snapshots
  historicos, origen de linea y `stockHandling`.
- Endpoints backend agregados:
  `POST /sales`, `GET /sales`, `GET /sales/:id`,
  `POST /sales/from-quote/:quoteId`,
  `POST /sales/from-work-session/:workSessionId`,
  `POST /sales/:id/confirm`, `POST /sales/:id/cancel` y
  `POST /sales/:id/void`.
- `DRAFT` y `PENDING` no mueven ni reservan stock.
- Confirmar venta directa o desde cotizacion crea `SALE_OUT` solo para
  productos con `controlsStock=true` y bloquea stock insuficiente con
  `409 STOCK_NOT_ENOUGH`.
- Venta desde atencion copia productos usados como `ALREADY_MOVED`; no crea
  `SALE_OUT` ni `SALE_VOID` para esas lineas.
- Anular venta confirmada requiere `ADMIN` y crea `SALE_VOID` solo para items
  que habian creado `SALE_OUT`.
- Auditoria y actividad visible agregadas para ventas e inventario con metadata
  segura, sin snapshots completos, notas, contenido clinico ni secretos.
- Regression suite ampliada con casos `SAL-001` a `SAL-011`.
- `docs/VetLite_QA_Test_Cases.xlsx` actualizado en la hoja
  `Hito 26 Ventas Pagos Caja`; casos de pagos/caja se mantienen como futuros
  con precondicion de hito posterior.
- Fuera de alcance respetado: pagos, abonos, caja, comprobantes tributarios,
  SII, pasarelas de pago y frontend.

### Hito 26.2: estrategia LiteCore y preset VetLite

- Documento central agregado en `docs/LITECORE_STRATEGY.md`.
- Decision confirmada: VetLite deja de ser el centro tecnico del modelo y pasa
  a ser el preset vertical `VET` sobre LiteCore.
- LiteCore se define como core reusable de plataforma, operacion, catalogos,
  inventario, documentos, cotizaciones, ventas, pagos/caja futuros, auditoria,
  actividad visible, configuracion y presets.
- VetLite conserva labels visibles veterinarios: Tutor, Mascota, Cita,
  Atencion, Ficha clinica, Servicio, Producto, Cotizacion, Venta y
  Recordatorio.
- Se documenta el mapa Core vs Vertical y el naming recomendado:
  `Tutor -> Customer`, `Pet -> Subject`, `Appointment -> Booking`,
  `ClinicalRecord -> SubjectRecord`, manteniendo `WorkSession`, `Service`,
  `Product`, `Quote` y `Sale`.
- Se define que el giro no implementa codigo, no modifica Prisma, no crea
  migraciones, no cambia backend/frontend funcional y no hace commit.
- Se propone la secuencia posterior:
  - Hito 26.3: plan tecnico de migracion LiteCore detallado.
  - Hito 26.4: renombre backend/Prisma por bloque.
  - Hito 26.5: renombre frontend/rutas/componentes por bloque.
  - Hito 26.6: QA global post migracion.
  - Luego retomar ventas frontend, pagos/caja, dashboard/reportes.

### Hito 26.3: plan tecnico de migracion LiteCore

- Documento central agregado en `docs/LITECORE_MIGRATION_PLAN.md`.
- Se definio el plan ejecutable para migrar nombres internos VetLite hacia
  LiteCore sin implementar codigo todavia.
- Matriz principal:
  - `Tutor -> Customer`.
  - `Pet -> Subject`.
  - `Appointment -> Booking`.
  - `ClinicalRecord -> SubjectRecord`.
  - `Reminder`, `WorkSession`, `Service`, `Product`, `Quote` y `Sale` se
    mantienen por ahora.
- Decision tecnica recomendada:
  - migrar por bloques;
  - preservar VetLite como preset VET con labels visibles veterinarios;
  - mantener tablas fisicas al inicio cuando sea posible mediante mapping
    Prisma;
  - migrar enums polimorficos con aliases temporales y datos controlados;
  - evaluar aliases de rutas antes de retirar `/tutors`, `/pets`,
    `/appointments` y `/clinical-records`.
- Se documento impacto en Prisma, enums, backend, rutas API, frontend,
  preset/config, regression suite, Excel QA, riesgos y criterios de exito.
- No se modifico Prisma, no se crearon migraciones, no se cambio
  backend/frontend funcional, no se instalaron dependencias, no se ejecutaron
  servidores y no se hizo commit.

### Hito 26.4A: preset VET y registry de labels/navegacion

- Preset versionado `VET` agregado en backend (`backend/src/presets/`) y
  frontend (`frontend/src/config/presets.ts`).
- Labels LiteCore preparados para `customer`, `subject`, `booking`,
  `subjectRecord`, `workSession`, `service`, `product`, `quote`, `sale`,
  `reminder`, `team` y `settings`.
- `GET /business-settings` sigue devolviendo `labels` historicos y agrega
  `presetId: "VET"` y `resolvedLabels` derivados, sin agregar columnas ni
  migraciones.
- `navigation-registry.ts` queda con ids internos futuros `customers`,
  `subjects`, `bookings` y `subject-records`, manteniendo rutas actuales.
- VetLite visible conserva Tutores, Mascotas, Citas, Fichas clinicas,
  Atenciones, Servicios, Productos, Cotizaciones, Ventas, Recordatorios,
  Equipo y Configuracion.
- No se modifico Prisma, no se crearon migraciones, no se renombraron tablas,
  rutas API, DTOs, modulos backend principales ni archivos de paginas.

### Hito 26.4B: alias backend `Customer`

- Modulo backend `customers` agregado como alias LiteCore para el concepto
  `Tutor -> Customer`.
- Endpoints agregados: `GET /customers`, `GET /customers/:id`,
  `POST /customers`, `PATCH /customers/:id` y `DELETE /customers/:id`.
- La implementacion reutiliza `TutorsService` y DTOs heredados, por lo que
  mantiene validaciones, JWT/RBAC, auditoria `SystemEvent`, ActivityLog,
  busqueda, unicidad de email y proteccion de borrado con mascotas asociadas.
- `/tutors` sigue funcionando igual y el frontend no cambia.
- `Tutor` se mantiene como modelo Prisma y tabla fisica; no hay migracion,
  rename de columnas, seeds nuevos ni cambios `.env`.

### Hito 26.4C: alias backend `Subject`

- Modulo backend `subjects` agregado como alias LiteCore para el concepto
  `Pet -> Subject`.
- Endpoints agregados: `GET /subjects`, `GET /subjects/:id`,
  `POST /subjects`, `PATCH /subjects/:id` y `DELETE /subjects/:id`.
- La implementacion reutiliza `PetsService`, por lo que mantiene validaciones,
  permisos JWT/RBAC, auditoria `SystemEvent`, ActivityLog, busqueda, foto
  principal y proteccion de borrado con relaciones existentes.
- `POST /subjects` y `PATCH /subjects/:id` aceptan `customerId` como alias de
  `tutorId`; si ambos vienen juntos y son distintos, la API responde
  `400 VALIDATION_ERROR`.
- `/pets` sigue funcionando igual y el frontend no cambia.
- `Pet` se mantiene como modelo Prisma y tabla fisica; no hay migracion,
  rename de columnas, seeds nuevos ni cambios `.env`.

### Hito 26.4D: alias backend `Booking`

- Modulo backend `bookings` agregado como alias LiteCore para el concepto
  `Appointment -> Booking`.
- Endpoints agregados: `GET /bookings`, `GET /bookings/:id`,
  `POST /bookings`, `PATCH /bookings/:id` y `DELETE /bookings/:id`.
- La implementacion reutiliza `AppointmentsService`, por lo que mantiene
  validaciones, permisos JWT/RBAC, auditoria `SystemEvent`, ActivityLog,
  filtros de agenda, reglas de conflicto horario y proteccion de borrado con
  recordatorios asociados.
- `POST /bookings` y `PATCH /bookings/:id` aceptan `subjectId` como alias de
  `petId`; si ambos vienen juntos y son distintos, la API responde
  `400 VALIDATION_ERROR`.
- `/appointments` sigue funcionando igual y el frontend no cambia.
- `Appointment` se mantiene como modelo Prisma y tabla fisica; no hay
  migracion, rename de columnas, seeds nuevos ni cambios `.env`.

### Hito 26.4E: alias backend `SubjectRecord`

- Modulo backend `subject-records` agregado como alias LiteCore para el
  concepto `ClinicalRecord -> SubjectRecord`.
- Endpoints agregados: `GET /subject-records`, `GET /subject-records/:id`,
  `POST /subject-records`, `PATCH /subject-records/:id` y
  `DELETE /subject-records/:id`.
- La implementacion reutiliza `ClinicalRecordsService`, por lo que mantiene
  validaciones, permisos JWT/RBAC, auditoria `SystemEvent`, ActivityLog,
  protecciones de contenido clinico, asociacion a WorkSession y bloqueo de
  fichas vinculadas a atenciones terminales.
- `POST /subject-records` y `PATCH /subject-records/:id` aceptan `subjectId`
  como alias de `petId`; si ambos vienen juntos y son distintos, la API
  responde `400 VALIDATION_ERROR`.
- `/clinical-records` sigue funcionando igual y el frontend no cambia.
- `ClinicalRecord` se mantiene como modelo Prisma y tabla fisica; no hay
  migracion, rename de columnas, seeds nuevos ni cambios `.env`.

### Hito 26.5A: frontend API LiteCore aliases

- `frontend/src/api/vetlite-api.ts` expone tipos alias `Customer`, `Subject`,
  `Booking` y `SubjectRecord` compatibles con `Tutor`, `Pet`, `Appointment` y
  `ClinicalRecord`.
- Se agregaron funciones neutrales `list/create/update/delete` para customers,
  subjects, bookings y subject records usando `/customers`, `/subjects`,
  `/bookings` y `/subject-records`.
- Se agregaron objetos agrupados `customersApi`, `subjectsApi`,
  `bookingsApi` y `subjectRecordsApi` para futuros consumos graduales.
- Las funciones legacy existentes se mantienen y las paginas actuales siguen
  usando wrappers legacy; no se cambiaron rutas frontend ni labels visibles.
- No se modifico backend, Prisma, migraciones, `.env`, layout ni estilos.

### Hito 26.5B: frontend Tutores usando customersApi

- `frontend/src/pages/TutorsPage.tsx` migra sus llamadas CRUD internas desde
  funciones legacy de tutores hacia `customersApi`.
- Listar, crear, editar y eliminar ahora consumen `/customers` mediante la capa
  LiteCore del cliente API.
- Se conserva la ruta visible `/tutors`, el archivo `TutorsPage.tsx`, labels
  VetLite, formularios, validaciones, custom fields, historial visible y query
  keys `['tutors']`.
- No se modifico backend, Prisma, migraciones, `.env`, rutas frontend ni
  estilos visuales.

### Hito 26.5C: frontend Mascotas usando subjectsApi

- `frontend/src/pages/PetsPage.tsx` migra sus llamadas CRUD internas desde
  funciones legacy de mascotas hacia `subjectsApi`.
- Listar, crear, editar y eliminar ahora consumen `/subjects` mediante la capa
  LiteCore del cliente API.
- Se conserva la ruta visible `/pets`, el archivo `PetsPage.tsx`, labels
  VetLite, formularios, validaciones, selector de tutores, custom fields,
  adjuntos, historial visible y query keys `['pets']`.
- No se modifico backend, Prisma, migraciones, `.env`, rutas frontend ni
  estilos visuales.

### Hito 26.5D: frontend Citas usando bookingsApi

- `frontend/src/pages/AppointmentsPage.tsx` migra sus llamadas CRUD internas
  desde funciones legacy de citas hacia `bookingsApi`.
- Listar, crear, editar y eliminar ahora consumen `/bookings` mediante la capa
  LiteCore del cliente API.
- Drag/drop y resize del calendario usan `bookingsApi.update`, manteniendo el
  comportamiento visual y la reversion ante errores.
- Se conserva la ruta visible `/appointments`, el archivo
  `AppointmentsPage.tsx`, labels VetLite, calendario FullCalendar, formularios,
  validaciones, custom fields, historial visible, inicio de atencion desde cita
  y query keys `['appointments']`.
- No se modifico backend, Prisma, migraciones, `.env`, rutas frontend ni
  estilos visuales.

### Hito 26.5E: frontend Fichas clinicas usando subjectRecordsApi

- `frontend/src/pages/ClinicalRecordsPage.tsx` migra sus llamadas CRUD
  internas desde funciones legacy de fichas clinicas hacia
  `subjectRecordsApi`.
- Listar, crear, editar y eliminar ahora consumen `/subject-records` mediante
  la capa LiteCore del cliente API.
- Se conserva la ruta visible `/clinical-records`, el archivo
  `ClinicalRecordsPage.tsx`, labels VetLite, formularios con `petId`
  compatible, relaciones visibles con Mascotas, custom fields, historial
  visible y query keys `['clinical-records']`.
- No se modifico backend, Prisma, migraciones, `.env`, rutas frontend ni
  estilos visuales.

### Hito 26.5G: QA runtime aliases LiteCore

- Docker Desktop y PostgreSQL local quedaron operativos durante la validacion;
  `docker compose up -d`, `docker compose ps`, `npm.cmd run db:check` y
  `npx.cmd prisma migrate status` confirmaron DB disponible y migraciones al
  dia.
- Backend/frontend pasaron `lint` y `build`; frontend mantiene solo el warning
  conocido de chunk Vite mayor a 500 kB.
- `npm.cmd run test:regression` paso `135/135`; `npm.cmd run test:qa` paso con
  regresion `135/135` y config safety `5/5`.
- QA HTTP con API temporal en `3100`, `AUTH_ENABLED=1`,
  `RATE_LIMIT_ENABLED=1` y `SWAGGER_ENABLED=1`: login ADMIN, rutas alias y
  legacy, creaciones temporales por `/customers`, `/subjects`, `/bookings` y
  `/subject-records`, lecturas legacy por id, `401` sin token, `403` STAFF,
  conflicto `APPOINTMENT_TIME_CONFLICT` y validacion `subjectId`/`petId`
  distintos.
- QA navegador con frontend temporal en `5173`: login ADMIN, Tutores,
  Mascotas, Citas y Fichas clinicas listan y abren formularios, UI visible
  conserva VetLite, viewport `390x760` sin overflow horizontal global y consola
  sin errores.
- Datos y usuarios QA temporales eliminados; API/frontend temporales apagados;
  Compose bajado sin borrar volumen.

### Hito 26.6A: diagnostico de enums transversales LiteCore

- Diagnostico tecnico creado en `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`.
- Se mapearon dependencias de `TUTOR -> CUSTOMER`, `PET -> SUBJECT`,
  `APPOINTMENT -> BOOKING` y `CLINICAL_RECORD -> SUBJECT_RECORD` en enums
  Prisma, tablas polimorficas, backend, frontend, seed, regression suite,
  eventos, errores y documentacion.
- Se confirma que `CustomFieldEntityType`, `AttachmentEntityType`,
  `ActivityLogEntityType` y `DocumentEntityType` no deben migrarse por
  reemplazo directo porque tienen datos existentes e historial.
- Estrategia recomendada: agregar aliases LiteCore, aceptar legacy+nuevo,
  backfill controlado y retirar valores VetLite solo en un hito posterior.
- No se modifico Prisma, no se crearon migraciones y no se cambio codigo
  funcional.

### Hito 26.6B: aliases de enums backend LiteCore

- Enums Prisma transversales actualizados de forma aditiva:
  `CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y
  `DocumentEntityType` agregan `CUSTOMER`, `SUBJECT`, `BOOKING` y
  `SUBJECT_RECORD` sin retirar `TUTOR`, `PET`, `APPOINTMENT` ni
  `CLINICAL_RECORD`.
- Migracion `20260630212318_add_litecore_enum_aliases` creada y aplicada; el
  SQL solo agrega valores con `ALTER TYPE ... ADD VALUE`.
- Backend acepta aliases en custom fields, attachments, activity logs y
  documents, resolviendo contra las tablas fisicas actuales sin renombrarlas.
- Documents acepta `SUBJECT`/`SUBJECT_RECORD` para recetas y listado, mientras
  el flujo VET con `PET`/`CLINICAL_RECORD` sigue funcionando.
- Regresion ampliada a `138/138`, `test:qa` verde con config safety `5/5` y
  frontend lint/build verde. No hubo backfill, cambios frontend, cambios de
  labels visibles ni commit.

### Hito 26.6C: frontend custom fields con entity types LiteCore

- `frontend/src/api/vetlite-api.ts` acepta aliases LiteCore en los tipos de
  entityType transversales.
- `frontend/src/pages/custom-fields-ui.tsx` crea nuevas definiciones de
  Tutores, Mascotas, Citas y Fichas clinicas con `CUSTOMER`, `SUBJECT`,
  `BOOKING` y `SUBJECT_RECORD`, manteniendo labels VetLite.
- Las paginas operativas de Tutores, Mascotas, Citas y Fichas clinicas leen
  valores personalizados con consulta dual LiteCore+legacy y guardan cada
  definicion en su `entityType` original para no ocultar datos previos al
  backfill.
- `SERVICE` y `REMINDER` quedan sin cambios. No se modifico backend, Prisma,
  migraciones, documentos, adjuntos, activity timeline, rutas visibles ni
  labels visibles.
- Frontend lint/build verde; backend lint/build/db:check, regression `138/138`
  y `test:qa` verde. QA navegador confirmo `SUBJECT` y `CUSTOMER`, labels
  VetLite, persistencia tras recarga, responsive `390x760` sin overflow global
  y consola sin errores.

### Hito 26.6D: frontend adjuntos y activity usando LiteCore

- `ActivityTimeline` de Tutores, Mascotas, Citas y Fichas clinicas usa
  `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`.
- `AttachmentGallery` de Mascotas usa `SUBJECT`; el backend conserva lectura
  compatible de adjuntos `PET` y `SUBJECT`.
- La foto principal de mascota lee ambos aliases y marcar una foto principal
  desmarca primarias del par compatible.
- El bloqueo de borrado de mascota cuenta adjuntos `PET` y `SUBJECT` para no
  dejar archivos huerfanos.
- No se modifican Prisma, migraciones, documentos/PDF, labels visibles ni rutas
  visibles. Backfill queda para un hito posterior.

### Hito 26.6E: documentos/PDF usando entity types LiteCore

- `DocumentsPage.tsx` lista recetas por `SUBJECT`, genera nuevas recetas con
  `entityType=SUBJECT` y usa `relatedEntityType=SUBJECT_RECORD` cuando se
  selecciona una ficha clinica.
- `GeneratePrescriptionInput` acepta `PET/SUBJECT` y
  `CLINICAL_RECORD/SUBJECT_RECORD` para mantener compatibilidad legacy.
- Backend mantiene lectura compatible: consultar documentos por `SUBJECT`
  incluye documentos historicos `PET`, sin reescribir `GeneratedDocument`
  ni snapshots.
- Activity logs nuevos generados desde input LiteCore quedan con
  `SUBJECT` y `SUBJECT_RECORD`; la generacion legacy `PET` sigue funcionando.
- No se modifican Prisma, migraciones, backfill, ventas, pagos, caja ni labels
  visibles VetLite.

### Hito 26.6F: preflight de backfill de enums LiteCore

- Documento central agregado:
  `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`.
- Script read-only agregado:
  `backend/scripts/litecore-enum-backfill-preflight.ts`, ejecutable con
  `npm.cmd run preflight:litecore-enum-backfill`.
- El diagnostico reporta conteos legacy, colisiones de custom field
  definitions, duplicados potenciales de custom field values, conflictos de
  foto primaria `PET/SUBJECT`, adjuntos legacy por categoria, archivos
  faltantes, documentos legacy y acciones legacy en ActivityLog.
- Resultado local 2026-07-01: 1 fila legacy en `CustomFieldDefinition`, 1 en
  `CustomFieldValue`, 0 en `Attachment`, 0 en `GeneratedDocument` y 152 en
  `ActivityLog`.
- Decision: no hacer backfill todavia; el hito futuro debe ser transaccional,
  no reescribir snapshots, no tocar `ActivityLog.action` y no migrar
  `SystemEvent`.

### Hito 26.6G: backfill controlado de enums LiteCore

- Script controlado agregado:
  `backend/scripts/litecore-enum-backfill.ts`.
- Comando agregado:
  `npm.cmd run backfill:litecore-enum`, con dry-run por defecto y `--apply`
  obligatorio para mutar.
- El apply revalida colisiones dentro de una transaccion `Serializable`.
- Resultado local 2026-07-01:
  - `CustomFieldDefinition`: 1 fila migrada a `SUBJECT`.
  - `CustomFieldValue`: 1 fila migrada a `SUBJECT`.
  - `ActivityLog`: 152 filas migradas a valores LiteCore.
  - `Attachment` y `GeneratedDocument`: 0 filas legacy que actualizar.
- Postflight: 0 legacy en `CustomFieldDefinition`, `CustomFieldValue`,
  `Attachment`, `GeneratedDocument.entityType`,
  `GeneratedDocument.relatedEntityType` y `ActivityLog`.
- Se preservaron snapshots, `ActivityLog.action`, titulos, descripciones,
  metadata y `SystemEvent`.
- Verificaciones: backend/frontend lint/build OK, regression 138/138 y
  `test:qa` OK con config safety 5/5.

### Hito 26.6H: QA runtime post-backfill LiteCore

- QA runtime completada sobre Docker/PostgreSQL local despues del backfill
  26.6G.
- Preflight post-backfill sigue limpio: 0 legacy en
  `CustomFieldDefinition`, `CustomFieldValue`, `Attachment`,
  `GeneratedDocument.entityType`, `GeneratedDocument.relatedEntityType` y
  `ActivityLog`; sin colisiones bloqueantes.
- Backend: `db:check`, `prisma validate`, `prisma migrate status`, lint,
  build, `test:regression` 138/138 y `test:qa` con config safety 5/5 OK.
- Frontend: lint/build OK; build mantiene solo warning Vite conocido por chunk
  mayor a 500 kB.
- QA HTTP con API temporal en `3100`: aliases LiteCore y rutas legacy
  `/customers`/`/tutors`, `/subjects`/`/pets`, `/bookings`/`/appointments`,
  `/subject-records`/`/clinical-records` y `/business-settings` respondieron
  200 con token ADMIN.
- QA navegador con frontend temporal en `5174`: login ADMIN, Dashboard,
  Tutores, Mascotas, Citas, Fichas clinicas, Configuracion, Campos
  personalizados y Documentos cargaron sin errores de consola; labels VetLite
  se conservan, historial de Luna muestra actividad migrada, galeria vacia no
  rompe y Documentos muestra receta generada.
- Responsive `390x760` sin overflow horizontal global en pantallas
  principales.
- No se ejecuto backfill apply, no se modifico codigo, Prisma schema,
  migraciones ni `.env`, y no se hizo commit.

### Hito 26.7: frontend MVP de ventas

- Pantalla `/sales` agregada para ventas internas MVP sobre el backend
  existente `/sales`.
- La UI lista ventas, filtra por estado/origen/busqueda, muestra resumen por
  estado y abre detalle con snapshots, totales, origen, fechas y acciones.
- Nueva venta directa soporta items `PRODUCT`, `SERVICE` y `MANUAL`, cliente y
  sujeto opcionales, estado inicial `DRAFT` o `PENDING` y preview de total.
- Confirmar, cancelar y anular delegan toda la regla de negocio al backend; la
  UI no modifica stock directamente.
- Mensaje claro para `STOCK_NOT_ENOUGH`:
  "Stock insuficiente para confirmar esta venta. Revisa cantidades o ajusta
  inventario."
- Cotizaciones `ACCEPTED` y atenciones `COMPLETED` tienen accion simple
  `Crear venta` que usa los endpoints de conversion.
- Navegacion registra Ventas bajo modulo `sales`, manteniendo labels VetLite y
  registry LiteCore.
- QA Excel actualizado con casos `H26.7-001` a `H26.7-012`.
- Fuera de alcance respetado: pagos, caja, documentos tributarios, SII,
  pasarelas, Prisma y migraciones.

### Hito 26.8: backend base de pagos internos

- Modelo `Payment` y enum `PaymentMethod` agregados con metodos `CASH`,
  `CARD`, `BANK_TRANSFER` y `OTHER`.
- Endpoints backend agregados:
  `GET /sales/:id/payments`, `POST /sales/:id/payments` y
  `POST /payments/:id/void`.
- Las ventas exponen resumen financiero derivado:
  `paidCents`, `balanceCents`, `paymentCount` y `hasVoidedPayments`.
- Pagos permitidos para ventas `PENDING` y `CONFIRMED`; bloqueados en
  `DRAFT`, `CANCELLED` y `VOIDED`.
- Sobrepago bloqueado con `PAYMENT_OVERPAYMENT`; pagos anulados no suman en
  saldo y nunca se borran.
- Permisos MVP: `ADMIN` registra/anula pagos; `STAFF` registra pagos solo de
  ventas propias o vinculadas a una `WorkSession` asignada; anulacion de pago
  queda reservada para `ADMIN`.
- Auditoria `payment.created` y `payment.voided` en `SystemEvent` y actividad
  visible de la venta con metadata segura, sin notas ni referencias completas.
- Regresion ampliada con casos `PAY-001` a `PAY-009` y QA Excel actualizado con
  casos `H26.8-001` a `H26.8-008`.
- Fuera de alcance respetado: frontend de pagos, caja diaria, pasarelas,
  tarjetas, boletas/facturas, SII y movimientos de inventario por pago.

### Hito 26.9: frontend de pagos en ventas

- `/sales` muestra saldo pagado, saldo pendiente, cantidad de pagos y flag de
  pagos anulados usando los campos backend `paidCents`, `balanceCents`,
  `paymentCount` y `hasVoidedPayments`.
- El listado de ventas muestra saldo y estado financiero derivado: `Sin pago`,
  `Pago parcial`, `Pagada` o `Con pagos anulados`.
- El detalle lista pagos por fecha, metodo, monto, referencia acotada, estado
  activo/anulado y accion de anulacion cuando el usuario es `ADMIN`.
- Se puede registrar pago total o abono en ventas `PENDING` o `CONFIRMED` con
  saldo pendiente, incluyendo metodo, fecha opcional, referencia, notas y boton
  rapido `Pagar saldo`.
- Anular pago activo requiere motivo obligatorio y refresca venta/listado/pagos;
  `STAFF` no tiene accion ejecutable y el backend conserva el `403`.
- Mensajes frontend cubren `PAYMENT_OVERPAYMENT`,
  `PAYMENT_SALE_STATUS_NOT_ALLOWED`, `PAYMENT_CARD_DATA_FORBIDDEN` y permisos.
- Se mantiene el alcance MVP: no caja diaria, no pasarelas, no tarjetas reales,
  no boletas/facturas, no SII y pagos no mueven inventario ni cambian estado de
  venta automaticamente.

### Hito 26.10: diseno tecnico de caja diaria

- Documento central agregado: `docs/CASH_REGISTER_MODEL.md`.
- Se define `CashSession` como caja diaria/turno de caja y `CashMovement` como
  movimiento administrativo separado de ventas, pagos e inventario.
- Decision MVP: una sola caja abierta por negocio, con estados `OPEN` y
  `CLOSED`; `CANCELLED` queda descartado para evitar reaperturas o anulaciones
  ambiguas en el primer corte.
- `CASH` requiere caja abierta y afecta efectivo esperado; `CARD`,
  `BANK_TRANSFER` y `OTHER` se reportan por metodo y se asocian a caja abierta,
  pero no alteran el efectivo fisico contado.
- Si no hay caja abierta, el MVP debe bloquear todos los pagos para evitar
  pagos huerfanos y mantener cierre diario trazable.
- Cierre terminal: no editar caja cerrada, no asociar pagos ni movimientos
  nuevos, y bloquear anulaciones de pagos vinculados a caja cerrada hasta que
  exista un flujo de ajuste futuro.
- Auditoria propuesta: `cash_session.opened`, `cash_session.closed`,
  `cash_movement.created`, `cash_movement.voided` y
  `payment.linked_to_cash_session`, siempre con metadata segura.
- QA Excel actualizado con casos `H26.10-001` a `H26.10-009`.

### Hito 26.11: backend de caja diaria

- Modelos Prisma `CashSession` y `CashMovement` implementados con enums
  `CashSessionStatus` y `CashMovementType`.
- `Payment.cashSessionId?` agregado para asociar todos los pagos nuevos a la
  caja `OPEN` vigente.
- Migracion `20260701232708_add_cash_register_backend` agrega modelos,
  relaciones e indices; migracion SQL manual
  `20260701232709_add_cash_session_open_unique` agrega indice unico parcial
  PostgreSQL para una sola caja `OPEN`.
- Modulo backend `cash-sessions` agregado con endpoints de caja actual,
  listado, detalle, apertura, cierre, movimientos, anulacion de movimientos y
  reporte.
- `PaymentsService.createForSale` bloquea pagos sin caja abierta con
  `CASH_SESSION_REQUIRED`; `PaymentsService.voidPayment` bloquea anulacion de
  pagos vinculados a caja cerrada con `PAYMENT_CASH_SESSION_CLOSED`.
- Reporte de caja separa totales por metodo; solo `CASH` suma al efectivo
  esperado fisico.
- Cierre terminal calcula `expectedCashCents`, `countedCashCents` y
  `differenceCents`; diferencia distinta de cero exige `closingNote`.
- Auditoria segura implementada para `cash_session.opened`,
  `cash_session.closed`, `cash_movement.created`, `cash_movement.voided` y
  `payment.linked_to_cash_session`.
- QA Excel actualizado con casos `H26.11-001` a `H26.11-010`.
- No se implemento frontend de caja, pasarelas, boletas/facturas, SII,
  multi-caja ni rol `CASHIER`.

### Hito 26.12: frontend de caja diaria

- `/cash-register` agregado como pantalla operativa de caja diaria sobre el
  backend Hito 26.11.
- Cliente API frontend agrega tipos y funciones para caja actual, listado,
  detalle/reporte, apertura, cierre, movimientos administrativos y anulacion.
- Navegacion agrega `Caja` bajo modulo `sales`, manteniendo labels VetLite y
  presets existentes.
- La UI muestra caja actual, apertura, fondo inicial, efectivo esperado, pagos
  por metodo, movimientos administrativos, cierre con diferencia, reporte
  cerrado e historial corto.
- `ADMIN` abre/cierra/mueve/anula movimientos; `STAFF` consulta y ve bloqueos
  claros sin acciones ejecutables.
- Mensajes frontend cubren caja requerida, caja cerrada, doble apertura, nota
  obligatoria de diferencia, movimiento ya anulado y pago asociado a caja
  cerrada.
- QA Excel actualizado con casos `H26.12-001` a `H26.12-009`.
- No se modifico Prisma, no se crearon migraciones, no se implementaron
  pasarelas, boletas/facturas, SII, multi-caja ni rol `CASHIER`.

### Hito 26.13: QA global del flujo comercial

- QA global completado sobre Docker/PostgreSQL local para productos,
  inventario, cotizaciones, ventas, pagos, caja diaria, atenciones con
  productos, permisos, auditoria/privacidad y frontend responsive.
- Verificaciones base OK: Prisma validate/migrate status, backend
  lint/build/db:check, `test:regression` `162/162`, `test:qa` con regression
  `162/162` y config safety `5/5`, frontend lint/build OK.
- QA HTTP temporal valido el flujo integrado: cotizacion con producto no mueve
  stock ni expone snapshot/storageKey; venta pendiente no mueve stock;
  confirmacion crea `SALE_OUT`; pago queda asociado a caja abierta; cierre de
  caja bloquea movimientos/anulaciones posteriores; atencion con producto crea
  `WORK_SESSION_USE`; venta desde atencion conserva `ALREADY_MOVED` sin doble
  descuento.
- QA navegador valido login ADMIN, Dashboard, `/products`, `/quotes`, `/sales`,
  `/cash-register` y `/work-sessions` en desktop y `390x760`, sin alertas,
  errores de consola ni overflow horizontal global.
- Correccion acotada: `backend/tsconfig.build.json` desactiva `incremental`
  para evitar que un `.tsbuildinfo` viejo impida regenerar `dist` despues de
  limpiar build output.
- No se agregaron Prisma/migraciones ni reglas de negocio; no hubo pasarelas,
  SII, boletas/facturas, multi-caja ni rol `CASHIER`.

## Hitos 27 a 29: cierre funcional comercial

Estado: planificado.

- Hito 27.0: diseno tecnico de usuarios, roles y permisos finos completado en
  `docs/ROLE_PERMISSION_MODEL.md`; mantiene `ADMIN/STAFF` y prepara permisos
  por accion, roles base futuros, presets por rubro y QA de permisos.
- Hito 27.1: backend base de permisos finos completado sin Prisma ni roles
  nuevos; agrega registry canonico tipado, mapeo derivado `ADMIN/STAFF`,
  helpers de consulta y regresion de permisos criticos. `@Roles(...)` sigue
  siendo la autorizacion vigente.
- Hito 27.2: matriz read-only de roles y permisos completada en Equipo. Agrega
  `GET /users/role-permissions` protegido por `ADMIN`, metadata segura de
  presentacion y tabla agrupada por modulo para comparar `ADMIN` y `STAFF`, sin
  editor de permisos, roles dinamicos ni cambios de `UserRole`.
- Hito 27.3: QA especifico de permisos, auditoria y bloqueos frontend/backend
  completado. Base automatizada verde (`169/169` y config safety `5/5`), QA
  HTTP/read-only/auditoria OK, QA navegador Equipo desktop/mobile OK y
  `/users` ahora muestra bloqueo claro para `STAFF` por URL directa sin
  renderizar acciones administrativas.
- Hito 28.0: diseno tecnico de notificaciones y automatizaciones completado en
  `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`. MVP recomendado: in-app primero,
  sin email/WhatsApp/SMS/webhooks, con reglas idempotentes para stock bajo,
  recordatorio vencido, cita proxima no confirmada y venta pendiente antigua.
- Hito 28.1: backend MVP de notificaciones internas completado con modelo
  `Notification`, enums cerrados, API protegida, servicio interno reusable,
  dedupeKey, metadata segura, auditoria y regresion automatizada.
- Hito 28.2: frontend centro de notificaciones completado con campana en
  topbar, contador de no leidas, panel responsive, filtros por
  estado/categoria/severidad, acciones `read`/`dismiss` y listado seguro sin
  metadata completa ni `dedupeKey`.
- Hito 28.3: reglas automaticas iniciales completadas como servicio backend
  interno, sin endpoint manual ni scheduler persistente. Cubre inventario
  bajo/sin stock, recordatorio vencido, cita proxima `SCHEDULED` sin confirmar
  y venta `PENDING` antigua, con dedupeKey, destinatario `ADMIN`, metadata
  segura, auditoria de sync y regresion `NOTIF-RULE-001` a `NOTIF-RULE-006`.
- Hito 28.4: QA integral de notificaciones completada. Base automatizada verde
  (`181/181` y config safety `5/5`), QA HTTP de permisos/visibilidad/filtros/
  acciones/privacidad OK, auditoria `notification.*` y
  `notification_rules.synced` segura, y QA navegador desktop/mobile `390x760`
  del centro in-app sin errores de consola ni overflow.
- Hito 29.0: diseno tecnico de reportes y dashboard operativo completado en
  `docs/REPORTS_DASHBOARD_MODEL.md`. Define dashboard diario, reportes MVP,
  fuentes de datos, permisos `ADMIN/STAFF`, permisos futuros `reports.view` y
  `exports.personal_data`, endpoints propuestos, privacidad, exportaciones y
  QA de exactitud, sin cambios funcionales.
- Hito 29.1: backend MVP read-only `GET /reports/dashboard` completado.
  Agrega modulo `reports`, respuesta diaria agregada de caja, ventas, pagos,
  inventario, agenda/atenciones y notificaciones, variante acotada para
  `STAFF`, regresion `RPT-001` a `RPT-007`, sin frontend, exportaciones,
  Prisma ni migraciones.
- Hito 29.2: frontend dashboard operativo completado. `/` consume
  `GET /reports/dashboard`, muestra estado del dia, caja, ventas/pagos,
  inventario, operaciones y notificaciones con loading, error/reintento,
  estados vacios y responsive `390x760`; conserva datos enmascarados por rol
  sin calcular diferencias ni tratar ventas pendientes como ingreso confirmado.
  No agrega endpoints, Prisma, migraciones, exportaciones ni reportes
  detallados.

## Hito 30: privacidad y datos personales

Estado: QA integral completado para el bloque MVP de privacidad. Quedan
backlog no bloqueante y revision legal formal antes de uso productivo.

- Hito 30.0: diagnostico tecnico de privacidad y datos personales completado
  en `docs/PRIVACY_DATA_PROTECTION_MODEL.md`. Inventaria datos personales
  directos, indirectos, potencialmente sensibles, secretos tecnicos y datos
  financieros/comerciales; mapea pantallas/endpoints, riesgos, minimizacion,
  auditoria, derechos de titulares, bloqueo/anonimizacion, retencion,
  proveedores, politica configurable y criterios QA. No modifica Prisma,
  migraciones, backend funcional, frontend funcional, permisos ni `.env`.
- Hito 30.1: catalogo tecnico de finalidades de datos personales completado en
  `docs/PRIVACY_DATA_CATALOG.md`. Cubre entidad/campo, clasificacion,
  finalidad tecnica, origen, obligatoriedad, roles visibles, exportacion
  futura, retencion, bloqueo/anonimizacion, riesgos, campos fuera de logs y
  checklist para nuevas features. No modifica Prisma, migraciones, backend
  funcional, frontend funcional, permisos ni `.env`.
- Hito 30.2: privacy settings por negocio completado. Agrega
  `BusinessSettings.privacySettings` como JSON no secreto, DTOs cerrados con
  validaciones de email, textos y arrays estructurados, seed con defaults,
  `GET/PATCH /business-settings` integrados, seccion Privacidad en `/settings`
  editable solo por `ADMIN`, aviso `Texto sujeto a validacion legal`,
  auditoria `business_settings.privacy_updated` con metadata minima y casos QA
  `H30.2-001` a `H30.2-006`.
- Hito 30.3A: backend base de solicitudes de derechos de titulares completado.
  Agrega `PrivacyRequest`, enums cerrados, endpoint ADMIN
  `/privacy-requests`, filtros por `status`, `type`, `customerId` y `search`,
  reglas de estados terminales, resolucion interna derivada, validacion de
  customer existente y auditoria segura. No implementa exportacion, bloqueo,
  supresion, anonimizacion, portal publico ni emails.
- Hito 30.3B: frontend administrativo de solicitudes de titulares completado.
  Agrega pantalla `/privacy-requests`, navegacion `Privacidad` solo para
  `ADMIN`, bloqueo UI para `STAFF`, filtros por estado/tipo/busqueda/cliente,
  creacion, detalle, actualizacion de estado/notas/vencimiento/resumen,
  exigencia de resumen para completar o rechazar y bloqueo visual de cambios
  de estado en terminales. Mantiene aviso de validacion legal y no implementa
  exportacion, bloqueo, supresion, anonimizacion, portal publico ni emails.
- Hito 30.4A: backend de exportacion JSON de datos personales completado.
  Agrega `GET /privacy-requests/:id/export` protegido por `ADMIN`, exige
  `customerId`, devuelve paquete JSON versionado con datos vinculados del
  cliente/titular y registra `privacy_request.export_generated` con conteos e
  IDs seguros. Omite credenciales, hashes, localizadores internos de archivos,
  binarios, snapshots de documentos, metadata cruda de auditoria y valores
  personalizados sin clasificacion. No implementa frontend, CSV, Excel, PDF,
  archivo persistente, email, portal publico, bloqueo, supresion ni
  anonimizacion.
- Hito 30.4B: frontend de exportacion JSON de datos personales completado.
  `/privacy-requests` muestra accion ADMIN `Descargar exportacion JSON`,
  descarga el paquete del endpoint real con JWT y archivo
  `privacy-request-<id>-export.json`, exige `customerId`, muestra bloqueo
  claro cuando no hay cliente vinculado y advierte revision/validacion legal.
  No muestra el JSON completo en UI, no lo guarda en `localStorage` ni lo
  imprime en consola. No implementa Excel, PDF, email, portal publico,
  bloqueo, supresion ni anonimizacion.
- Hito 30.5A: backend MVP de bloqueo operativo y anonimizacion MVP del
  registro maestro completado. Agrega `TutorPrivacyStatus` y trazabilidad en
  `Tutor`, endpoints ADMIN-only
  `POST /privacy-requests/:id/block-customer` y
  `POST /privacy-requests/:id/anonymize-customer`, auditoria segura sin PII
  completa y regresion `PRV-017` a `PRV-025`. No borra ventas, pagos, caja,
  cotizaciones, atenciones, documentos, adjuntos, auditoria ni snapshots;
  historicos y snapshots pueden conservarse por trazabilidad y requiere
  validacion legal.
- Hito 30.5B: frontend MVP de bloqueo y anonimizacion completado. En
  `/privacy-requests`, ADMIN ve `Acciones de datos`, estado de privacidad del
  cliente, advertencia de validacion legal, confirmaciones explicitas,
  estados de carga/exito/error y acciones `Bloquear cliente` /
  `Anonimizar cliente` contra los endpoints reales. La UI bloquea acciones sin
  `customerId`, invalida solicitudes/clientes/tutores tras terminar y evita
  conservar nombre/contacto maestro antiguo luego de anonimizar.
- Hito 30.6: QA integral de privacidad completado. Prisma validate/migrate
  status, backend lint/build/db:check/regression/test:qa y frontend
  lint/build pasan; regresion `216/216` y config safety `5/5`. QA API real
  valido settings, solicitudes, exportacion sin campos tecnicos prohibidos,
  error claro sin `customerId`, permisos `STAFF`, bloqueo, anonimizacion y
  preservacion de sujeto/cita/ficha. QA UI valido `/privacy-requests` para
  `ADMIN`, creacion de solicitud, bloqueo `STAFF`, responsive `390x760` y
  consola sin errores. La matriz `docs/VetLite_QA_Test_Cases.xlsx` agrega
  casos H30.5A/H30.5B/H30.6.
- Hito 30.7 propuesto: registro de incidentes de seguridad y/o hardening
  posterior de enforcement transversal de clientes bloqueados.

## Hito 31: QA global de cierre MVP base

Estado: completado como cierre tecnico del MVP base LiteCore/VetLite para demo
local y portafolio.

- Hito 31.0: QA global de cierre completado. Prisma validate/migrate status,
  backend lint/build/db:check/regression/test:qa y frontend lint/build pasan;
  regresion `216/216` y config safety `5/5`. QA API real valida login ADMIN y
  STAFF, `401` sin token, `403` STAFF en accion ADMIN, logout con token
  revocado, clientes/sujetos/citas/atenciones/servicios/fichas/recordatorios,
  productos/inventario/cotizaciones/ventas/pagos/caja, business settings,
  custom fields, adjuntos, documentos, dashboard, notificaciones y privacidad.
  QA navegador valida login, dashboard, tutores, mascotas, citas, atenciones,
  productos, ventas, caja y privacidad en desktop, mas responsive `390x760` en
  dashboard y productos, sin errores de consola ni overflow horizontal global.
- Hito 31.1: documento final de alcance y backlog priorizado completado en
  `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`. Resume LiteCore como base
  reusable, VetLite como preset VET, alcance incluido, flujos demo, checklist
  QA manual, fuera de alcance, backlog P0/P1/P2/P3, riesgos conocidos y
  criterio de cierre del MVP base.
- No se abrieron features nuevas, no se modifico Prisma, no se agregaron
  dependencias y no se hizo rediseno visual.
- Criterio de cierre MVP base: build/lint/tests verdes, QA API/navegador verde,
  permisos base `ADMIN/STAFF` funcionando, flujos core cargando integrados,
  stock/venta/pago/caja consistentes, privacidad ADMIN-only operativa y sin
  exposicion funcional de secretos o localizadores internos en superficies
  revisadas.
- Backlog no bloqueante posterior al cierre: revision legal formal,
  deploy/backups/monitoring, hardening de sesion antes de produccion, storage
  externo para adjuntos/PDF, limpieza/retencion de tokens/logs, reportes
  detallados, exportaciones Excel/PDF, portal publico, integraciones externas,
  SII/facturacion, permisos finos en guards y enforcement transversal de
  clientes bloqueados si se decide.

## Hito 32: estabilizacion post-MVP

Estado: en curso; Hitos 32.0, 32.1, 32.2 y 32.3 completados.

- Hito 32.0: sincronizacion documental LiteCore completada. Alinea README,
  estrategia, alcance, roadmap y handoff con el MVP implementado y sus riesgos
  reales.
- Hito 32.1: modularizacion CSS completada sin rediseno visual. El indice
  `frontend/src/styles.css` importa 12 modulos numerados por tramos contiguos;
  conserva cascada, keyframes, FullCalendar, modales y responsive.
- Hito 32.2: `npm.cmd run test:qa` usa una base PostgreSQL temporal vacia con
  nombre interno `litecore_qa_*`, aplica las 30 migraciones reales, ejecuta la
  QA completa y elimina la base en exito o fallo. La URL se limita a loopback,
  el nombre a borrar se valida con un patron cerrado y `test:regression` exige
  el marcador verificable del runner.
- Hito 32.3: backend actualizado de forma coordinada a Nest 11.1.28, Config
  4.0.4, Swagger 11.4.5, JWT 11.0.2 y Passport 11.0.5 sobre Express 5.2.1 y
  Multer 2.2.0. Solo requirio adaptar el tipo de `JWT expiresIn`; rutas,
  payloads, query parsing y manejo HTTP permanecen iguales. Audit bajo de
  12 vulnerabilidades (3 altas, 9 moderadas) a 0; regresion `216/216`, config
  safety `5/5`, smoke HTTP `15/15` y QA navegador quedaron verdes.
