# Setup Log

Registro de lo que ya se hizo para preparar el entorno y no perder contexto entre chats.

## 2026-07-16

### Hito 32.3 - Actualizacion controlada del backend a NestJS 11

- Versiones principales instaladas: Nest common/core/platform/testing
  `11.1.28`, Config `4.0.4`, Swagger `11.4.5`, JWT `11.0.2`, Passport `11.0.5`,
  CLI `11.0.24` y Schematics `11.1.0`; Express resolvio a `5.2.1` y Multer a
  `2.2.0`.
- Se revisaron las guias oficiales de migracion Nest 11 y Express 5, metadata
  y peers npm, file upload y Swagger. El proyecto no usa wildcards ni sintaxis
  de rutas incompatible; sus filtros son escalares y no requieren reactivar el
  parser `extended`.
- El unico ajuste de codigo fue tipar `JWT expiresIn` contra
  `JwtModuleOptions`, porque JWT 11 estrecho la declaracion TypeScript; el valor
  y el contrato runtime no cambiaron.
- Baseline y cierre: backend lint/build OK; `test:qa` aislado `216/216` y
  config safety `5/5`; frontend lint/build OK con el warning Vite conocido.
- Smoke HTTP real con Auth, Swagger y rate limit activos: `15/15`, cubriendo
  health, login, 401/200, headers, 404, query, upload valido/invalido, CORS,
  Swagger y aliases LiteCore/legacy.
- QA navegador: login, Dashboard, CRUD Tutores, FullCalendar, adjunto/foto de
  Mascotas y Swagger OK; consola sin errores ni warnings.
- `npm audit --omit=dev`: 12 vulnerabilidades antes (3 altas, 9 moderadas), 0
  despues. Sin peers invalidos ni duplicaciones Nest relevantes.
- Las pruebas adicionales usaron otra base `litecore_qa_smoke_*`, eliminada al
  cerrar junto con los servidores en `3200`/`5174`; no se tocaron `.env`,
  Prisma, Excel QA ni `landing/`.

### Hito 32.2 - Aislamiento QA de datos demo y manuales

- `backend/scripts/qa-isolated-runner.ts` convierte `npm.cmd run test:qa` en
  un runner sobre una base PostgreSQL temporal vacia `litecore_qa_*`.
- El runner acepta solo URL PostgreSQL de loopback, rechaza `APP_ENV=production`
  y destinos QA como URL fuente, genera internamente el nombre y lo valida con
  una expresion cerrada antes de `DROP DATABASE`.
- Las 30 migraciones reales se aplican con `prisma migrate deploy`; despues se
  ejecutan backend lint/build/db check, Prisma validate/status, frontend
  lint/build, regresion `216/216` y config safety `5/5`.
- `test:regression` exige URL, nombre y marcador del runner aislado; su uso
  directo contra la demo falla antes de iniciar la suite.
- La limpieza vive en `finally`, termina conexiones solo de la base QA y se
  valido tanto en exito como con fallo controlado despues de migraciones.
- Dos ejecuciones consecutivas de `test:qa` pasaron. La huella logica completa
  de las tablas demo, incluidos estados de caja/atenciones/citas/ventas y stock,
  fue identica antes y despues; no quedaron bases `litecore_qa_*`.

## 2026-07-15

### Hito 32.1 - Modularizacion CSS frontend sin cambio visual

- `frontend/src/styles.css` paso de 5.189 lineas a un indice de 12 imports; los
  estilos viven en `frontend/src/styles/` y mantienen el orden original por
  tramos contiguos.
- `99-responsive.css` conserva juntos los cuatro bloques `@media`, incluido
  `prefers-reduced-motion`; los 11 `@keyframes` y 10 usos de `!important`
  permanecen sin cambios.
- Verificacion mecanica: la concatenacion de modulos sin sus comentarios es
  identica byte por byte al CSS original (`SHA-256`
  `9E3226F185EEA4DF14DFE4E5B5A0B0D3ABD816B2731566229899FBD7BF0CCAA1`).
- Antes y despues pasaron `npm.cmd run lint` y `npm.cmd run build` en
  `frontend/`; Vite genero el mismo asset CSS `index-BrwG53h3.css` y mantuvo el
  warning conocido del chunk JavaScript mayor a 500 kB.
- QA navegador con Auth activa paso en `1440x900` y `390x760`: login,
  dashboard/notificaciones, menu desktop/movil, Tutores/Mascotas y modal,
  Citas/FullCalendar, Atenciones, Productos/Inventario, Cotizaciones,
  Ventas/Pagos, Caja, Configuracion, Campos personalizados, Privacidad y 404,
  sin overflow horizontal global ni errores/warnings de consola. La mascota
  demo revisada no tenia adjuntos, por lo que se valido el estado vacio de la
  galeria pero no se abrio un lightbox con contenido real.

### Hito 32.0 - Sincronizacion documental LiteCore

- Objetivo: alinear la documentacion vigente con el MVP implementado sin
  modificar codigo, Prisma, dependencias ni la matriz Excel QA.
- Se corrigio `CoreLite` a `LiteCore` como nombre canonico vigente y se
  actualizaron ventas, pagos/caja, dashboard/reportes, notificaciones,
  privacidad, aliases y limite de instancia por negocio.
- Se registro la estabilizacion post-MVP: Hito 32.1 modularizacion CSS sin
  rediseno; despues aislamiento QA y actualizacion controlada de dependencias.
- Se conservaron los riesgos productivos: JWT en `localStorage`, storage local,
  rate limit en memoria, ausencia de backups/restore/monitoring/runbooks,
  validacion legal, clientes bloqueados y permisos finos no transversales.

## 2026-07-05

### Hito 31.1 - Documento final de alcance y backlog priorizado

- Objetivo:
  - dejar una foto oficial del MVP base y una guia practica para demo/QA
    manual, sin implementar features nuevas.
- Documento central creado:
  - `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`.
- Contenido:
  - resumen ejecutivo de CoreLite/LiteCore como base reusable y VetLite como
    preset VET;
  - alcance incluido por bloque funcional;
  - 8 flujos demo recomendados;
  - checklist QA manual por modulo, accion, resultado esperado y validacion UI
    o API;
  - fuera de alcance explicito del MVP;
  - backlog priorizado P0 antes de produccion, P1 demo comercial, P2
    crecimiento y P3 exploratorio;
  - riesgos conocidos y criterio de cierre del MVP base.
- Documentacion actualizada:
  - `README.md`;
  - `docs/ROADMAP.md`;
  - `docs/CHAT_HANDOFF.md`;
  - `docs/SETUP_LOG.md`.
- Limites respetados:
  - sin codigo funcional;
  - sin Prisma, migraciones ni dependencias;
  - sin suites largas.

### Hito 31.0 - QA global de cierre MVP base LiteCore/VetLite

- Objetivo:
  - ejecutar cierre tecnico global del MVP base sin abrir features nuevas.
- Verificaciones obligatorias:
  - `npx.cmd prisma validate`: OK.
  - `npx.cmd prisma migrate status`: OK; 30 migraciones al dia.
  - Backend `lint`, `build`, `db:check`, `test:regression` y `test:qa`: OK.
  - Frontend `lint` y `build`: OK.
  - `test:regression`: `216/216`.
  - Config safety: `5/5`.
- QA API real con Auth activa:
  - login `ADMIN` y `STAFF`: OK.
  - ruta protegida sin token: `401`.
  - accion `ADMIN` con `STAFF`: `403`.
  - logout invalida token: `401` posterior.
  - clientes/tutores, sujetos/mascotas, citas, atenciones, servicios, fichas y
    recordatorios cargan.
  - productos, resumen de inventario, cotizaciones, ventas, pagos asociados a
    venta y caja diaria cargan.
  - business settings, labels/preset, custom fields, adjuntos, documentos,
    dashboard y notificaciones cargan.
  - adjuntos no exponen `storageKey`; documentos no exponen `snapshot` ni
    `storageKey`; exportacion de privacidad no contiene `passwordHash`,
    `tokenHash`, `jtiHash`, `storageKey`, `JWT` ni `base64`.
  - `/privacy-requests` carga para `ADMIN`, bloquea `STAFF`, exporta JSON y
    ejecuta bloqueo/anonimizacion con estado confirmado en `/customers/:id`.
- QA navegador:
  - API temporal en `127.0.0.1:3109` y frontend temporal en `127.0.0.1:5179`.
  - login ADMIN, Dashboard, Tutores, Mascotas, Citas, Atenciones, Productos,
    Ventas, Caja y Privacidad cargan en desktop.
  - responsive `390x760` validado en Dashboard y Productos.
  - sin errores de consola ni overflow horizontal global.
- Busquedas de seguridad:
  - `passwordHash`, `tokenHash`, `jtiHash`, `storageKey`, `JWT` y `base64`
    aparecen como documentacion, Swagger, prompts/handoffs o uso interno
    esperado; sin hallazgos funcionales bloqueantes.
  - `TODO`, `FIXME`, `throw new Error(` y `console.log` no muestran deuda
    bloqueante; los `throw new Error` son validaciones de configuracion,
    contexto frontend o error interno de archivo esperado.
- Warnings conocidos:
  - Prisma `package.json#prisma` deprecado para Prisma 7.
  - Prisma 7 disponible como actualizacion mayor.
  - Vite mantiene warning conocido de chunk mayor a 500 kB.
  - `domSnapshot()` del navegador integrado falla con error interno; la QA UI
    se completo con evaluacion DOM acotada, localizadores y logs de consola.
- Documentacion/matriz:
  - README, roadmap, setup log, chat handoff, matriz Excel QA y handoff H31.0
    actualizados.
- Backlog no bloqueante posterior al cierre:
  - revision legal formal;
  - deploy, backups, monitoring y estrategia de produccion;
  - hardening de sesiones/tokens antes de produccion;
  - storage externo para adjuntos/PDF;
  - retencion/limpieza de tokens, logs y auditoria;
  - reportes detallados y exportaciones Excel/PDF;
  - portal publico e integraciones externas;
  - permisos finos en guards;
  - enforcement transversal de clientes bloqueados si se decide.

### Hito 30.6 - QA integral de privacidad

- Objetivo:
  - cerrar QA tecnico del bloque MVP de privacidad sin abrir features nuevas.
- Verificaciones obligatorias:
  - `npx.cmd prisma validate`: OK.
  - `npx.cmd prisma migrate status`: OK; 30 migraciones al dia.
  - Backend `lint`, `build`, `db:check`, `test:regression` y `test:qa`: OK.
  - Frontend `lint` y `build`: OK.
  - `test:regression`: `216/216`.
  - Config safety: `5/5`.
- Busquedas de seguridad:
  - `passwordHash`, `tokenHash`, `jtiHash`, `storageKey`, `JWT` y `base64`
    aparecen como referencias esperadas en docs/prompts/Swagger o uso interno
    de adjuntos; no se detecto fuga obvia en frontend ni respuestas
    funcionales.
  - Frases de cumplimiento automatico aparecen solo como restricciones o
    negaciones documentales.
- QA API real con Auth activa:
  - `GET/PATCH /business-settings` valido `privacySettings`; `PATCH` por
    `STAFF` devuelve `403`.
  - `POST/GET /privacy-requests`, detalle, exportacion JSON, error sin
    `customerId`, bloqueo y anonimizacion validados contra API real.
  - Exportacion no contiene `passwordHash`, `tokenHash`, `jtiHash`,
    `storageKey`, `JWT` ni `base64`.
  - Bloqueo marca `BLOCKED`; anonimizacion marca `ANONYMIZED` y limpia el
    registro maestro actual. Sujeto, cita y ficha vinculados siguen
    consultables.
- QA UI:
  - Login ADMIN y `/privacy-requests` cargan correctamente.
  - Creacion de solicitud desde UI OK.
  - `STAFF` no ve navegacion `Privacidad` y por URL directa recibe bloqueo
    visual de rol ADMIN.
  - Responsive `390x760` sin overflow horizontal global.
  - Consola sin errores relevantes.
- Documentacion/matriz:
  - README, roadmap, security checklist, modelo/catalogo de privacidad, setup
    log y handoff central actualizados.
  - `docs/VetLite_QA_Test_Cases.xlsx` agrega casos `H30.5A-001` a
    `H30.6-007` en la hoja `Hito 30 Privacidad`.
- Backlog no bloqueante:
  - enforcement transversal de clientes bloqueados;
  - revision legal formal;
  - exportaciones Excel/PDF;
  - portal publico de solicitudes;
  - notificaciones/email;
  - clasificacion de campos personalizados por sensibilidad;
  - anonimizacion mas profunda por preset/rubro.

## 2026-07-04

### Hito 30.5B - frontend MVP de bloqueo y anonimizacion

- Frontend:
  - `frontend/src/api/vetlite-api.ts` agrega tipos de privacidad del cliente y
    funciones `blockPrivacyRequestCustomer` /
    `anonymizePrivacyRequestCustomer`.
  - `/privacy-requests` agrega seccion `Acciones de datos` en el detalle.
  - Muestra estado de privacidad del cliente cuando esta disponible.
  - Bloquea acciones si la solicitud no tiene `customerId`.
  - Usa confirmaciones explicitas antes de llamar los endpoints sensibles.
  - Muestra carga, exito y errores por accion.
  - Invalida solicitudes, detalle, clientes y tutores tras terminar.
  - Tras anonimizar, actualiza la cache de clientes para evitar seguir
    mostrando nombre/contacto maestro antiguo mientras llega el refetch.
- UX/seguridad:
  - Advertencia visible: las acciones afectan el registro maestro actual,
    historicos y snapshots pueden conservarse por trazabilidad y requiere
    validacion legal.
  - Mapeo claro de errores `PRIVACY_REQUEST_CUSTOMER_REQUIRED`,
    `PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED`,
    `PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED`,
    `PRIVACY_REQUEST_CUSTOMER_NOT_FOUND` y `PRIVACY_REQUEST_NOT_FOUND`.
- Fuera de alcance respetado:
  - No backend nuevo, no portal publico, no emails, no borrado fisico.
  - No se modifican snapshots historicos ni se agrega flujo legal definitivo.
  - No hay enforcement transversal de clientes `BLOCKED`.

### Hito 30.5A - backend MVP de bloqueo y anonimizacion

- Prisma:
  - Enum `TutorPrivacyStatus` con `ACTIVE`, `BLOCKED` y `ANONYMIZED`.
  - `Tutor` agrega `privacyStatus`, fechas/actores de bloqueo y
    anonimizacion, y `privacyActionSourceRequestId`.
  - Migracion `20260704163817_add_customer_privacy_actions`.
- Backend:
  - Endpoints ADMIN-only:
    `POST /privacy-requests/:id/block-customer` y
    `POST /privacy-requests/:id/anonymize-customer`.
  - Ambos exigen JWT, rol `ADMIN`, solicitud existente y `customerId`.
  - Las acciones corren en transaccion y derivan actor desde JWT.
  - Bloqueo operativo marca el registro maestro como `BLOCKED` sin modificar
    nombre, email, telefono, direccion ni notas.
  - Anonimizacion MVP del registro maestro deja `Cliente Anonimizado`, limpia
    email/direccion/notas y usa telefono obligatorio neutro `Anonimizado`.
  - Respuestas de `tutors/customers` exponen `privacyStatus` y trazabilidad de
    accion de forma controlada.
- Auditoria:
  - `privacy_request.customer_blocked`.
  - `privacy_request.customer_anonymized`.
  - Metadata minima con IDs, actor, estado previo/nuevo y `requestId`, sin PII
    completa, contenido clinico, snapshots, hashes, tokens ni `storageKey`.
- Regression:
  - `PRV-017` a `PRV-025` cubren creacion de solicitudes de accion, bloqueo
    `STAFF`, solicitud sin cliente, solicitud inexistente, bloqueo,
    anonimizacion, doble accion incompatible, preservacion de historicos y
    auditoria segura.
- Fuera de alcance respetado:
  - No frontend, no portal publico, no emails, no borrado fisico.
  - No se borran ventas, pagos, caja, cotizaciones, atenciones, documentos,
    adjuntos, auditoria ni snapshots.
  - Historicos y snapshots pueden conservarse por trazabilidad; requiere
    validacion legal.

## 2026-07-03

### Hito 30.4B - frontend de exportacion de datos personales

- Objetivo:
  - agregar en `/privacy-requests` una accion administrativa para descargar la
    exportacion JSON generada por `GET /privacy-requests/:id/export`;
  - mantener lenguaje prudente y no prometer cumplimiento legal automatico.
- Frontend:
  - `frontend/src/api/vetlite-api.ts` agrega `exportPrivacyRequestData`, usando
    `fetch` con Bearer token, parseo seguro de errores y generacion de Blob
    JSON desenvelopado para archivo descargable;
  - `frontend/src/pages/PrivacyRequestsPage.tsx` muestra
    `Descargar exportacion JSON` en el detalle de solicitudes con
    `customerId`;
  - solicitudes sin cliente vinculado muestran
    `La solicitud necesita un cliente vinculado para exportar datos.`;
  - la UI muestra estados de descarga, descarga iniciada y errores simples.
- Seguridad/privacidad:
  - no se guarda el paquete exportado en `localStorage`;
  - no se imprime el JSON completo en consola;
  - no se renderiza el JSON completo en la interfaz;
  - se conserva la advertencia de gestion operativa y se agrega la nota de
    revision/validacion legal antes de entrega formal.
- QA Excel:
  - `docs/VetLite_QA_Test_Cases.xlsx` agrega casos manuales `H30.4B-001` a
    `H30.4B-005`.
- Fuera de alcance respetado:
  - no backend nuevo;
  - no Excel/PDF;
  - no email ni portal publico;
  - no bloqueo, supresion ni anonimizacion.

### Hito 30.4A - backend de exportacion de datos personales

- Objetivo:
  - implementar un backend MVP para exportacion JSON de datos personales
    asociados a una solicitud de titular.
  - mantener alcance sin frontend, CSV, Excel, PDF, archivo persistente,
    emails, endpoint publico, bloqueo, supresion ni anonimizacion.
- Backend:
  - `GET /privacy-requests/:id/export` protegido por JWT y rol `ADMIN`.
  - Reutiliza `PrivacyRequestsService`.
  - Solicitud inexistente responde `404 PRIVACY_REQUEST_NOT_FOUND`.
  - Solicitud sin `customerId` responde
    `400 PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED`.
  - Respuesta JSON versionada `1.0` con `generatedAt`, solicitud, titular,
    contexto, secciones y `excluded`.
- Secciones incluidas:
  - `customer`;
  - `subjects`;
  - `bookings`;
  - `subjectRecords`;
  - `reminders`;
  - `workSessions`;
  - `quotes`;
  - `sales`;
  - `payments`;
  - `documents` como metadata sin snapshot;
  - `attachments` como metadata sin localizador interno ni bytes;
  - `privacyRequests` del mismo cliente sin notas internas.
- Seguridad/privacidad:
  - No expone `passwordHash`, `tokenHash`, `jtiHash`, JWT plano,
    `storageKey`, binarios, base64, snapshots completos de documentos ni
    metadata cruda de auditoria.
  - Referencias/notas/motivos libres de pagos quedan fuera por posible
    contenido bancario o de tarjeta.
  - Valores personalizados quedan fuera hasta contar con clasificacion por
    campo.
  - Auditoria `privacy_request.export_generated` guarda IDs, actor,
    `requestId` y conteos por seccion, sin datos personales completos.
- Regression:
  - `backend/scripts/regression-suite.ts` agrega casos `PRV-012` a `PRV-016`
    para exportacion ADMIN, secciones, campos prohibidos, solicitud sin
    cliente, solicitud inexistente y auditoria segura.
- Documentacion actualizada:
  - `README.md`.
  - `docs/PRIVACY_DATA_PROTECTION_MODEL.md`.
  - `docs/PRIVACY_DATA_CATALOG.md`.
  - `docs/ROADMAP.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.
- Reglas respetadas:
  - exportacion operativa preparada tecnicamente;
  - requiere validacion legal antes de entrega formal;
  - sin promesa de cumplimiento legal automatico;
  - sin commit.

### Hito 30.1 - catalogo tecnico de finalidades de datos personales

- Objetivo:
  - crear un catalogo tecnico por entidad/campo para finalidades de datos
    personales.
  - mantener alcance documental, sin backend/frontend funcional, Prisma,
    migraciones, permisos ni `.env`.
- Contexto revisado:
  - `docs/PRIVACY_DATA_PROTECTION_MODEL.md`.
  - `docs/GUIA_PRIVACIDAD_DATOS_LITECORE.docx`.
  - `backend/prisma/schema.prisma` y modulos backend de usuarios, tutores,
    mascotas, atenciones, fichas, ventas, pagos, caja, campos personalizados,
    adjuntos y documentos.
- Documento central creado:
  - `docs/PRIVACY_DATA_CATALOG.md`.
- Contenido:
  - criterios de clasificacion.
  - matriz por entidad/campo con finalidad, origen, obligatoriedad, roles,
    exportacion, retencion, bloqueo/anonimizacion, riesgos y validacion legal.
  - reglas de minimizacion, exportacion futura, bloqueo/anonimizacion futura y
    campos excluidos de logs/reportes/exportaciones normales.
  - checklist para nuevas features.
- QA:
  - `docs/VetLite_QA_Test_Cases.xlsx` agrega la hoja `Hito 30 Privacidad` con
    casos manuales de logs, secretos, campos personalizados, exportacion,
    bloqueo/anonimizacion, adjuntos/documentos y reportes/dashboard.
- Documentacion actualizada:
  - `README.md`.
  - `docs/PRIVACY_DATA_PROTECTION_MODEL.md`.
  - `docs/ROADMAP.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.

### Hito 30.0 - diagnostico tecnico de privacidad y datos personales

- Objetivo:
  - crear el diagnostico tecnico de privacidad y datos personales para
    LiteCore/VetLite.
  - mantener alcance documental, sin backend/frontend funcional, Prisma,
    migraciones, permisos ni `.env`.
- Contexto revisado:
  - `docs/GUIA_PRIVACIDAD_DATOS_LITECORE.docx`.
  - fuentes institucionales: Ley 21.719 en BCN y guia practica de Gobierno
    Digital.
- Documento central creado:
  - `docs/PRIVACY_DATA_PROTECTION_MODEL.md`.
- Contenido:
  - inventario de datos personales directos, indirectos, potencialmente
    sensibles, secretos tecnicos y datos financieros/comerciales.
  - clasificacion por entidad/modelo.
  - mapa de pantallas y endpoints que tratan datos personales.
  - riesgos actuales: logs, metadata, custom fields, adjuntos, snapshots,
    exportaciones, permisos `STAFF`, retencion, reportes e integraciones
    futuras.
  - estrategias de minimizacion, auditoria, derechos de titulares,
    bloqueo/anonimizacion, retencion, proveedores, politica configurable y QA.
  - plan MVP propuesto 30.1 a 30.7.
- Documentacion actualizada:
  - `README.md`.
  - `docs/ROADMAP.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/REUSABLE_SYSTEMS.md`.
  - `docs/DOMAIN_MODEL.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.
- Limites respetados:
  - sin cambios en `backend/prisma/schema.prisma`;
  - sin migraciones;
  - sin backend funcional;
  - sin frontend funcional;
  - sin cambios de permisos existentes;
  - sin tocar `.env`;
  - sin cambios en Excel QA porque no se agregaron casos manuales ejecutables.

### Hito 29.2 - frontend dashboard operativo

- Objetivo:
  - conectar `/` con `GET /reports/dashboard`.
  - mantener alcance sin endpoints nuevos, Prisma, migraciones,
    exportaciones ni reportes detallados.
- Frontend:
  - `frontend/src/api/vetlite-api.ts` agrega tipos de dashboard y
    `getDashboard(date?: string)`.
  - `frontend/src/pages/DashboardPage.tsx` muestra estado del dia, rango,
    hora de generacion, caja, ventas/pagos, inventario, operaciones,
    notificaciones y sesion desde el endpoint agregado.
  - `frontend/src/styles.css` agrega estilos acotados para grilla operativa,
    filtro de fecha, listas compactas y responsive.
- Reglas respetadas:
  - ventas pendientes se muestran como saldo pendiente, no como ingreso
    confirmado.
  - diferencias de caja y efectivo esperado solo se renderizan si el backend
    los entrega.
  - campos `null` por permisos se muestran como `No disponible para tu rol`.
  - no se exponen `storageKey`, snapshots completos, metadata sensible,
    contenido clinico, JWT ni `passwordHash`.
- Verificaciones ejecutadas:
  - backend `npm.cmd run lint`: OK.
  - backend `npm.cmd run build`: OK.
  - backend `npm.cmd run db:check`: OK.
  - backend `npm.cmd run test:regression`: `188/188`.
  - backend `npm.cmd run test:qa`: OK, regression `188/188` y config safety
    `5/5`.
  - frontend `npm.cmd run lint`: OK.
  - frontend `npm.cmd run build`: OK, con warning Vite conocido por chunk
    mayor a 500 kB.
  - QA navegador con API `AUTH_ENABLED=1` y frontend temporal:
    - login ADMIN `admin@vetlite.local`: OK.
    - `/` carga dashboard operativo con caja, ventas/pagos, inventario,
      operaciones y notificaciones.
    - desktop sin errores ni warnings de consola y sin overflow horizontal.
    - responsive `390x760` sin overflow horizontal global.
  - No se crearon datos QA nuevos.

### Hito 29.1 - backend dashboard operativo

- Objetivo:
  - implementar backend MVP read-only `GET /reports/dashboard`.
  - mantener el alcance sin frontend, exportaciones, reportes detallados,
    Prisma, migraciones ni dependencias.
- Backend:
  - se agrego `backend/src/reports/`.
  - `ReportsModule` queda registrado en `AppModule`.
  - `GET /reports/dashboard` acepta `date=YYYY-MM-DD`.
  - si `date` se omite, usa el dia actual UTC del servidor.
  - el rango usa inicio inclusivo y fin exclusivo.
- Respuesta:
  - `cash`: caja abierta, estado, ultima caja cerrada y datos sensibles
    enmascarados para `STAFF`.
  - `sales`: ventas confirmadas por `confirmedAt`, pendientes por `issuedAt` y
    saldo pendiente separado.
  - `payments`: pagos activos por `receivedAt` y pagos anulados por `voidedAt`
    como conteo/monto separado.
  - `inventory`: bajo stock, sin stock, stock negativo y ajustes recientes, sin
    costos.
  - `operations`: citas del dia por estado y atenciones en curso o cerradas.
  - `notifications`: agregados de no leidas por severidad accionable y
    categoria, sin metadata.
- Permisos:
  - `ADMIN` recibe vista completa.
  - `STAFF` recibe variante acotada: ventas/pagos propios o asignados,
    atenciones asignadas, caja sin efectivo esperado ni diferencias.
- Regression:
  - `backend/scripts/regression-suite.ts` agrega `RPT-001` a `RPT-007`.
- Verificaciones ejecutadas:
  - backend `npm.cmd run lint`: OK.
  - backend `npm.cmd run build`: OK.
  - backend `npm.cmd run db:check`: OK.
  - backend `npm.cmd run test:regression`: `188/188`.
  - backend `npm.cmd run test:qa`: OK, regression `188/188` y config safety
    `5/5`.
  - frontend `npm.cmd run lint`: OK.
  - frontend `npm.cmd run build`: OK, con warning Vite conocido por chunk
    mayor a 500 kB.
  - `git diff --check`: OK, solo avisos de CRLF.
  - `git status --short`: revisado.
- Documentacion actualizada:
  - `README.md`.
  - `docs/REPORTS_DASHBOARD_MODEL.md`.
  - `docs/REPORTING_AND_METRICS.md`.
  - `docs/ROADMAP.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/SETUP_LOG.md`.
  - `docs/CHAT_HANDOFF.md`.
- Limites respetados:
  - sin frontend;
  - sin exportaciones;
  - sin `/reports/sales`, `/reports/cash`, `/reports/inventory` ni
    `/reports/operations`;
  - sin tablas ni migraciones Prisma;
  - sin Excel QA porque los casos agregados son automatizados.

### Hito 29.0 - diseno tecnico de reportes y dashboard operativo

- Objetivo:
  - definir dashboard operativo, reportes MVP, permisos, fuentes de datos,
    endpoints futuros, privacidad, exportaciones y QA de exactitud.
  - mantener el alcance documental, sin Prisma, migraciones, backend funcional,
    frontend funcional ni dependencias.
- Documento central creado:
  - `docs/REPORTS_DASHBOARD_MODEL.md`.
- Decisiones:
  - dashboard MVP del dia con caja, ventas, pagos, agenda/atenciones,
    notificaciones e inventario.
  - reportes priorizados: dashboard diario, comercial, caja, inventario y
    operativo.
  - `ADMIN` ve reportes completos futuros; `STAFF` queda acotado a datos
    operativos sin costos, margen, diferencias financieras historicas amplias,
    referencias completas ni exportaciones personales.
  - endpoints futuros propuestos:
    `GET /reports/dashboard`, `/reports/sales`, `/reports/cash`,
    `/reports/inventory` y `/reports/operations`.
  - exportaciones futuras requieren auditoria y `exports.personal_data` cuando
    incluyan datos personales.
- Documentacion actualizada:
  - `README.md`.
  - `docs/ROADMAP.md`.
  - `docs/REPORTING_AND_METRICS.md`.
  - `docs/ROLE_PERMISSION_MODEL.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.
- Limites respetados:
  - sin cambios en `backend/prisma/schema.prisma`;
  - sin migraciones;
  - sin backend/frontend funcional;
  - sin dependencias nuevas;
  - sin cambios en Excel QA porque no se agregaron casos manuales ejecutables
    todavia.

### Hito 28.4 - QA integral de notificaciones

- Objetivo:
  - validar API protegida, visibilidad por usuario/rol/global `ADMIN`,
    acciones `read`/`dismiss`, centro frontend, reglas automaticas,
    idempotencia, auditoria y metadata segura.
  - mantener el alcance sin email, WhatsApp, SMS, webhooks, preferencias, cron
    real, scheduler complejo ni UI de configuracion.
- QA base ejecutada:
  - `npx.cmd prisma validate`: OK.
  - `npx.cmd prisma migrate status`: OK, 27 migraciones al dia.
  - backend `npm.cmd run lint`: OK.
  - backend `npm.cmd run build`: OK.
  - backend `npm.cmd run db:check`: OK.
  - backend `npm.cmd run test:regression`: `181/181`.
  - backend `npm.cmd run test:qa`: OK, regression `181/181` y config safety
    `5/5`.
  - frontend `npm.cmd run lint`: OK.
  - frontend `npm.cmd run build`: OK, con warning Vite conocido de chunk mayor
    a 500 kB.
- QA HTTP adicional:
  - API temporal en `3144`, con usuarios/notificaciones QA aislados.
  - validado `401` sin token, login `ADMIN/STAFF`, visibilidad por rol,
    notificacion propia, exclusion de notificacion ajena y global `ADMIN` para
    `STAFF`, `read`, `dismiss`, `DISMISSED` terminal, filtros por estado,
    categoria y severidad, limite invalido `400` y respuesta sin secretos.
- QA auditoria:
  - se revisaron `notification.created`, `notification.read`,
    `notification.dismissed` y `notification_rules.synced`.
  - metadata sin JWT, `passwordHash`, tokens, `storageKey`, snapshots,
    referencias completas de pago, notas ni contenido clinico.
- QA navegador:
  - backend temporal en `3145` y frontend temporal en `5185`.
  - login `ADMIN`, campana visible, contador, panel abre/cierra, filtros,
    marcar como leida, descartar, estado vacio y consola sin errores.
  - responsive `390x760` sin overflow horizontal global y panel dentro del
    viewport.
  - login `STAFF` validado: ve su notificacion permitida y no ve las
    notificaciones QA de `ADMIN`.
- Excel QA:
  - `docs/VetLite_QA_Test_Cases.xlsx` no se edito porque la skill de
    spreadsheets requiere `@oai/artifact-tool` mediante loader de dependencias,
    y ese loader no estuvo expuesto en esta sesion. Se documento el bloqueo y
    no se forzo edicion insegura.
- Cierre:
  - datos QA temporales eliminados.
  - servidores QA apagados; puertos temporales quedaron sin listeners.
  - no hubo fixes funcionales, Prisma, migraciones ni funcionalidades nuevas.

### Hito 28.3 - reglas automaticas iniciales de notificaciones

- Objetivo:
  - crear reglas backend iniciales que generen notificaciones in-app usando el
    servicio existente.
  - mantener idempotencia, metadata segura y alcance acotado, sin canales
    externos ni scheduler persistente.
- Backend:
  - `backend/src/notifications/notification-rules.service.ts` agrega
    `NotificationRulesService`.
  - `runInitialNotificationRules()` ejecuta las reglas iniciales y registra
    `notification_rules.synced` con conteos seguros.
  - Metodos internos disponibles:
    `syncInventoryNotifications`, `syncReminderNotifications`,
    `syncBookingNotifications` y `syncSalesNotifications`.
  - Todas las reglas usan `createOrUpdateByDedupeKey`.
- Reglas MVP implementadas:
  - producto activo con `controlsStock=true` y bajo stock;
  - producto activo con `controlsStock=true` y sin stock;
  - recordatorio `PENDING` vencido;
  - cita `SCHEDULED` dentro de ventana fija de 24 horas;
  - venta `PENDING` creada hace mas de 7 dias.
- Privacidad:
  - destinatario MVP: `recipientRole: ADMIN`.
  - metadata acotada a IDs, fechas, cantidades, umbrales y flags seguros.
  - sin costos, proveedores, notas completas, motivos, referencias de pago,
    items completos, snapshots, `storageKey`, JWT, tokens ni contenido clinico.
- Regression:
  - se agregaron casos `NOTIF-RULE-001` a `NOTIF-RULE-006`.
  - cubren inventario bajo/sin stock, exclusion de producto sin control de
    stock, recordatorio vencido, cita proxima, venta pendiente antigua,
    idempotencia al repetir sync y metadata segura.
- QA ejecutada:
  - backend `npm.cmd run lint`: OK.
  - backend `npm.cmd run build`: OK.
  - backend `npm.cmd run db:check`: OK.
  - backend `npm.cmd run test:regression`: `181/181`.
  - backend `npm.cmd run test:qa`: OK, regression `181/181` y config safety
    `5/5`.
  - frontend `npm.cmd run lint`: OK.
  - frontend `npm.cmd run build`: OK, con warning Vite conocido de chunk
    mayor a 500 kB.
- Fuera de alcance respetado:
  - sin endpoint `POST /notifications/sync`;
  - sin cron real;
  - sin scheduler complejo;
  - sin email, WhatsApp, SMS, webhooks ni preferencias;
  - sin frontend nuevo;
  - sin migraciones Prisma.

## 2026-07-02

### Hito 28.2 - frontend centro de notificaciones

- Objetivo:
  - implementar centro de notificaciones in-app en frontend sobre la API
    interna existente.
  - mantener el alcance sin reglas automaticas, canales externos ni endpoints
    nuevos.
- Frontend:
  - `frontend/src/api/vetlite-api.ts` agrega tipos
    `NotificationCategory`, `NotificationSeverity`, `NotificationStatus`,
    `NotificationResponse` y `NotificationListFilter`.
  - agrega funciones `listNotifications`, `getNotification`,
    `markNotificationRead` y `dismissNotification`.
  - `frontend/src/components/NotificationCenter.tsx` agrega campana en topbar,
    contador de `UNREAD`, panel con filtros por estado/categoria/severidad,
    listado reciente y acciones `read`/`dismiss`.
  - `frontend/src/components/AppLayout.tsx` monta el centro en el topbar.
  - `frontend/src/styles.css` agrega estilos desktop/mobile para el panel y
    soporte responsive `390x760`.
- Privacidad:
  - la UI muestra titulo, resumen, categoria, severidad, fecha y estado.
  - no muestra metadata completa, `dedupeKey`, destinatarios ni IDs tecnicos.
- Fuera de alcance respetado:
  - sin backend nuevo;
  - sin creacion manual de notificaciones desde UI;
  - sin reglas automaticas;
  - sin email, WhatsApp, SMS, webhooks ni preferencias.
- QA:
  - frontend `npm.cmd run lint` OK.
  - frontend `npm.cmd run build` OK, con warning Vite conocido por chunk
    mayor a 500 kB.
  - backend `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd run db:check`,
    `npm.cmd run test:regression` y `npm.cmd run test:qa` OK.
  - regression quedo en `175/175`; config safety quedo en `5/5`.
  - QA navegador local con API temporal `127.0.0.1:3138` y frontend
    `127.0.0.1:5182`: login ADMIN temporal, campana, listado, filtro vacio,
    marcar como leida, descartar, responsive `390x760`, sin errores de
    consola ni overflow horizontal.
  - usuario y notificacion QA temporales eliminados al cierre.
  - matriz Excel QA no se modifico en esta sesion porque la skill de
    spreadsheet requiere runtime de authoring/render no expuesto; los casos
    manuales quedan documentados en el handoff.

### Hito 28.1 - backend MVP de notificaciones internas

- Objetivo:
  - implementar backend MVP de notificaciones internas in-app.
  - dejar listo un servicio interno reusable para reglas futuras, sin activar
    jobs ni canales externos.
- Backend:
  - se agrego modelo Prisma `Notification`.
  - se agregaron enums cerrados `NotificationCategory`,
    `NotificationSeverity` y `NotificationStatus`.
  - endpoints protegidos:
    - `GET /notifications`;
    - `GET /notifications/:id`;
    - `PATCH /notifications/:id/read`;
    - `PATCH /notifications/:id/dismiss`.
  - visibilidad conservadora:
    - destinatario directo por `recipientUserId`;
    - destinatario por `recipientRole` solo si no hay usuario directo;
    - notificaciones globales sin destinatario solo visibles para `ADMIN`.
  - servicio interno `NotificationsService` con `createNotification` y
    `createOrUpdateByDedupeKey`.
  - `dedupeKey` queda unico para evitar duplicados futuros.
  - `metadata` se sanitiza y acota para evitar secretos, tokens, storage keys,
    snapshots o contenido sensible.
- Auditoria:
  - `notification.created`;
  - `notification.read`;
  - `notification.dismissed`.
  - los eventos guardan IDs, categoria, severidad, estado y destinatario; no
    guardan `title`, `summary` ni metadata completa.
- Regression:
  - se agregaron casos `NOTIF-001` a `NOTIF-006` en
    `backend/scripts/regression-suite.ts`.
- Fuera de alcance respetado:
  - sin frontend;
  - sin email, WhatsApp, SMS, webhooks ni proveedores externos;
  - sin jobs automaticos;
  - sin reglas automaticas de stock, citas, ventas o recordatorios.

### Hito 28.0 - diseno tecnico de notificaciones y automatizaciones

- Objetivo:
  - disenar el sistema reusable de notificaciones y automatizaciones de
    LiteCore, con VetLite como preset inicial, sin implementar codigo todavia.
- Documento central creado:
  - `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`.
- Decisiones:
  - MVP recomendado: notificaciones internas in-app primero.
  - Canales externos `EMAIL`, `WHATSAPP`, `SMS` y `WEBHOOK` quedan para fases
    futuras con configuracion explicita por negocio.
  - `ActivityLog` sigue siendo historial visible y `SystemEvent` sigue siendo
    auditoria; `Notification` futuro sera una bandeja accionable con estado
    leido/no leido.
  - Severidades propuestas: `INFO`, `ACTION_REQUIRED`, `WARNING` y
    `CRITICAL`.
  - Categorias propuestas: agenda, recordatorios, inventario, ventas/pagos,
    caja, documentos, seguridad y sistema.
  - Modelos propuestos: `Notification` para MVP, `NotificationRule`,
    `NotificationDelivery` y `AutomationJob` para fases posteriores.
  - Reglas MVP priorizadas: stock bajo/sin stock, recordatorio vencido, cita
    proxima no confirmada y venta pendiente antigua.
  - Automatizaciones que muten datos deben ser idempotentes y auditarse con
    `SystemEvent`; si afectan entidad visible, tambien con `ActivityLog`.
- Documentacion actualizada:
  - `README.md`.
  - `docs/ROADMAP.md`.
  - `docs/REUSABLE_SYSTEMS.md`.
  - `docs/OPERATIONAL_ARCHITECTURE.md`.
  - `docs/DOMAIN_MODEL.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.
- Limites respetados:
  - sin cambios en `backend/prisma/schema.prisma`;
  - sin migraciones;
  - sin backend funcional;
  - sin frontend funcional;
  - sin dependencias nuevas;
  - sin cambios en Excel QA porque no se agregaron casos manuales ejecutables.

## 2026-07-01

### Hito 26.6G - Backfill controlado de enums LiteCore

- Objetivo:
  - ejecutar un backfill controlado de valores legacy
    `TUTOR/PET/APPOINTMENT/CLINICAL_RECORD` hacia aliases LiteCore
    `CUSTOMER/SUBJECT/BOOKING/SUBJECT_RECORD` en columnas consultables.
- Script agregado:
  - `backend/scripts/litecore-enum-backfill.ts`.
  - Comando: `npm.cmd run backfill:litecore-enum`.
  - Sin `--apply`, el script corre como dry-run.
  - Con `--apply`, revalida colisiones dentro de una transaccion
    `Serializable`.
- Validaciones bloqueantes:
  - sin colisiones `CustomFieldDefinition.entityType + key`;
  - sin duplicados `CustomFieldValue.fieldDefinitionId + entityType +
    entityId`;
  - sin conflictos de foto primaria `PET/SUBJECT`.
- Resultado del apply local:
  - `CustomFieldDefinition`: 1 fila migrada de `PET` a `SUBJECT`.
  - `CustomFieldValue`: 1 fila migrada de `PET` a `SUBJECT`.
  - `Attachment`: 0 filas legacy.
  - `GeneratedDocument.entityType`: 0 filas legacy.
  - `GeneratedDocument.relatedEntityType`: 0 filas legacy.
  - `ActivityLog`: 152 filas migradas hacia aliases LiteCore.
- Postflight:
  - `npm.cmd run preflight:litecore-enum-backfill` quedo con 0 legacy en
    todas las columnas migradas.
  - Las acciones historicas `tutor.*`, `pet.*`, `appointment.*` y
    `clinical_record.*` siguen intactas como `ActivityLog.action`.
- Verificaciones ejecutadas:
  - `docker compose up -d`: PostgreSQL healthy.
  - `npm.cmd run db:check`: OK.
  - `npx.cmd prisma validate`: OK, con warning conocido de
    `package.json#prisma` deprecado.
  - `npm.cmd run preflight:litecore-enum-backfill`: OK antes y despues.
  - `npm.cmd run backfill:litecore-enum -- --dry-run`: OK sin mutar.
  - `npm.cmd run backfill:litecore-enum -- --apply`: OK.
  - Segunda ejecucion de `npm.cmd run backfill:litecore-enum -- --apply`:
    OK, 0 filas actualizadas.
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - Backend `npm.cmd run test:regression`: `138/138`.
  - Backend `npm.cmd run test:qa`: OK, regression `138/138` y config safety
    `5/5`.
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con warning Vite conocido de chunk mayor
    a 500 kB.
- QA navegador:
  - No se ejecuto en este hito porque no hubo cambios de UI ni de API
    funcional; el alcance fue script/datos locales y quedo cubierto por
    preflight, lint/build, regresion y test:qa.
- Documentacion actualizada:
  - `README.md`.
  - `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`.
  - `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`.
  - `docs/LITECORE_MIGRATION_PLAN.md`.
  - `docs/ROADMAP.md`.
  - `docs/SETUP_LOG.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SECURITY_CHECKLIST.md`.
- Limites respetados:
  - sin migracion Prisma;
  - sin cambios Prisma schema;
  - sin retirar valores legacy de enums;
  - sin reescribir snapshots;
  - sin tocar `ActivityLog.action`, `ActivityLog.title`,
    `ActivityLog.description`, `ActivityLog.metadata` ni `SystemEvent`;
  - sin cambios `.env`;
  - sin commit.

### Hito 26.6F - Preflight de backfill de enums LiteCore

- Objetivo:
  - crear un diagnostico ejecutable antes de un futuro backfill de enums
    LiteCore, sin modificar datos existentes.
- Documento central creado:
  - `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md`.
- Script read-only agregado:
  - `backend/scripts/litecore-enum-backfill-preflight.ts`.
  - Comando: `npm.cmd run preflight:litecore-enum-backfill`.
- El script reporta:
  - conteos por `entityType` en `CustomFieldDefinition`, `CustomFieldValue`,
    `Attachment`, `GeneratedDocument` y `ActivityLog`;
  - conteos por `relatedEntityType` en `GeneratedDocument`;
  - colisiones de `CustomFieldDefinition` por pares legacy/LiteCore con la
    misma `key`;
  - valores legacy sin definicion o duplicados potenciales;
  - adjuntos legacy por categoria;
  - conflictos de mas de una foto primaria entre `PET/SUBJECT`;
  - archivos faltantes en `backend/uploads`;
  - acciones legacy por tipo en `ActivityLog`.
- Resultado local del preflight:
  - `CustomFieldDefinition`: 1 legacy `PET`, sin colision `PET -> SUBJECT`.
  - `CustomFieldValue`: 1 legacy `PET`, sin duplicado post-mapeo.
  - `Attachment`: 0 legacy, sin conflictos de foto primaria ni archivos
    faltantes.
  - `GeneratedDocument`: 0 legacy en `entityType` y `relatedEntityType`.
  - `ActivityLog`: 152 filas legacy en `entityType`.
- Decision tecnica:
  - no hacer backfill en este hito;
  - migrar custom fields en un hito posterior solo si el preflight sigue
    limpio;
  - mantener `GeneratedDocument.snapshot` intacto;
  - no reescribir `ActivityLog.action`;
  - no migrar `SystemEvent`.
- Documentacion actualizada:
  - `README.md`.
  - `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`.
  - `docs/LITECORE_MIGRATION_PLAN.md`.
  - `docs/ROADMAP.md`.
  - `docs/SETUP_LOG.md`.
  - `docs/CHAT_HANDOFF.md`.
- Limites respetados:
  - sin backfill;
  - sin migraciones;
  - sin cambios Prisma schema;
  - sin cambios frontend funcional;
  - sin snapshots tocados;
  - sin commit.

## 2026-06-24

### Hito 26.3 - plan tecnico de migracion LiteCore

- Documento central agregado:
  - `docs/LITECORE_MIGRATION_PLAN.md`.
- Objetivo:
  - definir el plan tecnico exacto para migrar nombres y estructura VetLite
    hacia una base LiteCore mas generica sin implementar codigo todavia.
- Matriz de renombres documentada:
  - `Tutor -> Customer`.
  - `Pet -> Subject`.
  - `Appointment -> Booking`.
  - `ClinicalRecord -> SubjectRecord`.
  - `Reminder`, `WorkSession`, `Service`, `Product`, `Quote` y `Sale` se
    mantienen por ahora.
- Decisiones tecnicas recomendadas:
  - migrar por bloques, no todo de una vez;
  - preservar VetLite como preset VET con labels visibles veterinarios;
  - mantener tablas fisicas al inicio cuando sea posible usando mapping Prisma;
  - no reescribir migraciones historicas;
  - migrar enums polimorficos con aliases temporales y conversion de datos;
  - evaluar aliases temporales para `/tutors`, `/pets`, `/appointments` y
    `/clinical-records` antes de retirar rutas antiguas.
- Impactos documentados:
  - Prisma, relaciones, indices, constraints, triggers, seed y migraciones;
  - enums `CustomFieldEntityType`, `AttachmentEntityType`,
    `ActivityLogEntityType`, `DocumentEntityType`, `SaleSourceType`,
    `SaleItemSourceType` e `InventoryMovementSourceType`;
  - backend, rutas API, frontend, preset/config, regression suite, Excel QA,
    riesgos y criterios de exito.
- Documentacion relacionada actualizada:
  - `README.md`.
  - `docs/LITECORE_STRATEGY.md`.
  - `docs/ROADMAP.md`.
  - `docs/DOMAIN_MODEL.md`.
  - `docs/REUSABLE_SYSTEMS.md`.
  - `docs/OPERATIONAL_ARCHITECTURE.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.
- Limites respetados:
  - no se modifico Prisma;
  - no se crearon migraciones;
  - no se modifico backend/frontend funcional;
  - no se instalaron dependencias;
  - no se ejecutaron servidores;
  - no se hizo commit.
- Proximo foco recomendado:
  - Hito 26.4A: preset VET y registry de labels/navegacion sin cambiar tablas.

### Hito 26.2 - estrategia LiteCore y preset VetLite

- Documento central agregado:
  - `docs/LITECORE_STRATEGY.md`.
- Decision estrategica:
  - VetLite deja de ser el centro tecnico del modelo.
  - LiteCore pasa a ser la base reusable multi-rubro.
  - VetLite queda como primer preset vertical `VET`.
  - El objetivo no es reescribir todo, sino ordenar lo existente para hacerlo
    mas reusable.
- Principios documentados:
  - core fijo y mantenible;
  - presets para lenguaje, modulos y defaults;
  - campos personalizados para variaciones por cliente;
  - modulos especificos solo cuando una regla real lo justifique;
  - no sobregeneralizar;
  - no convertir todo en JSON libre;
  - preservar funcionalidad existente;
  - migrar por bloques pequenos con regresion.
- Naming recomendado:
  - `Tutor -> Customer`.
  - `Pet -> Subject`.
  - `Appointment -> Booking`.
  - `ClinicalRecord -> SubjectRecord`.
  - `Reminder` se mantiene por ahora, con `FollowUp` como alternativa futura.
  - `WorkSession`, `Service`, `Product`, `Quote` y `Sale` se mantienen.
- Preset VetLite:
  - labels visibles: Tutor, Mascota, Cita, Ficha clinica, Atencion, Servicio,
    Producto, Cotizacion, Venta y Recordatorio.
  - se documentaron modulos activos sugeridos, campos/custom fields sugeridos y
    reglas veterinarias que no deben contaminar LiteCore.
- Presets futuros documentados a nivel conceptual:
  - `RETAIL`, `SALON`, `TECH_SERVICE`, `HEALTH/DENTAL` y `ACADEMY`.
- Limites respetados:
  - no se modifico Prisma;
  - no se crearon migraciones;
  - no se modifico backend/frontend funcional;
  - no se implementaron endpoints, pantallas ni tests nuevos;
  - no se instalaron dependencias;
  - no se hizo commit.
- Documentacion relacionada actualizada:
  - `README.md`.
  - `docs/ROADMAP.md`.
  - `docs/DOMAIN_MODEL.md`.
  - `docs/REUSABLE_SYSTEMS.md`.
  - `docs/OPERATIONAL_ARCHITECTURE.md`.
  - `docs/OPERATIONAL_LINKS_MODEL.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.
- Secuencia recomendada:
  - Hito 26.3: plan tecnico de migracion LiteCore detallado.
  - Hito 26.4: renombre backend/Prisma por bloque.
  - Hito 26.5: renombre frontend/rutas/componentes por bloque.
  - Hito 26.6: QA global post migracion.
  - Luego retomar ventas frontend, pagos/caja, dashboard/reportes.

## 2026-06-22

### VetLite Hito 26.1 - backend base de Ventas sin Pagos/Caja

- Prisma y migracion:
  - `Sale`, `SaleItem` y enums de venta agregados.
  - `BusinessSettings.salesModuleEnabled` agregado y expuesto en configuracion
    de modulos.
  - `ActivityLogEntityType.SALE` agregado para historial visible.
- Backend `/sales`:
  - venta directa `DRAFT` o `PENDING` con servicios, productos e items
    manuales;
  - listado y detalle protegidos por JWT/roles;
  - conversion desde `Quote` aceptada, marcando la cotizacion como
    `CONVERTED`;
  - conversion desde `WorkSession` completada, copiando servicios realizados y
    productos usados sin doble descuento;
  - confirmacion transaccional con bloqueo de producto y `SALE_OUT` para
    productos controlados;
  - cancelacion de `DRAFT`/`PENDING`;
  - anulacion `ADMIN` de venta confirmada con `SALE_VOID` solo para items que
    crearon `SALE_OUT`.
- Seguridad y permisos:
  - `ADMIN` puede operar ventas y anular ventas confirmadas.
  - `STAFF` puede operar ventas propias o vinculadas a atenciones asignadas,
    pero no anular ventas confirmadas.
  - `@RequiresBusinessModule('sales')` protege el modulo.
- Auditoria:
  - `sale.created`, `sale.confirmed`, `sale.cancelled`, `sale.voided`,
    `inventory.sale_out` e `inventory.sale_void` registrados en
    `SystemEvent`/`ActivityLog` con metadata segura.
- QA automatizado:
  - regresion ampliada con casos `SAL-001` a `SAL-011`.
  - `SET-005` cubre tambien modulo `sales` desactivado.
- QA manual/documental:
  - hoja `Hito 26 Ventas Pagos Caja` actualizada en
    `docs/VetLite_QA_Test_Cases.xlsx` con casos 26.1 y casos de pagos/caja
    marcados como hito posterior.
- Limites respetados:
  - no se implementaron pagos, abonos, caja diaria, comprobantes tributarios,
    SII, pasarelas ni frontend de ventas.
  - no se hizo commit.

### VetLite Hito 26.0 - diseno tecnico de Ventas, Pagos y Caja

- Documento central agregado:
  - `docs/SALES_PAYMENTS_CASH_MODEL.md`.
- Conceptos definidos:
  - `Sale`, `SaleItem`, `Payment`, `CashSession`, `CashMovement`, anulacion o
    reversa, metodos de pago, estados de venta, estados de pago y relaciones
    con cotizacion, atencion, cliente/tutor/mascota e inventario.
- Flujos MVP documentados:
  - venta directa sin atencion;
  - venta desde cotizacion aceptada;
  - venta desde atencion completada;
  - venta mixta;
  - pago total;
  - pago parcial/abono;
  - venta pendiente;
  - anulacion de venta;
  - anulacion de pago;
  - cierre de caja diario;
  - movimiento manual de caja.
- Decisiones de stock:
  - venta directa confirmada descuenta stock con `SALE_OUT`;
  - venta pendiente no descuenta ni reserva stock;
  - venta desde atencion no vuelve a descontar productos ya movidos por
    `WorkSessionProduct`;
  - productos sin control de stock se venden sin movimiento;
  - stock insuficiente bloquea confirmacion mientras `allowNegativeStock=false`.
- Decisiones de dinero/caja:
  - pagos viven separados de ventas;
  - abonos son multiples `Payment`;
  - saldo se calcula desde pagos no anulados;
  - pagos no se borran, se anulan con motivo;
  - caja abierta se recomienda como requisito para cobrar en MVP;
  - metodos iniciales: efectivo, tarjeta, transferencia y otro, sin pasarelas ni
    datos sensibles de tarjeta.
- Modelos Prisma propuestos solo en documentacion:
  - `Sale`, `SaleItem`, `Payment`, `CashSession`, `CashMovement` y enums
    asociados.
- Endpoints futuros propuestos:
  - `/sales`, `/sales/:id/payments`, `/payments/:id/void`,
    `/cash-sessions/open`, `/cash-sessions/:id/close`,
    `/cash-sessions/current`, `/cash-movements`,
    `/sales/dashboard-summary`.
- Pantallas futuras propuestas:
  - Venta / Caja, Historial de ventas, Detalle de venta, Pagos pendientes,
    Caja diaria, Cierre de caja y Dashboard financiero basico.
- Auditoria definida:
  - `sale.created`, `sale.cancelled`, `payment.created`, `payment.voided`,
    `cash_session.opened`, `cash_session.closed`, `cash_movement.created`,
    `inventory.sale_out` e `inventory.sale_void`.
- Documentacion relacionada actualizada:
  - `README.md`.
  - `docs/ROADMAP.md`.
  - `docs/DOMAIN_MODEL.md`.
  - `docs/OPERATIONAL_ARCHITECTURE.md`.
  - `docs/OPERATIONAL_LINKS_MODEL.md`.
  - `docs/INVENTORY_MODEL.md`.
  - `docs/REUSABLE_SYSTEMS.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.
- QA manual:
  - se actualizo `docs/VetLite_QA_Test_Cases.xlsx` con la hoja
    `Hito 26 Ventas Pagos Caja`.
- Limites respetados:
  - no se modifico `backend/prisma/schema.prisma`;
  - no se crearon migraciones;
  - no se implementaron endpoints backend;
  - no se implementaron pantallas frontend;
  - no se instalaron dependencias;
  - no se hizo commit.

### VetLite Hito 25.4 - UI de productos usados en Atenciones

- Frontend API:
  - Tipos `WorkSessionProduct`, `AddWorkSessionProductInput` y
    `UpdateWorkSessionProductInput` agregados.
  - Funciones agregadas:
    - `listWorkSessionProducts`.
    - `addWorkSessionProduct`.
    - `updateWorkSessionProduct`.
    - `voidWorkSessionProduct`.
- Frontend `/work-sessions`:
  - Seccion `Productos usados` agregada en el detalle de atencion, separada de
    `Servicios realizados`.
  - Listado muestra nombre snapshot, codigo interno/barcode, cantidad, unidad,
    precio snapshot, estado activo/anulado y referencia al movimiento inicial
    cuando existe.
  - Agregar producto busca productos activos por nombre, codigo interno o
    barcode, permite seleccionar producto, muestra stock actual, unidad y si
    controla stock, y advierte que si controla stock se descontara al guardar.
  - Corregir cantidad disponible solo con acciones visuales de atencion
    `IN_PROGRESS`; el modal explica que se crea movimiento por diferencia si
    controla stock.
  - Anular producto exige confirmacion y explica que si ya movio stock se crea
    reversa.
  - Atenciones `COMPLETED`/`CANCELLED` y lineas ya anuladas bloquean acciones
    visuales.
  - Errores `403 WORK_SESSION_MANAGEMENT_DENIED` siguen traduciendose como
    mensaje claro para STAFF no asignado.
  - Mutaciones invalidan atenciones, productos, resumen de inventario e
    historial del producto afectado.
- Frontend `/products`:
  - Historial de movimientos ahora etiqueta `WORK_SESSION_USE` como
    `Uso en atencion` y `WORK_SESSION_USE_VOID` como `Reversa atencion`, en vez
    de caer visualmente como ajuste generico.
- Estilos:
  - Grilla responsive para filas de productos usados y compositor de busqueda.
  - Ajustes para viewport movil sin overflow horizontal.
- Limites respetados:
  - Sin cambios Prisma, sin migraciones, sin reglas backend nuevas, sin ventas,
    pagos, caja, reservas ni reportes.
- Verificaciones ejecutadas:
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - Backend `npm.cmd run db:check`: OK.
  - Backend `npm.cmd run test:regression`: `120/120`.
  - Backend `npm.cmd run test:qa`: `120/120` funcionales y `5/5` config
    safety.
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con advertencia Vite conocida de chunk
    mayor a 500 kB.
- QA navegador:
  - Servidores temporales: backend `3104` y frontend `5176`.
  - Login admin real validado.
  - `/work-sessions`: atencion `IN_PROGRESS`, agregar producto con control de
    stock, ver movimiento inicial, corregir cantidad decimal, anular con
    reversa, agregar producto sin control de stock y confirmar `Sin movimiento`.
  - Cancelacion de atencion confirmo bloqueo visual de productos y servicios en
    estado terminal.
  - `/products`: historial del producto mostro `Uso en atencion`, `Reversa
    atencion`, ingreso inicial y stock final coherente.
  - Permisos API dirigidos: STAFF asignado agrego producto a su atencion; STAFF
    no asignado recibio `403`.
  - Responsive `390x760`: sin overflow horizontal.
  - Consola: sin errores actuales despues de recarga limpia; se descarto un
    error antiguo de HMR registrado antes de la recarga tras editar
    `ProductsInventoryPage.tsx`.
  - Limpieza segura: atenciones temporales canceladas, productos QA
    desactivados y usuarios STAFF QA desactivados.
  - Servidores QA apagados; puertos `3104` y `5176` quedaron sin listeners
    activos, solo conexiones `TIME_WAIT` transitorias.
- No se instalaron dependencias.
- No se hizo commit.

### VetLite Hito 25.2 - productos usados en atenciones con inventario

- Prisma:
  - Modelo `WorkSessionProduct` agregado para productos usados/consumidos en
    atenciones, separado de `WorkSessionService`.
  - Relaciones agregadas con `WorkSession`, `Product`, `InventoryMovement`
    inicial opcional, usuario creador, usuario corrector y usuario anulador.
  - Snapshots guardados: nombre, codigo interno opcional, barcode opcional,
    unidad de medida, precio de venta snapshot y cantidad usada.
  - `InventoryMovementType.WORK_SESSION_USE` y
    `InventoryMovementType.WORK_SESSION_USE_VOID` agregados.
  - Migraciones aplicadas:
    - `20260622031402_add_work_session_products`.
    - `20260622032000_add_work_session_product_guards`.
  - Checks/trigger PostgreSQL protegen cantidad positiva, precio no negativo,
    consistencia de correccion/anulacion y bloqueo de mutaciones cuando la
    `WorkSession` ya esta `COMPLETED` o `CANCELLED`.
- Backend:
  - Endpoints agregados:
    - `GET /work-sessions/:id/products`.
    - `POST /work-sessions/:id/products`.
    - `PATCH /work-sessions/:id/products/:workSessionProductId`.
    - `DELETE /work-sessions/:id/products/:workSessionProductId`.
  - Mutaciones permitidas solamente en atenciones `IN_PROGRESS`.
  - `ADMIN` gestiona cualquier atencion; `STAFF` solo la atencion donde es
    profesional asignado.
  - Producto inexistente/inactivo, cantidad invalida y stock insuficiente se
    rechazan con errores controlados.
  - Productos con `controlsStock=true` bloquean fila con `FOR UPDATE`, validan
    stock no negativo, crean `InventoryMovement`, actualizan
    `Product.currentStock` y guardan `inventoryMovementId` inicial.
  - Productos con `controlsStock=false` se registran sin movimiento ni cambio de
    stock.
  - Correcciones crean movimiento por diferencia; anulaciones son semanticas,
    marcan la linea y crean reversa cuando corresponde.
  - Auditoria `SystemEvent`/`ActivityLog` limitada a IDs, cantidades, unidad,
    flags y stock anterior/nuevo; sin snapshots completos ni contenido clinico.
- QA automatizada:
  - Regresion ampliada con `WSP-001` a `WSP-010` para consumo con stock,
    producto sin stock, rechazos, correcciones, anulacion, permisos, bloqueos
    terminales, auditoria, historial de producto y resumen de inventario.
  - `npm.cmd run test:regression`: `120/120` casos funcionales.
  - `npm.cmd run test:qa`: `120/120` casos funcionales y `5/5` reglas de
    configuracion segura.
  - Frontend lint/build incluido en `test:qa`; solo queda la advertencia
    conocida de bundle mayor a 500 kB.
  - Prisma mantiene advertencia conocida de deprecacion de
    `package.json#prisma`.
- Limites respetados:
  - Sin frontend operativo nuevo, ventas, pagos, caja, reservas, lotes,
    vencimientos ni API externa de barcode.
- No se instalaron dependencias.
- No se hizo commit.

### VetLite Hito 25.1 - productos en cotizaciones sin mover stock

- Prisma:
  - `QuoteItem.productId?` agregado con FK opcional a `Product`.
  - Snapshots de producto agregados en `QuoteItem`: nombre, codigo interno
    opcional, barcode opcional y unidad de medida.
  - Migracion aplicada: `20260622020413_add_quote_product_items`.
- Backend:
  - DTOs de cotizacion aceptan `QuoteItemType.PRODUCT`.
  - `PRODUCT` requiere `productId`; el producto debe existir y estar activo.
  - Precio unitario se copia desde `Product.salePriceCents` en backend.
  - Cantidad positiva, total de linea, subtotal y total siguen calculados en
    backend.
  - Crear, editar, enviar, aceptar, rechazar, cancelar o generar PDF no crea
    `InventoryMovement` ni modifica `Product.currentStock`.
  - PDF no tributario de cotizacion renderiza productos desde snapshots
    guardados.
  - Auditoria de cotizaciones registra IDs, tipos, cantidades y flags seguros,
    sin snapshots completos, notas extensas, datos sensibles ni contenido PDF.
- Frontend:
  - `/quotes` permite agregar productos del catalogo como items junto a
    servicios y manuales.
  - Busqueda de productos por nombre, codigo interno o barcode.
  - Muestra unidad, precio y stock disponible solo como informacion, con aviso
    visible de que cotizar producto no descuenta ni reserva inventario.
- QA automatizada:
  - Regresion ampliada con `QPR-001` a `QPR-006` para producto activo con
    stock, cotizacion con `PRODUCT`, cotizacion mixta `PRODUCT`/`SERVICE`/
    `MANUAL`, edicion de `DRAFT`, transiciones, PDF, producto inactivo,
    producto inexistente, permisos `STAFF`, auditoria segura y stock/movimientos
    intactos.
- Limites respetados:
  - Sin ventas, pagos, caja, reservas, productos usados en atenciones, API
    externa de barcode, documentos tributarios ni movimientos de inventario por
    cotizaciones.
- No se instalaron dependencias.
- No se hizo commit.

## 2026-06-19

### VetLite Hito 23.1 - MVP backend y frontend de cotizaciones sin PDF

- Modelos Prisma `Quote` y `QuoteItem` agregados con enums `QuoteStatus`,
  `QuoteCreationMode` y `QuoteItemType`.
- `QuoteItemType.PRODUCT` queda reservado en enum; los DTOs de backend aceptan
  solo `SERVICE` y `MANUAL` hasta que exista Product/Inventario.
- `ActivityLogEntityType.QUOTE` agregado para historial visible de
  cotizaciones.
- `BusinessSettings.quotesModuleEnabled` agregado con default `true`, guard
  backend y navegacion frontend.
- Migracion aplicada:
  - `20260619120000_add_quotes`.
- `QuotesModule` agregado con endpoints:
  - `GET /quotes`.
  - `GET /quotes/:id`.
  - `POST /quotes`.
  - `POST /quotes/quick`.
  - `PATCH /quotes/:id`.
  - `POST /quotes/:id/send`.
  - `POST /quotes/:id/accept`.
  - `POST /quotes/:id/reject`.
  - `POST /quotes/:id/cancel`.
- Cotizacion rapida y formal usan la misma entidad `Quote`; `creationMode`
  registra `QUICK` o `STANDARD`.
- Numeracion MVP definida como `Q-YYYYMMDD-XXXXXX`, generada por backend,
  protegida con indice unico y reintento ante colision.
- Items de servicio copian snapshot desde `Service` activo; items manuales
  requieren descripcion y precio.
- Totales de linea, subtotal, descuento MVP `0` y total se calculan en backend.
- `PATCH` normal solo edita `DRAFT`; estados se cambian por endpoints
  explicitos.
- Transiciones implementadas:
  - `DRAFT -> SENT`, requiere al menos un item.
  - `SENT -> ACCEPTED`.
  - `SENT -> REJECTED`.
  - `DRAFT/SENT -> CANCELLED`.
- Permisos MVP:
  - `ADMIN` ve y gestiona todas las cotizaciones.
  - `STAFF` ve/gestiona las que creo o las vinculadas a una `WorkSession` donde
    es profesional asignado.
- Auditoria `SystemEvent` y `ActivityLog` agregada para creacion, edicion y
  transiciones con metadata segura: IDs, estados, modo, conteos, totales y
  flags. No guarda descripciones completas, notas, terminos, pagos ni contenido
  clinico.
- Frontend:
  - ruta `/quotes` agregada.
  - navegacion `Cotizaciones` agregada en Gestion.
  - pantalla maestro-detalle con listado, filtros, busqueda, detalle, crear
    cotizacion rapida, crear formal, editar borrador, items de servicio/manual
    y acciones por estado.
  - mensaje visible de "PDF en proximo hito".
- Fuera de alcance respetado: PDF, inventario/productos funcionales, ventas,
  pagos, caja, email/WhatsApp, impuestos y SII.
- Verificaciones ejecutadas hasta este punto:
  - `npx.cmd prisma format`.
  - `npx.cmd prisma validate`.
  - `npx.cmd prisma migrate dev --skip-generate`.
  - `npx.cmd prisma generate`.
  - `npm.cmd run lint` en backend.
  - `npm.cmd run build` en backend.
  - `npm.cmd run db:check`.
  - `npx.cmd prisma migrate status`.
  - `npm.cmd run lint` en frontend.
  - `npm.cmd run build` en frontend.
  - `npm.cmd run test:regression`.
  - `npm.cmd run test:qa`.
  - QA HTTP manual con login admin:
    - creacion de cotizacion rapida con item manual.
    - creacion de cotizacion formal con item de servicio.
    - listado y detalle.
    - edicion de `DRAFT`.
    - envio de `DRAFT`.
    - aceptacion de `SENT`.
    - rechazo de `SENT`.
    - cancelacion de `DRAFT`.
    - bloqueo de `PATCH` sobre estado terminal con HTTP 409.
    - restriccion `STAFF` sobre cotizaciones ajenas con HTTP 403.
  - QA de auditoria en base de datos:
    - `SystemEvent`/`ActivityLog` para `Quote` presentes.
    - sin descripciones completas de items, notas ni terminos en metadata.
  - QA UI en navegador:
    - `/quotes` carga listado real, detalle, estados y mensaje
      "PDF en proximo hito".
    - desktop sin errores de consola ni overflow horizontal.
    - mobile basico sin errores de consola ni overflow horizontal de contenido
      principal.
  - `git diff --check` sin errores; solo warnings CRLF propios del entorno
    Windows.
  - `git status --short` revisado.
  - Puertos temporales de QA `3100` y `5174` cerrados al terminar.
- No se instalaron dependencias.
- No se hizo commit.

## 2026-06-12

### VetLite Hito 22.5B - hardening de usuarios administradores

- `UsersService.update` endurecido para validar cambios antes de escribir y no
  dejar VetLite sin al menos un `ADMIN` activo.
- Bloqueos agregados:
  - `USER_LAST_ACTIVE_ADMIN_REQUIRED`.
  - `USER_SELF_DEACTIVATION_BLOCKED`.
  - `USER_SELF_ROLE_CHANGE_BLOCKED`.
- Los bloqueos administrativos registran evento `SECURITY`
  `user.admin_rule_blocked` con IDs, campos intentados, rol/estado del objetivo
  y contexto tecnico seguro, sin password, hash ni secretos.
- La pantalla Equipo bloquea visualmente rol y estado cuando el usuario editado
  es el usuario autenticado, pero permite editar el nombre.
- Mensajes frontend agregados para los nuevos codigos de backend.
- Regresion ampliada con `USR-007` a `USR-009` para ultimo ADMIN activo,
  auto-desactivacion, auto-cambio de rol, edicion de nombre propio y
  degradar/desactivar otro ADMIN cuando queda uno activo.
- Sin migraciones, sin cambios Prisma, sin roles nuevos, sin invitaciones y sin
  commit.

### Decisiones de producto - compositores rapidos y orquestacion

- Se definio que Receta rapida y Cotizacion rapida seran modos de creacion,
  no entidades ni tablas separadas.
- El modo rapido permitira guardar, imprimir o continuar en el editor completo
  conservando el mismo registro validado.
- Consulta, Cotizacion, Receta, Venta, Pago e Inventario podran conectarse
  mediante IDs cuando corresponda, sin convertirse en dependencias
  obligatorias.
- Una Cotizacion puede existir sin Consulta y una Consulta puede finalizar sin
  Cotizacion.
- Recetas y cotizaciones no descuentan stock; la salida futura ocurrira al
  confirmar venta, consumo o dispensacion.
- Acciones como creacion rapida, generacion, impresion, asociacion y cambio de
  estado deberan registrarse con auditoria segura, sin contenido sensible.
- Estas decisiones quedaron documentadas en `docs/OPERATIONAL_ARCHITECTURE.md`,
  `docs/ROADMAP.md` y `docs/REUSABLE_SYSTEMS.md`.
- No se implementaron modulos funcionales nuevos en esta decision.

### VetLite Hito 21 - arquitectura operativa reusable

- Se contrasto el estado real del proyecto con los flujos faltantes de Consultas, Cotizaciones, Inventario, Pagos y Reportes.
- Se documento que Cita reserva tiempo, WorkSession representa el trabajo real y Ficha clinica guarda contenido clinico producido durante una atencion.
- Se definio `WorkSession` como nombre interno reusable para Consulta, Sesion, Atencion u Orden de trabajo segun vertical.
- Se acoto el futuro modulo de Cotizaciones para no mezclar en un solo hito inventario, reservas, pagos, permisos finos y multiempresa.
- Se agrego `docs/OPERATIONAL_ARCHITECTURE.md` con capas de producto, flujos, decisiones de cotizacion, arquitectura de configuracion y roadmap funcional.
- El menu frontend ahora se genera desde `frontend/src/config/navigation-registry.ts`.
- La navegacion existente se agrupa en Trabajo diario, Gestion y Administracion.
- El registro contempla IDs estables, rutas, iconos, labels configurables, flags de modulo y roles futuros.
- El menu mantiene visible la cuenta y permite scroll interno de navegacion en pantallas de poca altura.
- No se agregaron pantallas falsas ni modulos de negocio sin implementar.
- QA visual escritorio y movil: agrupaciones, cambio de ruta, titulo, cierre del menu, cuenta visible, sin overflow global y sin errores de consola.
- Frontend/backend `lint` y `build`: OK.
- Suite integral `npm.cmd run test:qa`: `46/46` funcionales y `5/5` de configuracion segura.

### VetLite Hito 20.2 - resiliencia y estados esenciales

- Frontend agregado con pagina 404 real, error boundary global, mensaje `noscript`, skip link y titulos por ruta.
- Errores de red hacia la API normalizados como `API_UNAVAILABLE`.
- Banner global agregado para servicio no disponible con accion Reintentar y recuperacion automatica de consultas activas cuando vuelve la API.
- Sesiones vencidas centralizadas mediante evento interno; Login explica por que se cerro la sesion.
- Proteccion reusable de cambios sin guardar conectada a Configuracion, Documentos, CRUD operativos y campos personalizados.
- Cierre de modal, navegacion principal, logout y recarga advierten cuando existen cambios pendientes.
- Componente `ExternalLink` preparado para futuros enlaces externos seguros.
- Flags Agenda, Campos personalizados y Documentos ahora ocultan navegacion, muestran estado visual y bloquean endpoints backend.
- Guard backend `BusinessModuleGuard` agregado con error `409 BUSINESS_MODULE_DISABLED`.
- Swagger documenta conflicto por modulo desactivado.
- Regresion `SET-005` agregada y suite integral ejecutada: `46/46` funcionales y `5/5` de configuracion segura.
- QA visual confirmo 404, titulo dinamico, modulo desactivado, menu oculto, advertencia de cambios sin guardar, recuperacion completa tras caida de API y aviso visible de sesion invalida.
- Operacion offline, PWA y sincronizacion excluidas del alcance por decision de producto.
- Estandares y pendientes productivos documentados en `docs/WEB_APPLICATION_STANDARDS.md`.

### VetLite Hito 20.1 - QA integral y regresion automatizada

- Scripts `backend/scripts/regression-suite.ts` y `backend/scripts/config-safety-check.ts` agregados.
- `npm.cmd run test:qa` agregado para comprobar backend, PostgreSQL, Prisma, frontend, regresion funcional y configuracion segura.
- Regresion funcional ejecutada inicialmente: `45/45` casos correctos y `0` fallos; ampliada a `46/46` en Hito 20.2.
- Seguridad de configuracion ejecutada: `5/5` casos correctos y `0` fallos.
- Se verificaron Auth, roles, CRUD, relaciones, campos personalizados en seis entidades, adjuntos, foto principal, documentos PDF, actividad, auditoria y privacidad.
- QA visual revisada en las diez rutas principales en desktop y viewport movil `390x760`, sin errores de consola ni overflow global.
- Labels dinamicos, FullCalendar, galeria multimedia y modales principales revisados visualmente.
- Excel `docs/VetLite_QA_Test_Cases.xlsx` generado inicialmente con 72 casos manuales, 50 resultados automatizados y 10 riesgos o pendientes conocidos; ampliado en Hito 20.2 a 80 casos, 51 resultados y 15 riesgos.
- Datos, usuarios, archivos, eventos y servidores temporales de QA limpiados al cierre.
- Reportes JSON tecnicos de regresion guardados en `backend/test-results/`, carpeta ignorada por Git.
- `npm audit --omit=dev` mantiene 12 vulnerabilidades transitivas conocidas: 9 moderadas y 3 altas. Su correccion requiere un hito separado de actualizacion mayor de Nest/Swagger.
- No se detectaron fallos funcionales bloqueantes.

### VetLite Hito 19 - plantillas y documentos PDF reusables

- Modelos Prisma `DocumentTemplate` y `GeneratedDocument` agregados.
- Enums `DocumentTemplateType` y `DocumentEntityType` agregados; `AttachmentEntityType.DOCUMENT_TEMPLATE` habilitado como adjunto administrado.
- Migracion aplicada: `20260612050425_add_document_templates_and_generated_documents`.
- Seed demo actualizado con plantilla `demo-veterinary-prescription-template` y modulo documentos activo.
- PDFKit `0.19.1` instalado despues de comparar documentacion oficial, releases y modelo de ejecucion con `pdf-lib` y Puppeteer; decision registrada en ADR `0002`.
- Sharp `0.35.1` agregado para decodificar completamente imagenes y limitar entradas visuales a 40 megapixeles antes de persistirlas.
- Modulo `backend/src/documents/` agregado con CRUD administrativo, allowlist, fondo JPEG/PNG, snapshot inmutable, renderer PDF, metadata individual y descarga protegida.
- Receta veterinaria inicial agregada con mascota, tutor, fecha, profesional, items, observaciones y ficha clinica opcional.
- PDF y fondo guardados mediante `Attachment`; respuestas sin `storageKey`.
- Auditoria y actividad agregadas sin medicamentos, indicaciones, observaciones ni snapshot.
- Frontend `/documents` agregado con accion desde Mascotas, formulario estructurado, seleccion de plantilla, listado, descarga y administracion basica para `ADMIN`.
- QA integrada confirmo: `ADMIN`/`STAFF`, `401`/`403`, variable desconocida, fondo invalido o corrupto, plantilla activa/inactiva, snapshot inmutable, auditoria segura, metadata individual, firma `%PDF-`, Swagger y consola sin errores.
- La QA detecto y corrigio que un PNG corrupto con firma valida podia llegar a PDFKit y terminar el proceso; ahora `Attachment` exige decodificacion completa antes de guardar imagenes.
- La revision de cierre agrego validacion obligatoria para los objetos anidados `definition` y `prescription`, evitando errores `500` ante payloads incompletos.
- El snapshot y renderer PDF ahora usan la zona horaria configurada en `BusinessSettings`, en vez de depender de una zona horaria fija.
- La asociacion de un fondo nuevo limpia el adjunto recien creado si falla la actualizacion de la plantilla.
- La descarga se valido por endpoint autenticado y el responsive se probo en viewport movil real de 375 px, sin overflow horizontal.
- Datos, adjuntos, archivos, usuarios, actividad y eventos QA eliminados; servidores QA apagados.
- `npm.cmd audit --omit=dev` revisado: quedan 12 vulnerabilidades transitivas existentes del stack Nest/Express/Swagger (`9 moderate`, `3 high`); las correcciones completas requieren saltos mayores con `--force`, por lo que no se aplicaron en este hito.
- La revision de cierre ejecuto `git diff --check` sin errores de whitespace.

## 2026-05-29

### Git

- Git for Windows instalado.
- Version verificada: `git version 2.54.0.windows.1`.
- Configuracion global:
  - `user.name=Freddy`
  - `user.email=rukai@live.cl`

### WSL

- WSL instalado y configurado con version predeterminada 2.
- Se habilito el componente de Windows `VirtualMachinePlatform`.
- Se corrigio el bloqueo inicial de virtualizacion reiniciando Windows.
- Ubuntu 24.04 instalado en WSL2.
- Usuario Linux creado: `freddy`.
- Verificacion:
  - Distro: `Ubuntu-24.04`
  - Version: `2`
  - Usuario: `freddy`

### Docker

- Docker Desktop instalado.
- Integracion con WSL activada.
- Docker verificado:
  - Docker CLI: `Docker version 29.5.2`
  - Docker Compose: `v5.1.3`
- Prueba `docker run hello-world` exitosa.

### VetLite

- Repositorio Git inicializado.
- Archivos iniciales creados:
  - `.gitignore`
  - `.env`
  - `.env.example`
  - `docker-compose.yml`
  - `README.md`
- Servicios levantados con `docker compose up -d`:
  - `vetlite-postgres`
  - `vetlite-adminer`
- PostgreSQL verificado con una consulta SQL real:
  - Base de datos: `vetlite`
  - Usuario: `vetlite`
  - Version: `PostgreSQL 16.14`
- Adminer verificado en `http://localhost:8080`.
- Se detecto un PostgreSQL local de Windows escuchando en el puerto `5432`.
- Para evitar que Prisma conecte al PostgreSQL equivocado, VetLite publica PostgreSQL en el host como `127.0.0.1:5433`.
- Backend base creado en `backend/` con NestJS, Prisma y Swagger/OpenAPI.
- Prisma Client generado correctamente.
- Conexion Prisma verificada con `npm.cmd run db:check`:
  - Base de datos: `vetlite`
  - Usuario: `vetlite`
- API compilada con `npm.cmd run build`.
- Endpoint `GET /health` verificado:
  - URL: `http://localhost:3000/health`
  - Respuesta: `status=ok`, base `vetlite`, usuario `vetlite`
- OpenAPI verificado en `http://localhost:3000/api/docs-json`.
- Modelo de datos inicial creado con Prisma:
  - `User`
  - `Tutor`
  - `Pet`
  - `Service`
  - `Appointment`
  - `ClinicalRecord`
  - `Reminder`
- Migracion aplicada:
  - `20260529204151_initial_data_model`
- Seed demo creado y ejecutado con `npm.cmd run db:seed`.
- Datos demo verificados en PostgreSQL:
  - Tutores: `1`
  - Mascotas: `1`
  - Servicios: `1`
  - Citas: `1`
  - Fichas clinicas: `1`
  - Recordatorios: `1`
- Verificaciones de Hito 2:
  - `npm.cmd run prisma:generate`
  - `npm.cmd run prisma:migrate -- --name initial_data_model`
  - `npm.cmd run db:seed`
  - `npm.cmd run db:check`
  - `npm.cmd run lint`
  - `npm.cmd run build`

### VetLite Hito 2.5

- Base segura reutilizable para la API implementada antes de avanzar a CRUD y Auth.
- Dependencias agregadas:
  - `class-validator`
  - `class-transformer`
  - `helmet`
- Validacion global de DTOs configurada en `backend/src/main.ts`:
  - `transform=true`
  - `whitelist=true`
  - `forbidNonWhitelisted=true`
  - errores de validacion sin exponer valores enviados.
- Respuestas consistentes agregadas:
  - exito: `success=true`, `data`, `meta`
  - error: `success=false`, `error`, `meta`
- Manejo global de errores agregado con `GlobalExceptionFilter`.
- Logs tecnicos por request agregados con `RequestLoggerInterceptor`.
- `x-request-id` agregado por request para rastreo.
- Seguridad HTTP basica agregada:
  - headers defensivos con `helmet`
  - `x-powered-by` desactivado
  - CORS limitado a `localhost` y `127.0.0.1`
- Modelo `SystemEvent` agregado para eventos tecnicos, seguridad y auditoria base.
- Servicio `SystemEventsService` agregado para registrar eventos y acciones auditables futuras.
- Evento automatico `api.started` registrado al iniciar la API.
- Migracion aplicada:
  - `20260529212409_add_system_events`
- Configuracion de build ajustada en `backend/tsconfig.build.json` para que `npm.cmd run start:prod` use `dist/main.js` actualizado.
- Verificaciones de Hito 2.5:
  - `npx.cmd prisma format`
  - `npm.cmd run prisma:generate`
  - `npm.cmd run prisma:migrate -- --name add_system_events`
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run start:prod`
  - `GET http://localhost:3000/health`
  - `GET http://localhost:3000/not-found`
  - `GET http://localhost:3000/api/docs-json`
  - conteo Prisma de `SystemEvent`: `{"systemEventCount":3}`
- `npm.cmd audit --omit=dev` revisado. Quedan vulnerabilidades transitivas del stack Nest 10/Express/Swagger que `npm.cmd audit fix` normal no puede corregir sin salto mayor a Nest 11. Se evita `--force` por ser cambio grande para este hito.

### Documentacion base profesional

- Documentacion base creada y revisada para presentar VetLite como proyecto serio, reusable y entendible en contexto laboral.
- Documentos agregados o sincronizados:
  - `docs/PRODUCT_VISION.md`
  - `docs/ARCHITECTURE.md`
  - `docs/DOMAIN_MODEL.md`
  - `docs/SECURITY_CHECKLIST.md`
  - `docs/REUSABLE_SYSTEMS.md`
  - `docs/REPORTING_AND_METRICS.md`
  - `docs/DOCUMENTATION_GUIDE.md`
  - `docs/adr/0001-use-nestjs-prisma-postgresql.md`
- Se actualizo `README.md` con un mapa de documentacion.
- Se actualizo `docs/ROADMAP.md` para incluir una futura exportacion PDF/Word como parte de la demo vendible.
- Se sincronizaron arquitectura, dominio, seguridad, reutilizacion y metricas con el Hito 2.5:
  - validacion global
  - respuestas consistentes
  - manejo global de errores
  - logs tecnicos
  - `x-request-id`
  - `helmet`
  - CORS local restringido
  - `SystemEvent`

### VetLite Hito 3 - CRUD de tutores (primera parte)

- Primer CRUD real de la API implementado en `backend/src/tutors/`.
- Endpoints agregados:
  - `GET /tutors`
  - `GET /tutors/:id`
  - `POST /tutors`
  - `PATCH /tutors/:id`
  - `DELETE /tutors/:id`
- DTOs agregados para crear, actualizar y validar parametros de tutores.
- Validaciones agregadas con `class-validator` para nombres, telefono, email, direccion y notas.
- Normalizacion simple agregada para recortar textos, normalizar email a minusculas y convertir strings opcionales vacios a `null`.
- Swagger actualizado desde decoradores del controlador y DTOs de tutores.
- Prisma usado directamente desde `TutorsService` sobre el modelo `Tutor` existente.
- Auditoria base agregada con `SystemEventsService`:
  - `tutor.created`
  - `tutor.updated`
  - `tutor.deleted`
- La metadata de auditoria evita guardar datos personales completos; solo registra banderas, campos modificados y modo de borrado.
- `DELETE /tutors/:id` usa borrado fisico para el MVP. Si el tutor tiene mascotas asociadas, la API bloquea la eliminacion con conflicto para proteger integridad referencial.
- No se agregaron dependencias.
- No se crearon migraciones nuevas.
- No se ejecuto `prisma generate`.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
- Pruebas HTTP pendientes porque levantar la API en `localhost:3000` requiere confirmacion previa para evitar choques entre chats.

### VetLite Hito 3 - CRUD de mascotas (segunda parte)

- CRUD principal de mascotas implementado en `backend/src/pets/`.
- Endpoints agregados:
  - `GET /pets`
  - `GET /pets/:id`
  - `POST /pets`
  - `PATCH /pets/:id`
  - `DELETE /pets/:id`
- DTOs agregados para crear, actualizar, validar parametros y documentar respuestas de mascotas.
- Validaciones agregadas con `class-validator` para:
  - `name`
  - `species`
  - `breed`
  - `sex`
  - `birthDate`
  - `weightKg`
  - `notes`
  - `tutorId`
- `sex` valida contra el enum Prisma `PetSex`: `UNKNOWN`, `FEMALE`, `MALE`.
- Normalizacion simple agregada para recortar textos, convertir strings opcionales vacios a `null`, normalizar enum a mayusculas y convertir fecha/peso a tipos esperados.
- Prisma usado directamente desde `PetsService` sobre el modelo `Pet` existente.
- Regla de negocio agregada: una mascota solo se crea o cambia de tutor si el `tutorId` existe.
- Regla de borrado agregada: `DELETE /pets/:id` usa borrado fisico para el MVP, pero bloquea la eliminacion si existen citas, fichas clinicas o recordatorios asociados.
- Auditoria base agregada con `SystemEventsService`:
  - `pet.created`
  - `pet.updated`
  - `pet.deleted`
- La metadata de auditoria evita guardar datos clinicos completos; registra relacion interna, enum, banderas y campos modificados.
- No se agregaron dependencias.
- No se crearon migraciones nuevas.
- No se ejecuto `prisma generate`.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run start:prod`
  - `GET /tutors` para obtener tutor demo existente.
  - `POST /pets` con tutor existente: `201`.
  - `GET /pets`: `200`, incluye la mascota creada.
  - `GET /pets/:id`: `200`.
  - `PATCH /pets/:id`: `200`, actualiza `weightKg`.
  - `POST /pets` con payload invalido: `400 VALIDATION_ERROR`.
  - `POST /pets` con `tutorId` inexistente: `404 TUTOR_NOT_FOUND`.
  - `DELETE /pets/demo-pet-luna`: `409 PET_HAS_RELATIONS`, con conteo de citas, fichas clinicas y recordatorios.
  - `DELETE /pets/:id` para mascota temporal sin relaciones: `200`.
- La API se apago despues de las pruebas HTTP para no dejar ocupado `localhost:3000`.

## 2026-05-30

### VetLite Hito 3 - CRUD de citas (tercera parte)

- CRUD principal de citas implementado en `backend/src/appointments/`.
- Endpoints agregados:
  - `GET /appointments`
  - `GET /appointments/:id`
  - `POST /appointments`
  - `PATCH /appointments/:id`
  - `DELETE /appointments/:id`
- DTOs agregados para crear, actualizar, validar parametros y documentar respuestas de citas.
- Validaciones agregadas con `class-validator` para:
  - `startAt`
  - `endAt`
  - `reason`
  - `status`
  - `petId`
  - `serviceId`
  - `createdById`
- `status` valida contra el enum Prisma `AppointmentStatus`: `SCHEDULED`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `NO_SHOW`.
- Regla de negocio agregada: una cita solo se crea o cambia de mascota si el `petId` existe.
- Regla de negocio agregada: `serviceId` y `createdById` son opcionales, pero si vienen deben existir.
- Regla de negocio agregada: `endAt` debe ser posterior a `startAt`.
- Regla de disponibilidad agregada: se bloquean citas cruzadas para la misma mascota usando `existing.startAt < newEndAt` y `existing.endAt > newStartAt`.
- Para disponibilidad inicial, `CANCELLED` y `NO_SHOW` no bloquean horario.
- `DELETE /appointments/:id` usa borrado fisico para el MVP, pero bloquea la eliminacion si la cita tiene recordatorios asociados.
- Auditoria base agregada con `SystemEventsService`:
  - `appointment.created`
  - `appointment.updated`
  - `appointment.deleted`
- La metadata de auditoria evita guardar notas clinicas o razon completa; registra relacion interna, estado, banderas y campos modificados.
- No se agregaron dependencias.
- No se crearon migraciones nuevas.
- No se ejecuto `prisma generate`.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run start:prod`
  - `GET /pets` para obtener mascota demo existente.
  - `POST /appointments` con mascota existente: `201`.
  - `GET /appointments`: `200`, incluye la cita creada.
  - `GET /appointments/:id`: `200`.
  - `PATCH /appointments/:id`: `200`, actualiza estado a `CONFIRMED`.
  - `POST /appointments` con payload invalido: `400 VALIDATION_ERROR`.
  - `POST /appointments` con `petId` inexistente: `404 PET_NOT_FOUND`.
  - `POST /appointments` con `endAt <= startAt`: `400 APPOINTMENT_INVALID_TIME_RANGE`.
  - `POST /appointments` cruzada para la misma mascota: `409 APPOINTMENT_TIME_CONFLICT`.
  - `DELETE /appointments/:id` para cita temporal sin recordatorios: `200`.
- La API se apago despues de las pruebas HTTP para no dejar ocupado `localhost:3000`.

## 2026-05-31

### VetLite Hito 3 - revision final de consistencia

- Revision final del CRUD principal de tutores, mascotas y citas antes de avanzar a Auth o frontend.
- Se confirmo que los tres CRUD siguen un patron comun:
  - controlador REST con Swagger.
  - DTOs con validacion y transformaciones simples.
  - servicio con Prisma, reglas de negocio y errores con codigos tecnicos.
  - auditoria funcional con `SystemEvent`.
- Se agrego busqueda por nombre para completar el alcance del roadmap:
  - `GET /tutors?search=...` busca por nombre o apellido.
  - `GET /pets?search=...` busca por nombre de mascota.
- Se ajusto `TutorsService` para devolver codigos mas especificos:
  - `TUTOR_NOT_FOUND` en actualizacion/eliminacion con ID inexistente.
  - `TUTOR_EMAIL_ALREADY_EXISTS` cuando otro tutor ya usa el email.
- Se hizo explicita la documentacion Swagger de fechas de respuesta como `string/date-time`.
- Se confirmo que la auditoria de tutores, mascotas y citas registra metadata acotada:
  - IDs internos de relacion cuando corresponde.
  - estados, banderas y campos modificados.
  - sin guardar datos personales completos, razon completa de cita ni notas clinicas completas.
- Se actualizaron `README.md` y `docs/ROADMAP.md` para reflejar el cierre del Hito 3.
- Se reviso `.gitignore`: `.env`, `.env.*`, `node_modules/`, `dist/`, `build/`, `.next/`, `coverage/` y `*.tsbuildinfo` siguen ignorados.
- Se reviso la base local de negocio y solo quedaron datos demo esperados:
  - tutor demo `camila.demo@vetlite.local`.
  - mascota demo `demo-pet-luna`.
  - cita demo `demo-appointment-luna-consulta`.
- No se instalaron dependencias.
- No se crearon migraciones.
- No se ejecuto `prisma generate`.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run start:prod`
  - `GET /health`: `200`
  - `GET /tutors`: `200`, `count=1`
  - `GET /pets`: `200`, `count=1`
  - `GET /appointments`: `200`, `count=1`
  - `GET /tutors?search=Camila`: `200`, `count=1`
  - `GET /pets?search=Luna`: `200`, `count=1`
  - `GET /api/docs-json`: `200`, Swagger generado correctamente.
  - Swagger verificado: `search` aparece como `string` y `createdAt` como `string/date-time` en respuestas principales.
  - `PATCH /tutors/nonexistent-tutor-id`: `404 TUTOR_NOT_FOUND`.
- La API se apago despues de las pruebas HTTP y `localhost:3000` quedo libre.

### Revision de documentacion post Hito 3

- Se verifico que la documentacion debia sincronizarse con el cierre real del Hito 3.
- Se actualizo `README.md` para describir el estado actual: API NestJS, base segura reutilizable y CRUD principal de tutores, mascotas y citas.
- Se actualizo `docs/ARCHITECTURE.md` para reflejar:
  - modulos `TutorsModule`, `PetsModule` y `AppointmentsModule`.
  - flujo CRUD con auditoria mediante `SystemEvent`.
  - riesgos pendientes reales: Auth, frontend, fichas, recordatorios, tests, deploy y politica de borrado.
- Se actualizo `docs/SECURITY_CHECKLIST.md` para marcar validaciones y auditoria ya implementadas en los CRUDs, y mover pendientes hacia Auth/frontend.
- Se ajustaron `docs/REUSABLE_SYSTEMS.md`, `docs/REPORTING_AND_METRICS.md` y `docs/DOCUMENTATION_GUIDE.md` para alinearlos con Hito 3.
- No se instalaron dependencias.
- No se ejecutaron migraciones.
- No se ejecuto `prisma generate`.
- No se levanto la API en `localhost:3000`.

## 2026-06-01

### VetLite - metadata de eventos por capa

- Se agrego una convencion tipada para que los eventos puedan registrar `layer` y `module` dentro de `metadata`.
- No se agregaron columnas nuevas ni migraciones: `SystemEvent.metadata` sigue siendo JSON flexible.
- Capas iniciales disponibles:
  - `http`
  - `validation`
  - `controller`
  - `service`
  - `prisma`
  - `system`
  - `security`
  - `auth`
- Los eventos de auditoria de tutores, mascotas y citas ahora indican:
  - `layer: service`
  - `module: tutors`, `pets` o `appointments`
- El evento automatico `api.started` ahora indica:
  - `layer: system`
  - `module: api`
- Los errores internos registrados como `api.error` intentan inferir capa y modulo desde el error y la ruta HTTP.
- Este cambio prepara mejor el diagnostico futuro sin afectar respuestas publicas de la API.
- No se instalaron dependencias.
- No se crearon migraciones.
- No se ejecuto `prisma generate`.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run start:prod`
  - `GET http://localhost:3000/health`: `200`
  - consulta Prisma del ultimo `api.started`: `metadata.layer=system`, `metadata.module=api`
  - `POST /tutors` y `DELETE /tutors/:id` con tutor temporal para probar auditoria de negocio
  - consulta Prisma del ultimo `tutor.created`: `metadata.layer=service`, `metadata.module=tutors`
  - consulta Prisma de tutores temporales `qa.layer.*`: `0`
  - API apagada al final y `localhost:3000` quedo libre

### VetLite Hito 3.5 - configuracion central reusable

- Configuracion central tipada creada en `backend/src/config/app.config.ts`.
- `ConfigModule` carga la configuracion central desde `AppModule`.
- `main.ts` dejo de leer `process.env.PORT` directamente y ahora usa la configuracion tipada.
- Variables preparadas:
  - `APP_ENV`
  - `PORT`
  - `AUTH_ENABLED`
  - `AUTH_REQUIRE_2FA`
  - `AUTH_2FA_METHOD`
  - `CAPTCHA_ENABLED`
  - `CAPTCHA_PROVIDER`
  - `CAPTCHA_AFTER_FAILED_LOGINS`
  - `SWAGGER_ENABLED`
  - `CORS_ORIGINS`
- Los flags `0/1` se convierten a booleanos reales en TypeScript.
- Se agrego validacion cruzada de flags:
  - `AUTH_REQUIRE_2FA=1` requiere `AUTH_ENABLED=1`.
  - `AUTH_REQUIRE_2FA=1` requiere `AUTH_2FA_METHOD=email` o `totp`.
  - `CAPTCHA_ENABLED=1` requiere `CAPTCHA_PROVIDER=turnstile` o `recaptcha`.
- `SWAGGER_ENABLED=1` deja disponibles `GET /api/docs` y `GET /api/docs-json`.
- `SWAGGER_ENABLED=0` desactiva Swagger y `GET /api/docs-json` responde `404`.
- `CORS_ORIGINS` permite configurar origenes permitidos separados por coma.
- `backend/.env.example` documenta las variables nuevas sin secretos reales.
- Se actualizaron `README.md`, `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/SECURITY_CHECKLIST.md` y `docs/CHAT_HANDOFF.md`.
- No se instalaron dependencias.
- No se crearon migraciones.
- No se ejecuto `prisma generate`.
- No se implemento login, 2FA ni Captcha; solo quedaron flags tipados para esos hitos.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - validacion negativa: `AUTH_REQUIRE_2FA=1` con `AUTH_ENABLED=0` falla con mensaje claro
  - validacion negativa: `AUTH_REQUIRE_2FA=1` con `AUTH_2FA_METHOD=none` falla con mensaje claro
  - validacion negativa: `CAPTCHA_ENABLED=1` con `CAPTCHA_PROVIDER=none` falla con mensaje claro
  - `npm.cmd run start:prod`
  - `GET http://localhost:3000/health`: `200`
  - `GET http://localhost:3000/api/docs-json` con `SWAGGER_ENABLED=1`: `200`
  - `GET http://localhost:3000/health` con `SWAGGER_ENABLED=0`: `200`
  - `GET http://localhost:3000/api/docs-json` con `SWAGGER_ENABLED=0`: `404`
  - API apagada al final y `localhost:3000` quedo libre

### VetLite Hito 4.1 - password hash + usuario demo

- Se agrego `passwordHash` obligatorio al modelo Prisma `User`.
- Se agrego `lastLoginAt DateTime?` al modelo `User` como campo opcional para auditoria futura de login; queda `null` hasta implementar autenticacion.
- Se instalo `argon2` para generar hashes seguros de password.
- Se agrego la migracion:
  - `20260601215952_add_user_password_hash`
- La migracion agrega `passwordHash` y `lastLoginAt`; usuarios existentes reciben un hash Argon2 placeholder desconocido y luego el seed actualiza el usuario demo.
- `backend/prisma/seed.ts` ahora crea o actualiza `admin@vetlite.local` con `passwordHash` generado por Argon2.
- `DEMO_ADMIN_PASSWORD` se documento como variable opcional de seed en `backend/.env.example`; si queda vacia, el seed usa una clave aleatoria no impresa para generar el hash.
- No se agrego columna ni campo `password` en texto plano.
- No se implemento endpoint de login.
- No se protegieron rutas.
- Se anoto como pendiente futuro la recuperacion/reset de password con token temporal, hash del token, expiracion y uso unico.
- Se actualizaron `README.md`, `docs/ROADMAP.md`, `docs/SECURITY_CHECKLIST.md` y `docs/DOMAIN_MODEL.md`.
- `npm.cmd install argon2` reporto 25 vulnerabilidades conocidas del arbol npm; no se ejecuto `npm audit fix` porque implica revisar cambios de dependencias fuera de este hito.
- Verificaciones ejecutadas:
  - `npm.cmd install argon2`
  - `npx.cmd prisma format`
  - `npm.cmd run prisma:generate`
  - `npm.cmd run prisma:migrate -- --name add_user_password_hash`
  - `npm.cmd run db:seed`
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
- consulta Prisma del usuario demo: `hasPasswordHash=true`, `passwordHashPrefix=$argon2id$`, `lastLoginAt=null`, `hasPlainPasswordColumn=false`
- No se levanto la API en `localhost:3000`.

### VetLite Hito 4.2 - login con token JWT

- Se implemento `POST /auth/login` como login reusable con JWT Bearer.
- Dependencias agregadas:
  - `@nestjs/jwt`
  - `@nestjs/passport`
  - `passport`
  - `passport-jwt`
  - `@types/passport`
  - `@types/passport-jwt`
- Configuracion central ampliada con:
  - `JWT_SECRET`
  - `JWT_EXPIRES_IN`
- `JWT_SECRET` es obligatorio cuando `APP_ENV=production`; en desarrollo local hay un placeholder por defecto si no esta definido.
- `backend/.env.example` documenta JWT sin secretos reales.
- `AuthModule`, `AuthService` y `AuthController` creados en `backend/src/auth/`.
- DTO de login agregado con validacion de `email` y `password`.
- Respuesta de login agregada con:
  - `accessToken`
  - `tokenType=Bearer`
  - `expiresIn`
  - datos publicos del usuario (`id`, `name`, `email`, `role`, `lastLoginAt`)
- El login busca usuario por email normalizado, exige usuario activo y verifica `passwordHash` con `argon2.verify`.
- Si el login falla, responde `401 AUTH_INVALID_CREDENTIALS`.
- Si el login acierta, actualiza `lastLoginAt`.
- Eventos `SECURITY` agregados:
  - `auth.login_success`
  - `auth.login_failed`
- Los eventos no guardan password ni token; solo metadata acotada como email normalizado, banderas y `layer/module=auth`.
- Swagger/OpenAPI documenta `POST /auth/login` y la configuracion Bearer JWT.
- No se protegieron CRUDs todavia.
- No se implemento refresh token.
- No se implemento logout.
- No se implemento 2FA, Captcha ni reset password.
- No se crearon migraciones nuevas.
- No se ejecuto `prisma generate`.
- No se hizo commit.
- Para probar credenciales validas se ejecuto `db:seed` con `DEMO_ADMIN_PASSWORD` temporal en el proceso, sin modificar `backend/.env`.
- `npm.cmd install` reporto 25 vulnerabilidades del arbol npm. No se ejecuto `npm audit fix --force`.
- Verificaciones ejecutadas:
  - `npm.cmd run db:seed`
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run start:prod`
  - `POST /auth/login` con credenciales validas: `200`, `accessToken` presente, `tokenType=Bearer`, usuario `ADMIN`, `lastLoginAt` presente.
  - `POST /auth/login` con password incorrecta: `401 AUTH_INVALID_CREDENTIALS`.
  - consulta Prisma del usuario demo: `lastLoginAtSet=true`.
  - consulta Prisma de eventos: existen `auth.login_success` y `auth.login_failed` con categoria `SECURITY`, request id y `layer/module=auth`.
  - `GET http://localhost:3000/api/docs-json`: `200`, incluye `/auth/login` con metodo `post`.
  - API apagada al final y `localhost:3000` quedo libre.

### VetLite Hito 4.3 - JWT Guard y proteccion de rutas

- Se agrego `JwtStrategy` con Passport/JWT para validar Bearer tokens firmados con `JWT_SECRET`.
- La strategy valida que el usuario del token siga existiendo y activo.
- Se agrego `JwtAuthGuard` reutilizable como guard global en `AppModule`.
- Se agrego decorador `@Public()` para rutas sin login.
- Rutas publicas:
  - `GET /health`
  - `POST /auth/login`
  - Swagger/OpenAPI cuando `SWAGGER_ENABLED=1`
- Rutas de negocio protegidas cuando `AUTH_ENABLED=1`:
  - `/tutors`
  - `/pets`
  - `/appointments`
- Si `AUTH_ENABLED=0`, el guard permite acceso sin token para desarrollo/demo local; no es modo apto para produccion.
- `APP_ENV=production` exige `AUTH_ENABLED=1` para evitar publicar rutas de negocio abiertas por error.
- El request autenticado recibe `user` con datos seguros:
  - `id`
  - `email`
  - `role`
- No se implementaron roles `ADMIN/STAFF` todavia; solo login requerido.
- No se implementaron refresh token, logout, 2FA, Captcha ni reset password.
- Swagger documenta Bearer Auth en los controladores protegidos.
- Se registran eventos `SECURITY` `auth.access_denied` para intentos a rutas protegidas sin token o con token invalido, sin guardar tokens ni passwords.
- No se crearon migraciones nuevas.
- No se ejecuto `prisma generate`.
- No se hizo commit.
- Para probar credenciales validas se ejecuto `db:seed` con `DEMO_ADMIN_PASSWORD` temporal en el proceso, sin modificar `backend/.env`.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - validacion negativa: `APP_ENV=production` con `AUTH_ENABLED=0` falla con mensaje claro
  - `npm.cmd run db:seed`
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`
  - `GET /health` sin token: `200`
  - `POST /auth/login` sin token con credenciales validas: `200`, `accessToken` presente
  - `GET /tutors` sin token con `AUTH_ENABLED=1`: `401`
  - `GET /tutors` con Bearer token valido: `200`
  - `GET /pets` con Bearer token valido: `200`
  - `GET /appointments` con Bearer token valido: `200`
  - `GET /api/docs-json` con `SWAGGER_ENABLED=1`: `200`, documenta Bearer Auth en `/tutors`
  - consulta Prisma de eventos: existe `auth.access_denied` como `SECURITY`, sin token ni password en metadata
  - `npm.cmd run start:prod` con `AUTH_ENABLED=0`
  - `GET /tutors` sin token con `AUTH_ENABLED=0`: `200`
  - API apagada al final y `localhost:3000` quedo libre

## 2026-06-02

### VetLite Hito 4.4 - roles y permisos

- Sistema reusable de roles implementado en `backend/src/auth/`:
  - `@Roles(...)`.
  - `RolesGuard`.
  - tipo `AuthRole`.
- `RolesGuard` se agrego como guard global despues de `JwtAuthGuard`.
- Con `AUTH_ENABLED=1`, rutas sin `@Roles(...)` requieren solo usuario autenticado gracias al guard JWT global.
- Con `AUTH_ENABLED=0`, JWT y roles quedan abiertos para desarrollo/demo local.
- `APP_ENV=production` sigue exigiendo `AUTH_ENABLED=1` desde la configuracion central.
- Permisos iniciales aplicados:
  - `GET`, `POST` y `PATCH` de tutores, mascotas y citas: usuario autenticado.
  - `DELETE` de tutores, mascotas y citas: solo `ADMIN`.
- Si un usuario autenticado no tiene rol suficiente, la API responde `403 AUTH_ROLE_DENIED`.
- Se registra evento `SECURITY` `auth.role_denied` con severidad `WARNING`, contexto HTTP y metadata acotada:
  - `layer=auth`
  - `module`
  - `path`
  - `method`
  - `requiredRoles`
  - `userRole`
- Swagger/OpenAPI mantiene Bearer Auth en controladores protegidos y agrega respuesta `403` en rutas `DELETE`.
- No se modifico el modelo de datos.
- No se crearon migraciones.
- No se escribieron secretos reales en archivos.
- No se hizo commit.
- Para probar credenciales validas se ejecuto `db:seed` con `DEMO_ADMIN_PASSWORD` temporal en el proceso, sin modificar `backend/.env`.
- Para probar `403`, se creo un usuario `STAFF` temporal y se elimino al final de la prueba.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run db:seed`
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`
  - `GET /health` sin token: `200`
  - `POST /auth/login` con admin demo: `200`, `accessToken` presente y rol `ADMIN`
  - `GET /tutors` sin token con `AUTH_ENABLED=1`: `401`
  - `GET /tutors` con Bearer token admin: `200`
  - `POST /tutors` con Bearer token admin para tutor temporal: `201`
  - `DELETE /tutors/:id` con Bearer token admin para tutor temporal: `200`
  - `POST /auth/login` con usuario `STAFF` temporal: `200`, rol `STAFF`
  - `DELETE /tutors/:id` con Bearer token `STAFF`: `403 AUTH_ROLE_DENIED`
  - consulta Prisma de `SystemEvent`: existe `auth.role_denied` con categoria `SECURITY`, severidad `WARNING`, `layer=auth`, `module=tutors`, `method=DELETE`, `requiredRoles=[ADMIN]` y `userRole=STAFF`
  - `GET /api/docs-json`: `200`, `DELETE /tutors/{id}` documenta Bearer Auth, `401` y `403`
  - `npm.cmd run start:prod` con `AUTH_ENABLED=0`
  - `GET /tutors` sin token con `AUTH_ENABLED=0`: `200`
  - `POST /tutors` sin token con `AUTH_ENABLED=0`: `201`
  - `DELETE /tutors/:id` sin token con `AUTH_ENABLED=0`: `200`
  - validacion negativa: `APP_ENV=production` con `AUTH_ENABLED=0` falla con `AUTH_ENABLED=1 is required in production.`
  - consulta Prisma de limpieza: usuarios temporales `hito44` = `0`, tutores temporales `hito44` = `0`
  - `git diff --check`
  - API apagada al final y `localhost:3000` quedo libre.

### VetLite Hito 4.5 - recuperacion/reset de password

- Modelo Prisma `PasswordResetToken` agregado con:
  - `id`
  - `userId`
  - `tokenHash`
  - `expiresAt`
  - `usedAt`
  - `createdAt`
- `PasswordResetToken` se relaciona con `User` y usa `onDelete: Cascade`.
- El token plano no se guarda en DB; solo se guarda `tokenHash` SHA-256 de un token aleatorio de 32 bytes.
- Indices agregados para busqueda por `tokenHash`, historial por usuario y expiracion.
- Migracion aplicada:
  - `20260602174717_add_password_reset_tokens`
- Endpoints publicos agregados:
  - `POST /auth/password-reset/request`
  - `POST /auth/password-reset/confirm`
- `POST /auth/password-reset/request` siempre responde con mensaje generico para no revelar si el email existe.
- En `APP_ENV=development` y `APP_ENV=test`, si el usuario existe y esta activo, la respuesta incluye `devResetToken` para pruebas locales.
- En `APP_ENV=production`, el endpoint no devuelve `devResetToken`; queda preparado para envio futuro por email.
- `POST /auth/password-reset/confirm` valida token, expiracion y `usedAt`.
- La confirmacion usa transaccion para marcar el token como usado y actualizar `User.passwordHash` con Argon2.
- Al solicitar un token nuevo para un usuario activo, los tokens anteriores pendientes se invalidan marcando `usedAt`.
- Al completar reset, tambien se invalidan otros tokens pendientes del mismo usuario.
- Eventos `SECURITY` agregados:
  - `auth.password_reset_requested`
  - `auth.password_reset_completed`
  - `auth.password_reset_failed`
- Metadata de eventos acotada a `layer`, `module`, `reason` y `emailNormalized` cuando corresponde; no se registra password, token plano ni hash del token.
- Swagger/OpenAPI documenta ambos endpoints, payloads, respuestas `200`, validacion `400`, error `401` para confirmacion invalida y sin Bearer auth en esas rutas publicas.
- Documentacion actualizada:
  - `README.md`
  - `docs/ROADMAP.md`
  - `docs/SECURITY_CHECKLIST.md`
  - `docs/DOMAIN_MODEL.md`
  - `docs/REUSABLE_SYSTEMS.md`
  - `docs/SETUP_LOG.md`
- No se modifico `.env`.
- No se escribieron secretos reales en archivos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`
  - `npm.cmd run prisma:generate`
  - `npm.cmd run prisma:migrate -- --name add_password_reset_tokens`
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`
  - `GET /health`: `200`
  - `GET /tutors` sin token con `AUTH_ENABLED=1`: `401 AUTH_TOKEN_REQUIRED`
  - `POST /auth/password-reset/request` con email existente: `200`, mensaje generico y `devResetToken` presente en development
  - `POST /auth/password-reset/request` con email inexistente: `200`, mismo mensaje generico y sin `devResetToken`
  - `POST /auth/password-reset/confirm` con token valido: `200`
  - `POST /auth/login` con password antigua durante la prueba: `401 AUTH_INVALID_CREDENTIALS`
  - `POST /auth/login` con password nueva durante la prueba: `200`, `accessToken` presente
  - Reusar el mismo token: `401 AUTH_PASSWORD_RESET_TOKEN_INVALID`
  - Token invalido: `401 AUTH_PASSWORD_RESET_TOKEN_INVALID`
  - `GET /api/docs-json`: endpoints de reset presentes, sin `security` Bearer; request documenta `200/400` y confirm documenta `200/400/401`
  - `POST /auth/password-reset/request` con `APP_ENV=production`, `AUTH_ENABLED=1` y `JWT_SECRET` temporal de proceso: `200`, sin `devResetToken`
  - consulta Prisma de `SystemEvent`: existen eventos requested/completed/failed con `layer=auth`, `module=auth` y sin claves de metadata sensibles
  - consulta Prisma de DB: `User.passwordHash` mantiene prefijo `$argon2id$`, no existe columna `password`, `PasswordResetToken` no tiene columna `token`, `tokenHash` tiene formato SHA-256 hex de 64 caracteres y no quedan tokens pendientes sin `usedAt`
  - `git diff --check` sin errores de whitespace; solo avisos LF/CRLF normales en Windows
  - Se reejecuto `db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso para restaurar el usuario demo despues de la prueba de cambio de password
  - API apagada al final y `localhost:3000` quedo libre

### Revision de documentacion post Hito 4.5

- Se reviso la documentacion base contra el estado real del repo despues de Auth, roles y reset de password.
- Se actualizaron:
  - `README.md`
  - `docs/CHAT_HANDOFF.md`
  - `docs/ARCHITECTURE.md`
  - `docs/SECURITY_CHECKLIST.md`
  - `docs/REUSABLE_SYSTEMS.md`
  - `docs/REPORTING_AND_METRICS.md`
  - `docs/DOCUMENTATION_GUIDE.md`
  - `docs/SETUP_LOG.md`
- Se corrigio el estado global del handoff: roles y reset ya estan completados; el proximo foco recomendado pasa a Hito 5 o frontend inicial segun decision del chat base.
- Se agrego en arquitectura el flujo de reset de password y se ajustaron riesgos pendientes reales: logout/invalidacion de tokens, refresh token, 2FA, Captcha, frontend, tests y despliegue.
- Se actualizo seguridad para reflejar que la API ya tiene JWT, roles, reset y proteccion de datos de credenciales.
- Se agregaron metricas/eventos de Auth y reset en reporting.
- No se instalaron dependencias.
- No se ejecutaron migraciones.
- No se ejecuto `prisma generate`.
- No se levanto la API en `localhost:3000`.

### VetLite Hito 4.6 - logout y sesiones

- Logout con revocacion simple de JWT implementado en `POST /auth/logout`.
- Cada JWT de login ahora incluye un `jti` unico.
- Modelo Prisma `AuthRevokedToken` agregado con:
  - `id`
  - `jtiHash`
  - `userId`
  - `expiresAt`
  - `revokedAt`
  - `createdAt`
- `AuthRevokedToken` se relaciona con `User` y usa `onDelete: Cascade`.
- El JWT plano no se guarda en DB; tampoco se guarda el `jti` plano. Solo se guarda `jtiHash` SHA-256.
- Indices agregados para busqueda por `jtiHash`, historial por usuario y limpieza futura por expiracion.
- Migracion aplicada:
  - `20260602184831_add_revoked_access_tokens`
- `JwtStrategy` valida que los tokens tengan `jti` y expiracion.
- `JwtAuthGuard` consulta si el `jtiHash` esta revocado antes de permitir la ruta protegida.
- Si un token revocado se usa en una ruta protegida, la API responde `401 AUTH_TOKEN_REVOKED`.
- Con `AUTH_ENABLED=0`, el modo demo local sigue abierto y no bloquea rutas ni logout por token ausente, invalido o revocado.
- Eventos `SECURITY` agregados:
  - `auth.logout`
  - `auth.revoked_token_used`
- Metadata de eventos acotada a `layer`, `module`, `reason`, `path` y `method`; no se registra JWT plano, `jti` plano ni `jtiHash`.
- Swagger/OpenAPI documenta `POST /auth/logout` con Bearer Auth y respuesta `401`.
- Documentacion actualizada:
  - `README.md`
  - `docs/CHAT_HANDOFF.md`
  - `docs/ROADMAP.md`
  - `docs/SECURITY_CHECKLIST.md`
  - `docs/DOMAIN_MODEL.md`
  - `docs/REUSABLE_SYSTEMS.md`
  - `docs/SETUP_LOG.md`
- No se modifico `.env`.
- No se escribieron secretos reales en archivos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`
  - `npm.cmd run prisma:generate`
  - `npm.cmd run prisma:migrate -- --name add_revoked_access_tokens`
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`
  - `POST /auth/login` con admin demo: `200`, `accessToken` presente, `tokenType=Bearer`, rol `ADMIN`
  - `GET /tutors` con token admin antes de logout: `200`
  - `POST /auth/logout` con token admin: `200`, mensaje `Logged out.`
  - `GET /tutors` con el mismo token despues de logout: `401 AUTH_TOKEN_REVOKED`
  - Segundo `POST /auth/logout` con el mismo token: `401 AUTH_TOKEN_REVOKED`
  - `GET /api/docs-json`: `POST /auth/logout` presente, con Bearer Auth y `401`
  - consulta Prisma de `SystemEvent`: existen `auth.logout` y `auth.revoked_token_used` con categoria `SECURITY`, `layer=auth`, `reason=access_token_revoked`, `path` y `method`
  - consulta Prisma de DB: `AuthRevokedToken` solo tiene columnas `id`, `jtiHash`, `userId`, `expiresAt`, `revokedAt`, `createdAt`; `jtiHash` tiene formato SHA-256 hex de 64 caracteres y no parece JWT
  - `npm.cmd run start:prod` con `AUTH_ENABLED=0`
  - `GET /tutors` sin token con `AUTH_ENABLED=0`: `200`
  - `POST /auth/logout` sin token con `AUTH_ENABLED=0`: `200`
  - `GET /tutors` con Bearer invalido con `AUTH_ENABLED=0`: `200`
  - `POST /auth/logout` con Bearer invalido con `AUTH_ENABLED=0`: `200`
  - API apagada al final y `localhost:3000` quedo libre

### VetLite Hito 4.7 - rate limit / proteccion anti abuso

- Rate limit reusable agregado para endpoints sensibles de Auth:
  - `POST /auth/login`
  - `POST /auth/logout`
  - `POST /auth/password-reset/request`
  - `POST /auth/password-reset/confirm`
- Configuracion central ampliada con:
  - `RATE_LIMIT_ENABLED`
  - `RATE_LIMIT_WINDOW_SECONDS`
  - `RATE_LIMIT_AUTH_MAX_ATTEMPTS`
- Defaults de desarrollo:
  - `RATE_LIMIT_ENABLED=1`
  - `RATE_LIMIT_WINDOW_SECONDS=60`
  - `RATE_LIMIT_AUTH_MAX_ATTEMPTS=5`
- `APP_ENV=production` exige `RATE_LIMIT_ENABLED=1`.
- `RATE_LIMIT_ENABLED=0` desactiva el rate limit para demo local.
- Implementacion MVP en memoria local mediante `AuthRateLimitService`; las claves de bucket se guardan hasheadas.
- Se documento que produccion multi-instancia requiere Redis u otro store compartido.
- Si se supera el limite, la API responde `429 RATE_LIMIT_EXCEEDED` manteniendo el envelope comun de errores.
- Se agrega header `Retry-After` en respuestas bloqueadas.
- Auditoria agregada con evento `SECURITY`:
  - `auth.rate_limit_exceeded`
- Metadata del evento acotada a:
  - `layer=auth`
  - `module=auth`
  - `path`
  - `method`
  - `keyType`
  - `limit`
  - `windowSeconds`
  - `attemptCount`
  - `retryAfterSeconds`
- No se guarda password, token plano, `jti`, hash de token ni clave de rate limit en metadata.
- Swagger/OpenAPI documenta `429` en login, logout y reset de password.
- Documentacion actualizada:
  - `README.md`
  - `backend/.env.example`
  - `docs/CHAT_HANDOFF.md`
  - `docs/ROADMAP.md`
  - `docs/SECURITY_CHECKLIST.md`
  - `docs/ARCHITECTURE.md`
  - `docs/REUSABLE_SYSTEMS.md`
  - `docs/SETUP_LOG.md`
- No se modifico `.env`.
- No se instalaron dependencias.
- No se modifico el modelo de datos.
- No se crearon migraciones.
- No se ejecuto `prisma generate`.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1` y `RATE_LIMIT_ENABLED=1`
  - `POST /auth/login` con admin demo: `200`, `accessToken` presente y rol `ADMIN`
  - `POST /auth/login` fallido repetido: intentos 1-5 `401 AUTH_INVALID_CREDENTIALS`, intento 6 `429 RATE_LIMIT_EXCEEDED`
  - `POST /auth/password-reset/request` repetido: intentos 1-5 `200`, intento 6 `429 RATE_LIMIT_EXCEEDED`
  - `POST /auth/password-reset/confirm` con tokens invalidos: intentos 1-5 `401 AUTH_PASSWORD_RESET_TOKEN_INVALID`, intento 6 `429 RATE_LIMIT_EXCEEDED`
  - `GET /api/docs-json`: `429` presente en login, logout, reset request y reset confirm
  - consulta Prisma de `SystemEvent`: existen eventos `auth.rate_limit_exceeded` con categoria `SECURITY`, severidad `WARNING`, `requestId`, `layer=auth`, `module=auth`, `path`, `method`, `keyType`, limite y ventana
  - consulta de metadata de eventos: sin claves sensibles como password, token, secret o jti
  - `npm.cmd run start:prod` con `AUTH_ENABLED=0` y `RATE_LIMIT_ENABLED=0`
  - `POST /auth/login` fallido repetido 7 veces con rate limit desactivado: todos `401 AUTH_INVALID_CREDENTIALS`, sin `429`
  - `GET /tutors` sin token con `AUTH_ENABLED=0`: `200`
  - `git diff --check`
  - API apagada al final y `localhost:3000` quedo libre

### VetLite Hito 4.8 - cierre QA de Auth

- Revision QA general del modulo Auth completada.
- Se reviso coherencia de:
  - `AuthController`
  - `AuthService`
  - `JwtStrategy`
  - `JwtAuthGuard`
  - `RolesGuard`
  - rate limit de Auth
  - DTOs de login, logout y reset
  - configuracion central
  - modelos Prisma relacionados
  - `SystemEvent`, common HTTP y metadata de eventos
- Se confirmo:
  - no existe campo `password` plano en Prisma.
  - `User.passwordHash` usa Argon2.
  - `PasswordResetToken` guarda solo `tokenHash`.
  - `AuthRevokedToken` guarda solo `jtiHash`.
  - los eventos de seguridad no guardan passwords, JWT, tokens planos, `jti`, hashes de token ni claves de rate limit en metadata.
  - `APP_ENV=production` exige `AUTH_ENABLED=1`.
  - `APP_ENV=production` exige `RATE_LIMIT_ENABLED=1`.
  - `JWT_SECRET` es obligatorio en produccion.
  - `GET /health`, login y reset quedan publicos.
  - `/tutors`, `/pets` y `/appointments` quedan protegidos cuando `AUTH_ENABLED=1`.
  - `DELETE` de tutores, mascotas y citas requiere `ADMIN`.
  - `AUTH_ENABLED=0` y `RATE_LIMIT_ENABLED=0` quedan documentados solo como desarrollo/demo local.
- Se actualizaron:
  - `README.md`
  - `docs/SETUP_LOG.md`
  - `docs/ROADMAP.md`
  - `docs/SECURITY_CHECKLIST.md`
  - `docs/ARCHITECTURE.md`
  - `docs/CHAT_HANDOFF.md`
- No se modifico `.env`.
- No se escribieron secretos reales en archivos.
- No se implemento frontend, refresh token, 2FA real ni Captcha real.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npx.cmd prisma validate`
  - `npx.cmd prisma migrate status`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - validacion negativa: `APP_ENV=production` con `AUTH_ENABLED=0` falla con `AUTH_ENABLED=1 is required in production.`
  - validacion negativa: `APP_ENV=production` con `RATE_LIMIT_ENABLED=0` falla con `RATE_LIMIT_ENABLED=1 is required in production.`
  - validacion negativa: `APP_ENV=production` sin `JWT_SECRET` falla con `JWT_SECRET is required in production.`
  - `GET /health` sin token con `AUTH_ENABLED=1` y `RATE_LIMIT_ENABLED=1`: `200`
  - `GET /tutors` sin token: `401 AUTH_TOKEN_REQUIRED`
  - `POST /auth/login` con admin demo: `200`, token presente y rol `ADMIN`
  - `GET /tutors` con token admin: `200`
  - usuario `STAFF` temporal creado para QA y eliminado al final
  - `DELETE /tutors/:id` con token `STAFF`: `403 AUTH_ROLE_DENIED`
  - `POST /auth/password-reset/request`: `200`, `devResetToken` presente en development
  - `POST /auth/password-reset/confirm`: `200`
  - login con password antigua despues del reset: `401 AUTH_INVALID_CREDENTIALS`
  - login con password nueva despues del reset: `200`
  - `POST /auth/logout`: `200`
  - `GET /tutors` con token revocado: `401 AUTH_TOKEN_REVOKED`
  - `POST /auth/login` fallido repetido: intentos 1-5 `401 AUTH_INVALID_CREDENTIALS`, intento 6 `429 RATE_LIMIT_EXCEEDED` con `Retry-After`
  - `GET /api/docs-json` con `SWAGGER_ENABLED=1`: `200`, OpenAPI y paths presentes
  - consulta de 50 eventos `SECURITY`: sin claves sensibles en metadata
  - `npm.cmd run start:prod` con `AUTH_ENABLED=0` y `RATE_LIMIT_ENABLED=0`
  - `GET /tutors` sin token en modo demo: `200`
  - `GET /tutors` con Bearer invalido en modo demo: `200`
  - `POST /auth/logout` sin token en modo demo: `200`
  - `POST /auth/login` fallido repetido 7 veces en modo demo: todos `401 AUTH_INVALID_CREDENTIALS`, sin `429`
- Se reejecuto `db:seed` con `DEMO_ADMIN_PASSWORD` temporal para restaurar la password demo despues de probar reset.
- API apagada al final y `localhost:3000` quedo libre.
- Resultado: Hito 4 cerrado. Pendientes fuera de este hito: refresh token, 2FA real, Captcha real y store compartido tipo Redis para rate limit multi-instancia.

## 2026-06-03

### VetLite Hito 5 - CRUD operativo de servicios, fichas clinicas y recordatorios

- CRUD operativo complementario implementado para completar la base funcional del dominio.
- Modulos agregados:
  - `backend/src/services/`
  - `backend/src/clinical-records/`
  - `backend/src/reminders/`
- `AppModule` actualizado para exponer los tres modulos nuevos.
- Endpoints agregados:
  - `GET /services`
  - `GET /services/:id`
  - `POST /services`
  - `PATCH /services/:id`
  - `DELETE /services/:id`
  - `GET /clinical-records`
  - `GET /clinical-records/:id`
  - `POST /clinical-records`
  - `PATCH /clinical-records/:id`
  - `DELETE /clinical-records/:id`
  - `GET /reminders`
  - `GET /reminders/:id`
  - `POST /reminders`
  - `PATCH /reminders/:id`
  - `DELETE /reminders/:id`
- CRUD de servicios:
  - valida nombre, descripcion, duracion, precio y estado activo.
  - mantiene nombre unico.
  - bloquea borrado si el servicio tiene citas asociadas.
- CRUD de fichas clinicas:
  - valida que `petId` exista.
  - valida `createdById` si viene informado.
  - con Auth activa, si `createdById` se omite al crear, se usa el usuario autenticado.
  - trata notas, diagnostico y tratamiento como datos sensibles para auditoria.
- CRUD de recordatorios:
  - valida que `petId` exista.
  - valida `appointmentId` si viene informado.
  - exige que la cita opcional pertenezca a la misma mascota del recordatorio.
  - usa `ReminderStatus`: `PENDING`, `DONE`, `CANCELLED`.
- Seguridad:
  - `GET`, `POST` y `PATCH` requieren usuario autenticado cuando `AUTH_ENABLED=1`.
  - `DELETE` requiere `ADMIN` mediante `@Roles(UserRole.ADMIN)`.
  - Swagger documenta Bearer Auth, `401` y `403` en los recursos nuevos.
- Auditoria:
  - eventos `service.created`, `service.updated`, `service.deleted`.
  - eventos `clinical_record.created`, `clinical_record.updated`, `clinical_record.deleted`.
  - eventos `reminder.created`, `reminder.updated`, `reminder.deleted`.
  - metadata de fichas clinicas verificada sin valores de notas, diagnostico ni tratamiento.
- Documentacion actualizada:
  - `README.md`
  - `docs/SETUP_LOG.md`
  - `docs/ROADMAP.md`
  - `docs/DOMAIN_MODEL.md`
  - `docs/SECURITY_CHECKLIST.md`
- No se modifico `.env`.
- No se instalaron dependencias.
- No se crearon migraciones.
- No se ejecuto `prisma generate`.
- No se hizo commit.
- `npm.cmd run db:check` fallo inicialmente porque PostgreSQL/Docker Desktop no estaban activos.
- Se inicio Docker Desktop y luego `docker compose up -d` dejo `vetlite-postgres` healthy.
- Se ejecuto `db:seed` con `DEMO_ADMIN_PASSWORD` temporal solo en el proceso.
- Se creo un usuario `STAFF` temporal para probar `403` y se elimino al final.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=1` y `SWAGGER_ENABLED=1`
  - `GET /health`: `200`
  - `GET /services` sin token: `401 AUTH_TOKEN_REQUIRED`
  - `GET /clinical-records` sin token: `401 AUTH_TOKEN_REQUIRED`
  - `GET /reminders` sin token: `401 AUTH_TOKEN_REQUIRED`
  - `POST /auth/login` con admin demo: `200`
  - `POST /auth/login` con usuario `STAFF` temporal: `200`
  - CRUD basico de `/services`: `POST`, `GET`, `PATCH`, `DELETE`
  - `DELETE /services/:id` con citas asociadas: `409 SERVICE_HAS_APPOINTMENTS`
  - `DELETE /services/:id` con `STAFF`: `403 AUTH_ROLE_DENIED`
  - `DELETE /services/:id` con `ADMIN`: `200`
  - CRUD basico de `/clinical-records`: `POST`, `GET`, `PATCH`, `DELETE`
  - `POST /clinical-records` con `petId` inexistente: `404 PET_NOT_FOUND`
  - `DELETE /clinical-records/:id` con `STAFF`: `403 AUTH_ROLE_DENIED`
  - `DELETE /clinical-records/:id` con `ADMIN`: `200`
  - CRUD basico de `/reminders`: `POST`, `GET`, `PATCH`, `DELETE`
  - `POST /reminders` con `petId` inexistente: `404 PET_NOT_FOUND`
  - `POST /reminders` con `appointmentId` inexistente: `404 APPOINTMENT_NOT_FOUND`
  - `DELETE /reminders/:id` con `STAFF`: `403 AUTH_ROLE_DENIED`
  - `DELETE /reminders/:id` con `ADMIN`: `200`
  - `GET /api/docs-json`: `200`, rutas nuevas presentes y `DELETE` documenta `401` y `403`
  - consulta Prisma de `SystemEvent`: existen los nueve eventos nuevos de auditoria
  - verificacion de metadata clinica: sin valores sensibles de notas, diagnostico ni tratamiento
  - `git diff --check` sin errores de whitespace; solo avisos LF/CRLF normales en Windows
  - API apagada al final y `localhost:3000` quedo libre.

### VetLite Hito 6 - configuracion del negocio

- Base inicial de configuracion del negocio implementada para separar datos editables de negocio de variables tecnicas `.env`.
- Modelo Prisma agregado:
  - `BusinessSettings`
- Tabla creada con una fila singleton esperada:
  - `id=default`
- Campos agregados:
  - nombre del negocio.
  - email, telefono y direccion de contacto.
  - moneda (`currencyCode`) y zona horaria (`timeZone`).
  - configuracion visual futura: `logoUrl`, `primaryColor` y `secondaryColor`.
  - nombres visibles para tutor, mascota, cita, servicio, ficha clinica y recordatorio.
  - flags de modulos futuros: agenda, inventario, reportes, campos personalizados, pagos y documentos.
  - flags de seguridad futuros a nivel negocio: 2FA requerido, captcha requerido y reset de password habilitado.
  - `createdAt` y `updatedAt`.
- Migracion aplicada:
  - `20260603143139_add_business_settings`
- Seed demo actualizado para crear o actualizar `BusinessSettings.default` con:
  - `businessName=VetLite Demo`
  - `currencyCode=CLP`
  - `timeZone=America/Santiago`
  - colores demo `#2563eb` y `#14b8a6`
  - agenda activa y modulos futuros apagados.
- Modulo NestJS agregado:
  - `backend/src/business-settings/`
- Endpoint agregado:
  - `GET /business-settings`
- Swagger/OpenAPI documenta el endpoint y la respuesta agrupada en:
  - `contact`
  - `localization`
  - `branding`
  - `labels`
  - `modules`
  - `security`
- Con `AUTH_ENABLED=1`, `GET /business-settings` requiere JWT como las demas rutas de negocio.
- No se implemento frontend.
- No se implemento edicion de configuracion.
- No se implementaron campos personalizados; solo quedo preparado el flag futuro.
- No se modifico `.env`.
- No se escribieron secretos reales en archivos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`
  - `npx.cmd prisma validate`
  - `npm.cmd run prisma:migrate -- --name add_business_settings`
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - `npx.cmd prisma migrate status`
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=1` y `SWAGGER_ENABLED=1`
  - `GET /health`: `200`
  - `GET /business-settings` sin token: `401`
  - `POST /auth/login` con admin demo: `200`
  - `GET /business-settings` con token admin: `200`
  - respuesta verificada con `businessName=VetLite Demo`, `currencyCode=CLP`, `timeZone=America/Santiago`, `modules.agenda=true` y `security.passwordResetEnabled=true`
  - `GET /api/docs-json`: `200`, ruta `/business-settings` presente
  - `git diff --check` sin errores de whitespace; solo avisos LF/CRLF normales en Windows
  - API apagada al final y `localhost:3000` quedo libre.

### VetLite Hito 7 - campos personalizados

- Base reusable de campos personalizados implementada para entidades de negocio.
- Enums Prisma agregados:
  - `CustomFieldEntityType`: `TUTOR`, `PET`, `APPOINTMENT`, `SERVICE`, `CLINICAL_RECORD`, `REMINDER`.
  - `CustomFieldType`: `TEXT`, `NUMBER`, `BOOLEAN`, `DATE`, `SELECT`.
- Modelos Prisma agregados:
  - `CustomFieldDefinition`: definicion creada por el negocio con `entityType`, `key`, `label`, tipo, requerido, activo, opciones, orden y timestamps.
  - `CustomFieldValue`: valor guardado para un registro concreto usando `fieldDefinitionId`, `entityType`, `entityId` y `value`.
- Migracion aplicada:
  - `20260603150856_add_custom_fields`
- Modulo NestJS agregado:
  - `backend/src/custom-fields/`
- Endpoints agregados:
  - `GET /custom-fields/definitions`
  - `GET /custom-fields/definitions/:id`
  - `POST /custom-fields/definitions`
  - `PATCH /custom-fields/definitions/:id`
  - `DELETE /custom-fields/definitions/:id`
  - `GET /custom-fields/values/:entityType/:entityId`
  - `PUT /custom-fields/values/:entityType/:entityId`
- Validaciones agregadas:
  - `key` tecnica segura, en minusculas, numeros y guion bajo.
  - `SELECT` exige opciones no vacias y sin duplicados.
  - valores compatibles con `TEXT`, `NUMBER`, `BOOLEAN`, `DATE` o `SELECT`.
  - existencia del registro destino antes de guardar valores.
  - claves desconocidas se rechazan.
- Seguridad:
  - con `AUTH_ENABLED=1`, todas las rutas de campos personalizados requieren JWT.
  - crear, editar y borrar definiciones requiere rol `ADMIN`.
  - leer y guardar valores requiere usuario autenticado.
- Borrado de definiciones:
  - si no tienen valores, se borran fisicamente.
  - si tienen valores, se desactivan con `active=false`.
- Auditoria:
  - eventos `custom_field_definition.created`, `custom_field_definition.updated`, `custom_field_definition.deleted` y `custom_field_definition.deactivated`.
  - evento `custom_field_values.updated` para guardado de valores.
  - metadata de valores registra claves creadas, editadas y limpiadas, pero no guarda valores personalizados completos.
- Seed demo actualizado para dejar `customFieldsModuleEnabled=true` en `BusinessSettings.default`.
- Swagger/OpenAPI documenta rutas, enums y respuestas.
- No se implemento frontend.
- No se implementaron reportes.
- No se implementaron formularios visuales.
- No se modifico `.env`.
- No se escribieron secretos reales en archivos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`
  - `npx.cmd prisma validate`
  - `npm.cmd run prisma:migrate -- --name add_custom_fields`
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - `npx.cmd prisma migrate status`
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=1` y `SWAGGER_ENABLED=1`
  - pruebas HTTP reales de definiciones, validaciones negativas, valores por mascota, eventos `SystemEvent`, Swagger y metadata sin valores sensibles
  - `git diff --check`
  - API apagada al final y `localhost:3000` quedo libre.

### VetLite Hito 8 - historial visible de actividad

- Base reusable de historial visible implementada para entidades de negocio.
- Se decidio crear `ActivityLog` separado de `SystemEvent`:
  - `SystemEvent` sigue siendo auditoria tecnica interna, seguridad y trazabilidad.
  - `ActivityLog` queda como historial entendible para usuario final dentro del producto.
- Enum Prisma agregado:
  - `ActivityLogEntityType`: `TUTOR`, `PET`, `APPOINTMENT`, `SERVICE`, `CLINICAL_RECORD`, `REMINDER`, `CUSTOM_FIELD`.
- Modelo Prisma agregado:
  - `ActivityLog` con `entityType`, `entityId`, `actorUserId`, `action`, `title`, `description`, `metadata` y `createdAt`.
- Migracion aplicada:
  - `20260603161014_add_activity_log`
- Modulo NestJS agregado:
  - `backend/src/activity-logs/`
- Endpoint agregado:
  - `GET /activity/:entityType/:entityId`
- Seguridad:
  - con `AUTH_ENABLED=1`, `/activity` requiere JWT por el guard global.
  - con `AUTH_ENABLED=0`, queda abierto solo para desarrollo/demo local como el resto de rutas de negocio.
- Actividad visible agregada para:
  - tutores.
  - mascotas.
  - citas.
  - servicios.
  - fichas clinicas.
  - recordatorios.
  - definiciones y valores de campos personalizados.
- Metadata visible:
  - no guarda notas, diagnostico ni tratamiento de fichas clinicas.
  - no guarda valores personalizados completos.
  - usa IDs, estados, banderas, conteos y campos modificados.
- Swagger/OpenAPI documenta `/activity`.
- No se implemento frontend.
- No se modifico `.env`.
- No se escribieron secretos reales en archivos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`
  - `npx.cmd prisma validate`
  - `npm.cmd run prisma:migrate -- --name add_activity_log`
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - `npx.cmd prisma migrate status`
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=1` y `SWAGGER_ENABLED=1`
  - `GET /health`: `200`
  - `GET /activity/PET/demo-pet-luna` sin token: `401`
  - `POST /auth/login` con admin demo: `200`
  - `POST /clinical-records` con token admin: `201`, genero `clinical_record.created`
  - `PATCH /clinical-records/:id` con token admin: `200`, genero `clinical_record.updated`
  - `GET /activity/CLINICAL_RECORD/:id` con token admin: `200`, dos actividades devueltas
  - metadata visible verificada sin valores de notas, diagnostico ni tratamiento usados en la prueba
  - `GET /api/docs-json`: `200`, ruta `/activity/{entityType}/{entityId}` presente
  - ficha clinica temporal de QA y sus dos `ActivityLog` asociados eliminados de la base local al cierre
  - `git diff --check` sin errores de whitespace; solo avisos LF/CRLF normales en Windows
  - API apagada al final y `localhost:3000` quedo libre

### VetLite Hito 9 - frontend base profesional

- Base frontend creada en `frontend/`.
- Stack implementado:
  - React + Vite + TypeScript.
  - React Router.
  - TanStack Query.
  - React Hook Form + Zod.
  - CSS propio sobrio y responsive.
  - `lucide-react` para iconos.
- Archivos principales agregados:
  - `frontend/package.json`
  - `frontend/package-lock.json`
  - `frontend/.env.example`
  - `frontend/index.html`
  - `frontend/vite.config.ts`
  - `frontend/tsconfig.json`
  - `frontend/src/api/`
  - `frontend/src/auth/`
  - `frontend/src/components/`
  - `frontend/src/pages/`
  - `frontend/src/styles.css`
- Cliente HTTP frontend agregado para:
  - usar `VITE_API_BASE_URL` o `http://localhost:3000` por defecto.
  - desempaquetar el envelope comun `success/data/meta`.
  - normalizar errores de API como `ApiError`.
  - enviar `Authorization: Bearer <token>` cuando corresponde.
- Login real agregado contra `POST /auth/login`.
- Sesion MVP guardada en `localStorage` bajo `vetlite.auth.v1`.
- Ruta protegida agregada: sin token local redirige a `/login`.
- Layout principal agregado con sidebar, topbar, navegacion base y boton logout.
- Dashboard inicial agregado con:
  - estado de `GET /health`.
  - estado de `GET /business-settings`.
  - usuario autenticado desde la respuesta de login.
- Logout conectado contra `POST /auth/logout`; limpia sesion local aunque el token ya no sea valido.
- Manejo basico de errores:
  - `401` en ruta protegida limpia sesion y redirige a login.
  - `403` se muestra como bloqueo/permisos insuficientes en el panel.
- No se implemento CRUD visual completo de tutores, mascotas ni citas.
- No se implementaron formularios dinamicos de campos personalizados.
- No se implementaron reportes, inventario, pagos ni fichas clinicas complejas.
- No se guardaron secretos reales en archivos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd install` en `frontend/`
  - `npm.cmd run lint` en `frontend/`
  - `npm.cmd run build` en `frontend/`
  - `docker compose up -d`
  - `npm.cmd run db:check` en `backend/`
  - `npm.cmd run build` en `backend/`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - `npm.cmd run start:prod` con `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=1` y `SWAGGER_ENABLED=1`
  - `GET http://localhost:3000/health`: `200`
  - `npm.cmd run dev -- --host 127.0.0.1 --port 5173` en `frontend/`
  - navegador local en `http://127.0.0.1:5173/`
  - `/` sin token redirige a `/login`
  - login demo `admin@vetlite.local` con password local temporal: dashboard cargado
  - dashboard mostro API `ok`, base `vetlite`, settings `VetLite Demo`, moneda `CLP`, zona horaria `America/Santiago` y usuario `Admin VetLite`
  - logout redirige a `/login`
  - abrir `/` despues de logout vuelve a redirigir a `/login`
  - consola del navegador sin errores

### VetLite Hito 10 - pantallas operativas iniciales

- Pantallas principales operativas agregadas al frontend:
  - `/tutors`
  - `/pets`
  - `/appointments`
- Navegacion real agregada en el layout:
  - Dashboard
  - Tutores
  - Mascotas
  - Citas
- Cliente API frontend ampliado con tipos y funciones para:
  - listar, crear, editar y eliminar tutores.
  - listar, crear, editar y eliminar mascotas.
  - listar, crear, editar y eliminar citas.
- Pantalla de tutores:
  - listado desde `GET /tutors`.
  - busqueda backend con `GET /tutors?search=...`.
  - formulario MVP para crear y editar.
  - borrado con confirmacion.
- Pantalla de mascotas:
  - listado desde `GET /pets`.
  - busqueda backend con `GET /pets?search=...`.
  - consulta auxiliar de tutores para mostrar responsable y alimentar selector.
  - formulario MVP para crear y editar.
  - borrado con confirmacion.
- Pantalla de citas:
  - listado desde `GET /appointments`.
  - consulta auxiliar de mascotas y tutores para mostrar nombres.
  - formulario MVP para crear y editar.
  - borrado con confirmacion.
- Estados comunes agregados para carga, vacio y error.
- Manejo de `401` en pantallas protegidas:
  - limpia sesion local.
  - redirige a `/login`.
- Mensajes entendibles agregados para:
  - `403` por falta de rol `ADMIN` en borrados.
  - `409` por reglas de negocio como tutor con mascotas, mascota con relaciones, cita con recordatorios o conflicto horario.
- Estilos ampliados para tablas, toolbars, modales, formularios, botones de peligro y responsive basico.
- No se implementaron campos personalizados visuales, inventario, reportes, pagos, fichas clinicas frontend, recordatorios frontend ni activity timeline visual.
- No se modifico `.env`.
- No se escribieron secretos reales en archivos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` en `frontend/`
  - `npm.cmd run build` en `frontend/`
  - `docker compose up -d`
  - `npm.cmd run build` en `backend/`
  - `npm.cmd run db:check` en `backend/`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso
  - intento de levantar API en `localhost:3000`: bloqueado por `EADDRINUSE`; se confirmo que ya existia una API VetLite respondiendo en `3000`
  - `POST /auth/login` contra API existente en `3000`: `200` con admin demo
  - `GET /tutors` sin token contra API existente en `3000`: `401 AUTH_TOKEN_REQUIRED`
  - API de QA levantada en `localhost:3001` con CORS para `http://127.0.0.1:5174`
  - frontend de QA levantado en `http://127.0.0.1:5174/` apuntando a `http://localhost:3001`
  - `/` sin token redirige a `/login`
  - login admin demo desde UI: dashboard cargado con API `ok`, settings `VetLite Demo` y rol `ADMIN`
  - `/tutors`: listado real cargado
  - `/tutors`: crear tutor temporal desde UI
  - `/tutors`: editar tutor temporal desde UI
  - `/tutors`: borrar tutor temporal desde UI con rol `ADMIN`
  - `/pets`: listado real cargado
  - `/pets`: crear mascota temporal desde UI
  - `/pets`: editar mascota temporal desde UI
  - `/pets`: borrar mascota temporal desde UI con rol `ADMIN`
  - `/appointments`: listado real cargado
  - `/appointments`: crear cita temporal desde UI
  - `/appointments`: editar cita temporal desde UI
  - `/appointments`: borrar cita temporal desde UI con rol `ADMIN`
  - `/pets`: intento de borrar mascota demo con relaciones muestra `409 PET_HAS_RELATIONS` con mensaje entendible
  - usuario `STAFF` temporal creado para QA y eliminado al final
  - login STAFF desde UI: dashboard cargado con rol `STAFF`
  - `/pets`: intento de borrar mascota con `STAFF` muestra `403 AUTH_ROLE_DENIED` con mensaje entendible
  - consola del navegador sin errores
  - consulta Prisma de limpieza: `staff=1` eliminado, `tutors=0`, `pets=0`, `appointments=0` para registros QA
  - API QA en `3001` y frontend QA en `5174` apagados al final; la API preexistente en `3000` se dejo intacta
  - `git diff --check` sin errores de whitespace; solo avisos LF/CRLF normales en Windows
  - `git status --short`

### VetLite Hito 10.5 - pulido visual profesional

- Pulido visual del frontend realizado antes de avanzar a campos personalizados visuales.
- Login refinado:
  - tono mas profesional de panel operativo.
  - card mas limpia, sin gradientes decorativos.
  - boton principal y estados de foco consistentes.
- Layout principal refinado:
  - sidebar con jerarquia de marca, seccion de operaciones y estado de cuenta.
  - topbar con contexto de pantalla, rol visible y logout en espanol.
  - menu movil revisado con backdrop y cierre claro.
- Dashboard refinado:
  - titulo actualizado a panel operativo.
  - tarjetas de estado con bordes, badges y jerarquia mas consistente.
  - resumen inferior convertido en banda compacta.
- Listados refinados:
  - tablas mas legibles y densas.
  - toolbars con conteos visibles.
  - acciones compactas con iconos `lucide-react`.
  - separadores de texto normalizados a ASCII.
- Formularios y dialogos refinados:
  - espaciado mas claro.
  - cabeceras y footers de modal mas sobrios.
  - botones, inputs, errores y estados vacios alineados con el sistema visual.
- CSS propio mantenido; no se instalaron librerias visuales nuevas.
- No se cambiaron endpoints, backend, contratos API, permisos ni CRUDs disponibles.
- Capturas guardadas:
  - `docs/screenshots/hito-10-5-login.png`
  - `docs/screenshots/hito-10-5-dashboard.png`
  - `docs/screenshots/hito-10-5-mobile-menu.png`
- Documentacion actualizada:
  - `README.md`
  - `docs/SETUP_LOG.md`
  - `docs/ROADMAP.md`
  - `docs/ARCHITECTURE.md`
- No se modifico `.env`.
- No se escribieron secretos reales en archivos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` en `frontend/`
  - `npm.cmd run build` en `frontend/`
  - `docker compose ps`
  - `npm.cmd run db:check` en `backend/`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD` temporal en proceso para asegurar login demo local
  - `GET http://localhost:3000/health`: `200`
  - `GET http://127.0.0.1:5173/`: `200`
  - navegador local en `http://127.0.0.1:5173/`
  - login admin demo desde UI: dashboard cargado con API `ok`, settings `VetLite Demo` y rol `ADMIN`
  - navegacion probada: Dashboard, Tutores, Mascotas y Citas
  - `/tutors`: abrir/cerrar formulario
  - `/tutors`: crear tutor temporal desde UI
  - `/tutors`: editar tutor temporal desde UI
  - `/tutors`: buscar y borrar tutor temporal desde UI para limpiar la base demo
  - `/pets`: listado real cargado y formulario abierto/cerrado
  - `/appointments`: listado real cargado y formulario abierto/cerrado
  - responsive basico revisado en viewport movil con menu lateral
  - consola del navegador sin errores
  - `git diff --check`
  - `git status --short`

### VetLite Hito 10.6 - transiciones y microinteracciones UI

- Transiciones y microinteracciones sobrias agregadas al frontend sin cambiar backend, endpoints ni logica CRUD.
- CSS propio ampliado con tokens de movimiento:
  - `--duration-fast: 140ms`
  - `--duration-base: 180ms`
  - `--duration-slow: 220ms`
  - curvas de easing consistentes para UI de gestion.
- Modales refinados:
  - entrada de overlay y superficie.
  - salida animada de overlay y superficie antes de desmontar.
  - cierre por boton, backdrop, Cancelar y tecla Escape.
  - `aria-labelledby` y `aria-describedby` agregados para que el dialogo tenga nombre accesible.
- Menu movil refinado:
  - backdrop mantenido montado con opacidad y `pointer-events`.
  - sidebar con transicion de entrada/salida.
  - cierre por boton, backdrop y Escape.
  - `aria-expanded` agregado al boton de apertura.
- Cambios de pantalla principales suavizados con entrada por opacidad, evitando `transform` en `.content` para no romper el `position: fixed` de los overlays.
- Mensajes y feedback visual:
  - errores de campo y alertas de formulario entran con transicion corta.
  - estados de carga, vacio y error tienen aparicion suave.
  - filas de tabla, botones, icon buttons, badges, chips, inputs y buscadores tienen transiciones discretas.
- Se agrego soporte global para `prefers-reduced-motion`, reduciendo animaciones y transiciones.
- No se agregaron dependencias nuevas.
- No se modifico `.env`.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` en `frontend/`
  - `npm.cmd run build` en `frontend/`
  - `npm.cmd run db:check` en `backend/`
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD=local-demo-password` temporal para sincronizar el login demo local.
  - navegador integrado en `http://127.0.0.1:5173/`
  - login admin demo desde UI: dashboard cargado.
  - navegacion probada: Dashboard, Tutores, Mascotas y Citas.
  - modal de crear tutor probado: apertura, validaciones visibles, cierre y desmontaje.
  - overlay de modal verificado con bounds de viewport completo: `left=0`, `top=0`, `width=1280`, `height=720`.
  - menu movil probado en viewport `390x760`: apertura, sidebar visible, cierre y backdrop desactivado.
  - consola del navegador sin errores.
- Capturas 10.6 no se conservaron: el capturador del navegador integrado quedo con timeout de `Page.captureScreenshot` durante la revision y la alternativa headless local no fue confiable en esta sesion. El resultado visual se valido por navegador y DOM: overlay global, transiciones sobrias, sin solapes detectados y menu movil funcional.

### VetLite Hito 10.7 - ajuste fino de suavidad UI

- Ajuste fino de la suavidad percibida del frontend sobre la base del Hito 10.6.
- Se mantuvo el alcance estrictamente visual:
  - no se cambio backend.
  - no se cambiaron endpoints.
  - no se cambio logica CRUD.
  - no se agregaron librerias nuevas.
- Duraciones CSS ajustadas para que el movimiento sea mas perceptible sin sentirse lento:
  - `--duration-fast`: de `140ms` a `160ms`.
  - `--duration-base`: de `180ms` a `240ms`.
  - `--duration-slow`: de `220ms` a `300ms`.
- Easing base ajustado a `cubic-bezier(0.22, 1, 0.36, 1)` para entradas y deslizamientos mas suaves.
- Modales refinados:
  - entrada de superficie y overlay ahora usa `300ms`.
  - salida de superficie y overlay ahora usa `240ms`.
  - el delay de desmontaje de `ResourceDialog` subio de `160ms` a `240ms` para que el cierre alcance a percibirse.
  - movimiento de entrada/salida levemente mas visible, sin cambiar estructura ni contenido.
- Menu movil refinado:
  - sidebar y backdrop pasan a `300ms`.
  - el panel usa easing enfatizado para deslizarse mas natural.
- Cambios de pantalla, estados de carga, vacio, error, tablas, inputs, botones y badges heredan los nuevos tokens de movimiento.
- Ajuste posterior tras prueba visual:
  - los modales se mantuvieron sin cambios porque el cierre/apertura ya se percibia correcto.
  - se agrego `--duration-page: 380ms` para que el cambio entre Dashboard, Tutores, Mascotas y Citas sea mas visible sin sentirse lento.
  - encabezados, paneles principales y resumenes de pagina usan una entrada suave vertical con `page-section-in`.
  - el titulo activo de la topbar se remonta por ruta y entra con un fade breve para evitar un corte seco al cambiar de menu.
  - el cambio visual de item activo en la navegacion usa `240ms` para color, fondo y borde.
  - se agrego favicon SVG estatico para evitar el 404 de `favicon.ico` durante la revision de consola.
- `prefers-reduced-motion` se mantuvo intacto.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` en `frontend/`.
  - `npm.cmd run build` en `frontend/`.
  - `npm.cmd run db:check` en `backend/`.
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD=local-demo-password` temporal para sincronizar el login demo local.
  - login real desde formulario React usando Edge/CDP: `ok`.
  - navegacion probada: Dashboard, Tutores, Mascotas y Citas.
  - modales probados: crear tutor, crear mascota y crear cita abren/cierran correctamente.
  - duraciones computadas verificadas en navegador: modal `0.3s`, overlay `0.3s`, menu movil `0.3s`.
  - tras el ajuste posterior, navegacion principal verificada con `page-in 0.38s`, `page-section-in 0.38s`, titulo de topbar `route-label-in 0.24s` y transicion de item activo `0.24s`.
  - menu movil probado en viewport `390x760`: abre/cierra correctamente.
  - consola del navegador sin errores despues de agregar favicon SVG estatico.

## 2026-06-04

### VetLite Hito 11 - agenda visual tipo calendario

- Agenda visual interna de citas implementada sobre la pantalla existente `/appointments`.
- Se instalo FullCalendar en `frontend/`:
  - `@fullcalendar/react`
  - `@fullcalendar/core`
  - `@fullcalendar/daygrid`
  - `@fullcalendar/timegrid`
  - `@fullcalendar/interaction`
- La pantalla de citas ahora permite alternar entre:
  - Calendario.
  - Lista/tabla.
- Vista calendario agregada con:
  - Mes.
  - Semana.
  - Dia.
  - indicador de fecha actual.
  - eventos coloreados por estado.
  - contenido de evento con hora, mascota, motivo y estado.
- Crear cita desde calendario:
  - click en horario abre el formulario existente.
  - inicio y termino quedan precargados desde el horario seleccionado.
- Editar cita desde calendario:
  - click en evento abre el formulario existente en modo edicion.
- Drag and drop implementado:
  - mover evento llama `PATCH /appointments/:id` con `startAt` y `endAt`.
  - si la API responde conflicto, el evento vuelve visualmente a su posicion anterior y se muestra error entendible.
- Resize implementado:
  - cambiar duracion llama `PATCH /appointments/:id` con `startAt` y `endAt`.
  - se agrego una manilla visual discreta para que el resize sea usable en eventos de 30 minutos.
- Responsive basico:
  - toolbar y selector Calendario/Lista se adaptan a movil.
  - la grilla semanal usa scroll horizontal interno para no ensanchar toda la pagina.
- Backend actualizado de forma compatible:
  - `GET /appointments` sigue funcionando sin filtros.
  - `GET /appointments?from=...&to=...` devuelve citas que se solapan con el rango visible.
  - rangos invertidos responden `400 APPOINTMENT_FILTER_INVALID_RANGE`.
  - Swagger documenta `from` y `to`.
- No se implemento integracion real con Google Calendar.
- No se implemento OAuth Google.
- No se implementaron webhooks, agenda por profesional, notificaciones externas ni campos personalizados de calendario.
- No se modifico `.env`.
- No se guardaron secretos.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd install @fullcalendar/react @fullcalendar/core @fullcalendar/daygrid @fullcalendar/timegrid @fullcalendar/interaction` en `frontend/`.
  - `npm.cmd run lint` en `frontend/`.
  - `npm.cmd run build` en `frontend/`.
  - `npm.cmd run lint` en `backend/`.
  - `npm.cmd run build` en `backend/`.
  - `npm.cmd run db:check` en `backend/`.
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD=local-demo-password` temporal.
  - Backend QA levantado en `http://localhost:3001` con `AUTH_ENABLED=1`.
  - Frontend QA levantado en `http://127.0.0.1:5174/` apuntando a `http://localhost:3001`.
  - `POST /auth/login` con admin demo: `200`.
  - `GET /appointments` con token: `200`, compatible sin filtros.
  - `GET /appointments?from=2026-06-01T00:00:00.000Z&to=2026-06-02T00:00:00.000Z`: devuelve la cita demo.
  - `GET /appointments?from=2026-06-10T00:00:00.000Z&to=2026-06-11T00:00:00.000Z`: devuelve rango vacio.
  - `GET /appointments` con `from` posterior a `to`: `400 APPOINTMENT_FILTER_INVALID_RANGE`.
  - login real desde UI: correcto.
  - `/appointments`: calendario carga como vista principal.
  - vista Lista: tabla anterior sigue disponible.
  - crear cita desde horario de calendario: correcto.
  - editar cita desde evento de calendario: correcto.
  - drag and drop sin conflicto: correcto.
  - resize de duracion: correcto.
  - drag and drop hacia horario ocupado por la misma mascota: `409 APPOINTMENT_TIME_CONFLICT`, reversa visual correcta y error visible.
  - vista Mes y vista Dia verificadas.
  - responsive movil `390x760` verificado sin scroll horizontal global.
  - consola del navegador sin errores.
  - cita temporal de QA eliminada al cierre; base local quedo con la cita demo.

### VetLite Hito 12 - configuracion editable del negocio

- Configuracion del negocio convertida en flujo editable sin tocar `.env`.
- Backend actualizado:
  - `PATCH /business-settings` agregado sobre la fila singleton `default`.
  - DTOs agregados para validar nombre del negocio, contacto, moneda, zona horaria, colores hex, labels, flags de modulos y flags de seguridad.
  - `GET /business-settings` se mantiene protegido como ruta de negocio.
  - `PATCH /business-settings` requiere rol `ADMIN` cuando `AUTH_ENABLED=1`.
  - Cambios auditados con `SystemEvent` mediante accion `business_settings.updated`, actor, request y `changedFields`.
  - No se agrego migracion porque el modelo `BusinessSettings` ya tenia los campos necesarios.
- Frontend actualizado:
  - ruta `/settings` agregada al router y al layout.
  - pantalla Configuracion agregada con formulario real conectado al backend.
  - campos visibles: nombre del negocio, email, telefono, direccion, moneda, zona horaria, colores basicos, labels y flags existentes.
  - UI bloquea guardado para `STAFF` y muestra aviso de permiso.
  - validaciones visuales agregadas para formato de email, textos, moneda y colores.
- Documentacion actualizada:
  - `README.md`
  - `docs/ROADMAP.md`
  - `docs/DOMAIN_MODEL.md`
  - `docs/CHAT_HANDOFF.md`
  - `docs/SETUP_LOG.md`
- No se implemento subida real de logo.
- No se implemento multiempresa.
- No se modifico `.env`.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` en `backend/`.
  - `npm.cmd run build` en `backend/`.
  - `npm.cmd run db:check` en `backend/`.
  - `npm.cmd run lint` en `frontend/`.
  - `npm.cmd run build` en `frontend/` (Vite mantiene warning conocido de chunk mayor a 500 kB).
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD=local-demo-password` temporal de proceso.
  - Backend QA levantado en `http://localhost:3001` con `AUTH_ENABLED=1`.
  - Frontend QA levantado en `http://127.0.0.1:5174/` apuntando a `http://localhost:3001`.
  - `POST /auth/login` admin demo: `200`.
  - `GET /business-settings` sin token: `401 AUTH_TOKEN_REQUIRED`.
  - `GET /business-settings` con token admin: `200`.
  - `PATCH /business-settings` con token admin: `200`, persistencia confirmada con `GET`.
  - `PATCH /business-settings` con color invalido: `400 VALIDATION_ERROR`.
  - Usuario `STAFF` temporal creado para QA.
  - `POST /auth/login` STAFF temporal: `200`.
  - `PATCH /business-settings` con token STAFF: `403 AUTH_ROLE_DENIED`.
  - `SystemEvent` verificado para `business_settings.updated` con `entityType=BusinessSettings`, `entityId=default`, `module=business-settings` y `changedFields`.
  - UI admin: abrir `/settings`, editar nombre del negocio, guardar, recargar y confirmar persistencia.
  - UI validacion: color invalido muestra `Usa formato #RRGGBB.`.
  - UI STAFF: pantalla carga, muestra aviso de rol, campos y boton Guardar deshabilitados.
  - consola del navegador sin errores.
  - Configuracion demo restaurada a valores del seed y usuario STAFF temporal eliminado al cierre.
  - `git diff --check` sin errores de whitespace; solo avisos LF/CRLF normales en Windows.
  - API QA en `3001` y frontend QA en `5174` apagados al final; ambos puertos quedaron libres.

## 2026-06-05

### VetLite Hito 13 - campos personalizados en frontend

- Soporte visual inicial de campos personalizados agregado al frontend usando el backend existente.
- Cliente API frontend ampliado con tipos y funciones para:
  - listar, crear, editar y eliminar definiciones de `/custom-fields/definitions`.
  - leer y guardar valores de `/custom-fields/values/:entityType/:entityId`.
- UI generica agregada para definiciones y valores:
  - entidades soportadas: `TUTOR`, `PET`, `APPOINTMENT`, `SERVICE`, `CLINICAL_RECORD` y `REMINDER`.
  - tipos soportados: `TEXT`, `NUMBER`, `BOOLEAN`, `DATE` y `SELECT`.
  - mensajes entendibles para `401`, `403`, `400` y conflictos de campos personalizados.
- Pantalla `/settings` actualizada:
  - nueva seccion de administracion de campos personalizados.
  - listado con filtros por entidad y estado.
  - `ADMIN` puede crear, editar y activar/desactivar definiciones.
  - `STAFF` ve la seccion pero no puede crear ni editar definiciones.
- Pantalla `/pets` actualizada como primer caso visible:
  - muestra resumen de valores personalizados activos por mascota.
  - permite editar valores personalizados desde un modal generico.
  - al guardar, invalida las consultas de valores y refleja persistencia desde el backend real.
- No se cambio el modelo Prisma.
- No se rehizo el CRUD existente de mascotas ni configuracion.
- No se instalaron dependencias nuevas.
- No se modifico `.env`.
- No se hizo commit.
- Documentacion actualizada:
  - `README.md`
  - `docs/ROADMAP.md`
  - `docs/SETUP_LOG.md`
- Verificaciones ejecutadas:
  - `npm.cmd run lint` en `frontend/`.
  - `npm.cmd run build` en `frontend/` (Vite mantiene warning conocido de chunk mayor a 500 kB).
  - `npm.cmd run lint` en `backend/`.
  - `npm.cmd run build` en `backend/`.
  - `npm.cmd run db:check` en `backend/`.
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD=local-demo-password` temporal.
  - Backend QA levantado en `http://localhost:3001` con `AUTH_ENABLED=1`.
  - Frontend QA levantado en `http://127.0.0.1:5174/` apuntando a `http://localhost:3001`.
  - UI admin: login admin demo correcto.
  - UI admin: `/custom-fields` muestra seccion de campos personalizados.
  - UI admin: crear definicion `PET` tipo `SELECT` con opciones `Bajo`, `Medio`, `Alto`.
  - UI admin: editar label de la definicion.
  - UI admin: desactivar y reactivar la definicion desde la tabla.
  - UI admin: `/pets` muestra el campo personalizado en Mascotas.
  - UI admin: editar valor personalizado de Luna a `Alto`, recargar y confirmar persistencia.
  - Usuario `STAFF` temporal creado para QA.
  - UI STAFF: login correcto, rol visible como `STAFF`.
  - UI STAFF: `/settings` muestra aviso de permiso y boton Crear campo deshabilitado.
  - API STAFF: `POST /custom-fields/definitions` responde `403 AUTH_ROLE_DENIED`.
  - Consola del navegador sin errores.
  - Definicion `qa_energy_level`, valor de prueba y usuario STAFF temporal eliminados al cierre.
  - API QA en `3001` y frontend QA en `5174` apagados al final; ambos puertos quedaron libres.
  - `git diff --check` sin errores de whitespace; solo avisos LF/CRLF normales en Windows.

### VetLite Hito 14 - archivos adjuntos y foto principal de mascota

- Base reusable de archivos adjuntos implementada.
- Backend actualizado:
  - Enums Prisma `AttachmentEntityType` y `AttachmentCategory` agregados.
  - Modelo Prisma `Attachment` agregado con `entityType`, `entityId`, `category`, `fileName`, `mimeType`, `sizeBytes`, `storageKey`, `isPrimary` y `createdAt`.
  - Migracion aplicada:
    - `20260605184119_add_attachments`
  - Modulo `backend/src/attachments/` agregado con endpoints protegidos para:
    - listar adjuntos por entidad.
    - subir adjunto.
    - subir foto principal de mascota.
    - marcar adjunto como principal.
    - obtener archivo por endpoint seguro.
    - eliminar adjunto.
  - Archivos guardados localmente bajo `backend/uploads/`.
  - `backend/uploads/` agregado a `.gitignore`.
  - `storageKey` se genera server-side y se resuelve dentro de `backend/uploads/` para evitar path traversal.
  - La API devuelve `fileUrl` y no expone rutas internas.
  - Foto de mascota limitada a JPEG, PNG o WebP hasta 5 MB.
  - `PetResponse` ahora incluye `primaryPhoto` como metadata opcional, sin bytes ni base64.
  - Borrado de mascota bloquea tambien si existen adjuntos para evitar archivos huerfanos.
  - Auditoria `SystemEvent` y actividad visible `ActivityLog` agregadas para cambios de adjuntos sin guardar contenido del archivo.
- Frontend actualizado:
  - Cliente API soporta `FormData`.
  - Tipos y funciones de adjuntos agregados en `frontend/src/api/vetlite-api.ts`.
  - `/pets` muestra miniatura de foto principal o fallback por inicial.
  - El formulario de edicion de mascota muestra gestor de foto principal con subir/cambiar/eliminar.
  - La descarga de imagen usa `fetch` autenticado y `Blob`, no URL con token.
- No se implemento cloud storage, recetas PDF ni carrusel multimedia completo.
- No se modifico `.env` con secretos reales.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`.
  - `npx.cmd prisma validate`.
  - `npm.cmd run prisma:migrate -- --name add_attachments`.
  - `npm.cmd run prisma:generate`.
  - `npm.cmd run lint` en `backend/`.
  - `npm.cmd run build` en `backend/`.
  - `npm.cmd run db:check` en `backend/`.
  - `npm.cmd run lint` en `frontend/`.
  - `npm.cmd run build` en `frontend/` (Vite mantiene warning conocido de chunk mayor a 500 kB).
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD=local-demo-password` temporal de proceso.
  - Backend QA levantado en `http://localhost:3001` con `AUTH_ENABLED=1`.
  - Frontend QA levantado en `http://127.0.0.1:5174/` apuntando a `http://localhost:3001`.
  - `POST /auth/login` admin demo: `200`.
  - HTTP real con token:
    - `POST /attachments/pets/demo-pet-luna/main-photo`: sube PNG y lo marca principal.
    - segunda subida por el mismo endpoint cambia la foto principal.
    - `PATCH /attachments/:id/primary`: marca una foto existente como principal.
    - `GET /attachments/entity/PET/demo-pet-luna?category=PHOTO`: lista adjuntos.
    - `GET /attachments/:id/file`: devuelve `image/png` binario.
    - `DELETE /attachments/:id`: elimina metadata y archivo local.
  - Prisma verificado: `SystemEvent` y `ActivityLog` registran acciones de adjuntos sin base64 ni contenido de archivo en metadata.
  - UI real en Browser integrado:
    - login admin demo correcto.
    - `/pets` carga tabla real y muestra fallback por inicial cuando no hay foto.
    - foto subida por backend real se renderiza en tabla como imagen autenticada.
    - cambio de foto principal se refleja al refrescar y reabrir formulario.
    - formulario de edicion muestra imagen, boton `Cambiar foto` y boton `Eliminar foto`.
    - eliminacion desde UI vuelve al fallback y quita acciones de foto existente.
  - Limitacion de Browser integrado: no expone `setInputFiles`, `File`, `Blob`, `FormData`, `DataTransfer` ni selector nativo controlable para automatizar una carga desde el file picker; por eso la subida/cambio se verifico por HTTP real y su reflejo visual en UI, y la eliminacion si se ejecuto desde UI.
  - Adjuntos temporales de QA limpiados de base de datos y almacenamiento local.
  - `backend/uploads/` no aparece como tracked en Git y no quedaron archivos temporales.

## 2026-06-06

### VetLite Hito 15 - pantallas operativas complementarias

- Pantallas frontend operativas agregadas para:
  - `/services`.
  - `/clinical-records`.
  - `/reminders`.
- Navegacion principal ampliada con labels configurables de `BusinessSettings` para Servicios, Fichas clinicas y Recordatorios.
- Cliente API frontend ampliado con tipos y funciones para CRUD de los tres recursos.
- Pantalla Servicios:
  - lista nombre, descripcion, duracion, precio formateado con la moneda del negocio, estado y fecha de actualizacion.
  - permite crear, editar y eliminar.
  - muestra conflicto entendible cuando un servicio tiene citas asociadas.
- Pantalla Fichas clinicas:
  - lista titulo, mascota, autor y fechas.
  - no muestra notas, diagnostico ni tratamiento en la tabla.
  - permite crear, editar y eliminar contenido clinico sensible dentro de un modal con aviso visible.
- Pantalla Recordatorios:
  - lista titulo, fecha, estado, mascota y cita asociada.
  - permite crear, editar, eliminar y cambiar estados `PENDING`, `DONE` y `CANCELLED`.
- Campos personalizados:
  - `CustomFieldValuesEditor` y `CustomFieldValuesSummary` reutilizados sin crear formularios por entidad.
  - valores `SERVICE`, `CLINICAL_RECORD` y `REMINDER` se guardaron desde las pantallas nuevas y persistieron tras recarga/navegacion.
- UX:
  - se reutilizaron tablas, dialogos, estados de carga/vacio/error, transiciones, responsive e iconos Lucide existentes.
  - mensajes claros confirmados para `403` y `409`; la capa comun mantiene mensajes para `401` y `404`.
  - responsive movil `390x760` verificado sin scroll horizontal global.
- Seguridad y auditoria:
  - la tabla clinica no expone notas, diagnostico ni tratamiento.
  - `SystemEvent` y `ActivityLog` revisados sin los textos clinicos sensibles ni valores personalizados completos usados en QA.
  - logs tecnicos revisados sin contenido clinico sensible ni valores personalizados completos.
- No se modifico Prisma.
- No se crearon migraciones.
- No se instalaron dependencias.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` en `frontend/`.
  - `npm.cmd run build` en `frontend/` (Vite mantiene warning conocido de chunk mayor a 500 kB).
  - `npm.cmd run lint` en `backend/`.
  - `npm.cmd run build` en `backend/`.
  - `npm.cmd run db:check` en `backend/`.
  - `npm.cmd run db:seed` con `DEMO_ADMIN_PASSWORD=local-demo-password` temporal.
  - Backend QA levantado en `http://localhost:3001` con Auth activa.
  - Frontend QA levantado en `http://127.0.0.1:5174/` apuntando a `http://localhost:3001`.
  - UI ADMIN: crear, editar y eliminar servicio temporal.
  - UI ADMIN: crear, editar y eliminar ficha clinica temporal.
  - UI ADMIN: crear, editar y eliminar recordatorio temporal; estado cambiado de `PENDING` a `DONE`.
  - UI ADMIN: crear definiciones temporales para `SERVICE`, `CLINICAL_RECORD` y `REMINDER`.
  - UI ADMIN: guardar valores personalizados desde las tres pantallas y confirmar persistencia despues de recargar/navegar.
  - UI STAFF: `DELETE` de servicio, ficha clinica y recordatorio responde `403 AUTH_ROLE_DENIED` con mensaje visible.
  - UI ADMIN: intento de eliminar servicio demo relacionado responde `409 SERVICE_HAS_APPOINTMENTS` con mensaje visible.
  - consola del navegador sin errores ni warnings.
  - auditoria y actividad visible sin notas, diagnostico, tratamiento ni valores personalizados completos.
  - registros, definiciones, valores personalizados y usuario STAFF temporales eliminados al cierre.
  - API QA en `3001` y frontend QA en `5174` apagados al final; ambos puertos quedaron libres.
  - `git diff --check`.
  - `git status --short`.

## 2026-06-11

### VetLite Hito 16 - historial visible de actividad en frontend

- Componente reusable `frontend/src/components/ActivityTimeline.tsx` agregado.
- Cliente API frontend ampliado con tipos `ActivityLog` / `ActivityLogEntityType` y funcion `listActivity`.
- Historial disponible desde Tutores, Mascotas, Citas, Servicios, Fichas clinicas y Recordatorios.
- Citas permite abrir historial desde la tabla y desde el formulario de edicion abierto por un evento del calendario.
- Timeline muestra accion entendible, descripcion opcional, fecha/hora y nombre del usuario responsable cuando existe.
- `/activity` ampliado de forma compatible para incluir `actorUser` con `id` y `name`; no se modifico Prisma ni se crearon migraciones.
- Metadata visible protegida por allowlist:
  - traduce campos modificados, estados, presencia de datos, conteos y metadata util de archivos.
  - no renderiza metadata arbitraria, IDs tecnicos, notas clinicas completas, diagnostico, tratamiento, valores personalizados completos, tokens, hashes, secretos ni `storageKey`.
- Labels de `BusinessSettings` aplicados a triggers, titulos y texto visible del historial.
- Estados de carga, vacio, error y manejo `401` reutilizados desde la base frontend.
- Responsive movil y transiciones alineados con el diseno actual.
- No se instalaron dependencias.
- No se modifico Prisma.
- No se crearon migraciones.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` y `npm.cmd run build` en frontend.
  - `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd run db:check` en backend.
  - Backend QA levantado en `http://localhost:3001` con Auth activa.
  - Frontend QA levantado en `http://127.0.0.1:5174/` apuntando a `http://localhost:3001`.
  - Creacion y edicion temporal de tutor, mascota, cita, servicio, ficha clinica y recordatorio; cada timeline mostro ambas acciones.
  - Responsable visible confirmado como `Admin VetLite`.
  - `GET /activity/PET/:id` sin token respondio `401`.
  - Actividad de campos personalizados confirmada sin mostrar el valor completo usado en QA.
  - Actividad de foto principal confirmada con categoria, estado principal y tamano, sin mostrar `attachmentId`, `mimeType` ni `storageKey`.
  - Ficha clinica confirmada sin notas, diagnostico ni tratamiento completos en API ni timeline.
  - Label temporal `Paciente` confirmado en trigger, titulo y actividad; configuracion restaurada a `Mascota`.
  - Estado vacio confirmado para un registro demo sin actividad.
  - Cita confirmada desde calendario: editar evento y abrir `Ver historial`.
  - Responsive movil `390x760` sin scroll horizontal global.
  - Consola del navegador sin errores ni warnings.
  - Datos, adjunto, archivo local, campo personalizado, valores, actividad y eventos QA eliminados al cierre.
  - API QA en `3001` y frontend QA en `5174` apagados al final; ambos puertos quedaron libres.
  - `git diff --check`.

## 2026-06-12

### VetLite Hito 17 - galeria multimedia reusable

- Componente reusable `frontend/src/components/AttachmentGallery.tsx` agregado.
- Primera integracion completa realizada en la edicion de Mascotas:
  - foto principal destacada.
  - miniaturas para el resto de imagenes.
  - lightbox/carrusel responsive con controles y navegacion por teclado.
  - subida de imagenes y documentos.
  - cambio de foto principal.
  - borrado con confirmacion.
  - estados de carga, vacio y error.
- Archivos no visuales:
  - PDF mostrado como documento, sin intentar renderizarlo como imagen.
  - nombre, categoria, tamano, fecha y accion de descarga visible.
- Backend ampliado sin cambiar Prisma:
  - carga generica acepta JPEG, PNG, WebP y PDF hasta 5 MB.
  - firma binaria y MIME declarado deben coincidir.
  - categoria `PHOTO` exige imagen.
  - solo adjuntos visuales `PHOTO` pueden marcarse principales.
  - `storageKey` y rutas internas siguen fuera de respuestas publicas.
- Seguridad y auditoria:
  - JWT requerido para listar, subir, marcar principal, descargar y eliminar.
  - path traversal sigue bloqueado por resolucion dentro de `backend/uploads/`.
  - `SystemEvent` y `ActivityLog` revisados sin `storageKey`, base64 ni contenido de archivos.
- UX:
  - iconos y tooltips en acciones compactas.
  - responsive `390x760` verificado sin overflow horizontal global.
  - `prefers-reduced-motion` reutiliza la regla global existente.
- No se instalaron dependencias.
- No se modifico Prisma.
- No se crearon migraciones.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` y `npm.cmd run build` en frontend.
  - `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd run db:check` en backend.
  - `npx.cmd prisma validate` y `npx.cmd prisma migrate status`: esquema valido y base al dia.
  - `git diff --check`.
  - `GET /attachments/entity/PET/demo-pet-luna` sin token: `401 AUTH_TOKEN_REQUIRED`.
  - upload PNG y JPEG validos: `201`.
  - upload PDF en categoria `DOCUMENT`: `201`.
  - archivo `text/plain` invalido: `400 ATTACHMENT_FILE_TYPE_NOT_ALLOWED`.
  - PDF usado como `PHOTO`: `400 ATTACHMENT_PHOTO_REQUIRES_IMAGE`.
  - archivo mayor a 5 MB: `413 PAYLOAD_TOO_LARGE`.
  - PDF marcado principal: `400 ATTACHMENT_PRIMARY_REQUIRES_PHOTO`.
  - cambio de foto principal confirmado por API, UI y recarga.
  - descarga PDF autenticada confirmada con firma `%PDF-`; el navegador integrado no soporta capturar descargas, pero el boton y el endpoint real fueron verificados.
  - UI real: galeria con dos imagenes, lightbox/carrusel, flechas, Escape, documento separado, cambio de principal, confirmacion/borrado y estado vacio.
  - consola del navegador sin errores ni warnings.
  - respuestas frontend/API sin `storageKey`.
  - adjuntos, archivos locales, auditoria y actividad QA eliminados al cierre.
  - backend QA en `3001` y frontend QA en `5174` apagados al final.

### VetLite Hito 18 - campos personalizados completos

- Integracion visual de campos personalizados completada en Tutores y Citas.
- Tutores:
  - tabla con columna `Personalizados` y resumen compacto.
  - accion por fila para abrir `CustomFieldValuesEditor` en modal.
- Citas:
  - lista/tabla con columna `Personalizados` y resumen compacto.
  - accion por fila para abrir el editor generico.
  - formulario de edicion con acceso a campos personalizados.
  - acceso confirmado desde una cita abierta por evento de FullCalendar.
- Se reutilizaron `CustomFieldValuesSummary` y `CustomFieldValuesEditor`; no se crearon componentes por entidad ni se cambio el contrato API.
- Resumen limitado a tres valores y contador `+N` cuando existen mas campos con valor.
- Botones de acciones inline ajustados para envolver y apilar correctamente en movil.
- Consistencia confirmada en Tutor, Pet, Appointment, Service, ClinicalRecord y Reminder.
- Seguridad y validacion:
  - `TEXT`, `NUMBER`, `BOOLEAN`, `DATE` y `SELECT` probados en `TUTOR` y `APPOINTMENT`.
  - requeridos, activos/inactivos, orden configurado, valores vacios, guardado, edicion, limpieza y recarga probados.
  - `401 AUTH_TOKEN_REQUIRED`, `403 AUTH_ROLE_DENIED`, escritura de valores por `STAFF` y error de tipo verificados.
  - `SystemEvent`, `ActivityLog` y logs tecnicos revisados sin valores personalizados completos.
- UX:
  - resumen compacto confirmado en ambas tablas.
  - editor desde cita abierta en calendario confirmado.
  - responsive `390x760` sin overflow horizontal global; tablas mantienen scroll interno y modales/formulario caben.
  - consola del navegador sin errores ni warnings.
- No se instalaron dependencias.
- No se modifico Prisma.
- No se crearon migraciones.
- No se hizo commit.
- Verificaciones ejecutadas:
  - `npm.cmd run lint` y `npm.cmd run build` en frontend.
  - `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd run db:check` en backend.
  - `npx.cmd prisma validate` y `npx.cmd prisma migrate status`: esquema valido y base al dia.
  - Backend QA levantado en `http://localhost:3001` con Auth activa.
  - Frontend QA levantado en `http://127.0.0.1:5174/` apuntando a `http://localhost:3001`.
  - definiciones temporales de los cinco tipos creadas para `TUTOR` y `APPOINTMENT`.
  - valores guardados, editados, limpiados y confirmados tras recarga.
  - definicion inactiva confirmada fuera del resumen y editor.
  - campo requerido confirmado con mensaje `Campo obligatorio.`.
  - cita temporal abierta desde FullCalendar, editada y reabierta con persistencia confirmada.
  - auditoria y logs sin los valores completos usados en QA.
  - definiciones, valores, cita, usuario, actividad y eventos temporales eliminados al cierre.
  - backend QA en `3001` y frontend QA en `5174` apagados al final; ambos puertos quedaron libres.
  - `git diff --check`.

## 2026-06-13

### VetLite Hito 22.1 - modelo reusable de consultas

- Decisiones previas a migracion documentadas en
  `docs/WORK_SESSION_MODEL.md`.
- Modelo Prisma `WorkSession` agregado para representar la atencion real,
  separado de `Appointment` y `ClinicalRecord`.
- `WorkSessionStatus` agregado con `IN_PROGRESS`, `COMPLETED` y `CANCELLED`.
- Cita opcional y relaciones obligatorias con mascota, tutor responsable y
  profesional.
- Snapshots explicitos agregados para conservar nombre/contacto historico de
  mascota, tutor y profesional sin guardar contenido clinico.
- `WorkSessionService` agregado como puente extensible hacia servicios.
- `ClinicalRecord.workSessionId` y `Reminder.workSessionId` agregados como
  relaciones opcionales.
- `WORK_SESSION` agregado a tipos de documentos, adjuntos y actividad.
- Indices agregados para cola por estado/fecha e historial por mascota, tutor,
  profesional, ficha, recordatorio y servicio.
- Migracion `20260613013447_add_work_sessions` creada y aplicada.
- Checks PostgreSQL agregados para consistencia de `startedAt`, `closedAt` y
  estado.
- Trigger PostgreSQL agregado para impedir borrar fisicamente una sesion
  `COMPLETED` o cambiarla a otro estado.
- Seed sin cambios: no se necesita una consulta demo para esta fundacion.
- Sin API de WorkSession, cotizaciones, inventario, pagos ni frontend.
- `prisma generate` fallo inicialmente con `EPERM` porque una API local tenia
  cargado el motor Prisma; se detuvo solo ese proceso del workspace y la
  generacion termino correctamente.
- Verificacion directa de base de datos:
  - creacion y borrado de WorkSession `IN_PROGRESS` sin cita: correcto.
  - estado `IN_PROGRESS` con `closedAt`: rechazado por check.
  - borrado de WorkSession `COMPLETED`: rechazado por trigger.
  - datos temporales eliminados mediante rollback/limpieza.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`.
  - `npx.cmd prisma validate`.
  - `npx.cmd prisma migrate dev --create-only --name add_work_sessions`.
  - `npx.cmd prisma migrate dev --skip-generate`.
  - `npm.cmd run prisma:generate`.
  - `npx.cmd prisma migrate status`: base al dia con 11 migraciones.
  - `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd run db:check` en backend.
  - `npm.cmd run test:qa`: `46/46` pruebas funcionales y `5/5` reglas de
    configuracion segura.
  - lint/build frontend incluidos en `test:qa`.
  - `git diff --check`.
- No se hizo commit.

### VetLite Hito 22.1.1 - snapshot de servicios realizados

- `WorkSessionService` ampliado sin cambiar sus relaciones existentes:
  - `serviceNameSnapshot` obligatorio.
  - `serviceDescriptionSnapshot` opcional.
  - `unitPriceCentsSnapshot` opcional.
  - `quantity` decimal positivo con valor inicial `1`.
  - `createdAt` conservado.
- Un mismo servicio sigue limitado a una fila por `WorkSession`; `quantity`
  representa repeticiones o unidades decimales.
- No se agregaron subtotales ni totales y no se implementaron ventas, pagos,
  inventario, movimientos de stock, API ni frontend.
- Migracion incremental
  `20260613024621_add_work_session_service_snapshots` creada y aplicada sin
  modificar la migracion anterior:
  - rellena filas puente preexistentes desde el estado visible del catalogo.
  - vuelve obligatorio el nombre historico despues del backfill.
  - agrega checks PostgreSQL para cantidad positiva y precio historico no
    negativo.
- Verificacion directa de base de datos:
  - cantidad decimal `1.5` aceptada.
  - snapshot de nombre, descripcion y precio permanecio igual despues de
    modificar temporalmente el servicio original.
  - servicio duplicado dentro de la misma `WorkSession` rechazado.
  - cantidad cero y cantidad negativa rechazadas.
  - precio historico negativo rechazado.
  - datos temporales QA eliminados al cierre.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`.
  - `npx.cmd prisma validate`.
  - `npx.cmd prisma migrate dev --create-only --name add_work_session_service_snapshots`.
  - `npx.cmd prisma migrate dev --skip-generate`.
  - `npm.cmd run prisma:generate`.
  - `npx.cmd prisma migrate status`: base al dia con 12 migraciones.
  - `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd run db:check` en backend.
  - `npm.cmd run test:qa`: `46/46` pruebas funcionales y `5/5` reglas de
    configuracion segura.
  - lint/build frontend incluidos en `test:qa`.
- Advertencias conocidas sin bloqueo:
  - Prisma avisa que la configuracion `package.json#prisma` sera deprecada en
    Prisma 7.
  - Vite mantiene la advertencia conocida por bundle mayor a 500 kB.
- No se instalaron dependencias.
- No se hizo commit.

### VetLite Hito 22.2A - inicio y consulta backend de atenciones

- Modulo `backend/src/work-sessions/` agregado sin modificar Prisma ni crear
  migraciones nuevas.
- Endpoints protegidos y documentados en Swagger:
  - `POST /work-sessions/direct`.
  - `POST /work-sessions/from-appointment/:appointmentId`.
  - `GET /work-sessions`.
  - `GET /work-sessions/:id`.
- Inicio directo:
  - recibe solo mascota y profesional opcional.
  - deriva tutor y snapshots desde Pet, Tutor y User en backend.
  - usa al usuario autenticado como profesional por defecto.
  - permite a `ADMIN` asignar otro usuario activo.
  - impide a `STAFF` asignar otro profesional.
- Inicio desde cita:
  - acepta solamente citas `SCHEDULED` o `CONFIRMED`.
  - deriva mascota/tutor desde la cita y mascota.
  - rechaza una segunda WorkSession para la misma cita.
  - conserva sin cambios el estado de la cita.
- Listado agregado con filtros por estado, mascota, tutor, profesional, `from`
  y `to`, y orden de atenciones `IN_PROGRESS` primero.
- Detalle agregado con relaciones publicas seleccionadas, snapshots, conteos y
  servicios seguros; no devuelve notas, diagnostico ni tratamiento.
- Cantidades Decimal de servicios serializadas explicitamente como string con
  tres decimales.
- Eventos `work_session.started_direct` y
  `work_session.started_from_appointment` registrados en `SystemEvent` y
  `ActivityLog` con metadata limitada a IDs, estado, timestamp, flags y
  conteos.
- Regresion ampliada con `WS-001` a `WS-009` para cubrir JWT, inicio directo,
  snapshots derivados, profesional por defecto/asignado/inactivo, permisos
  STAFF, citas validas/invalidas/duplicadas, filtros, detalle, Decimal y
  auditoria segura.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`: correcto.
  - `npm.cmd run test:regression`: `55/55` casos funcionales.
  - `npm.cmd run test:qa`: `55/55` casos funcionales y `5/5` reglas de
    configuracion segura.
  - Prisma valido, 12 migraciones al dia, frontend lint/build correcto.
  - consulta posterior de limpieza: usuarios, tutores, mascotas, citas,
    servicios, fichas, recordatorios, WorkSessions, eventos y adjuntos QA = 0.
  - puerto temporal `3101` libre al cierre.
  - `git diff --check`: sin errores; solo advertencias conocidas de line endings.
- Advertencias conocidas sin bloqueo:
  - Prisma mantiene aviso de deprecacion de `package.json#prisma`.
  - Vite mantiene aviso conocido por bundle mayor a 500 kB.
- Fuera de alcance respetado: actualizar, agregar/quitar servicios, cancelar,
  completar, historial medico, frontend, cotizaciones, inventario y pagos.
- No se instalaron dependencias.
- No se hizo commit.

### VetLite Hito 22.2B - servicios realizados durante la atencion

- Administracion backend de `WorkSessionService` agregada sin modificar Prisma
  ni crear migraciones:
  - `POST /work-sessions/:id/services`.
  - `PATCH /work-sessions/:id/services/:serviceId`.
  - `DELETE /work-sessions/:id/services/:serviceId`.
- Mutaciones permitidas solamente mientras la `WorkSession` esta
  `IN_PROGRESS`.
- `ADMIN` puede administrar cualquier atencion en curso; `STAFF` solamente una
  atencion donde es el profesional asignado.
- Al agregar:
  - se acepta solo `serviceId` activo y cantidad decimal positiva de hasta tres
    decimales.
  - nombre, descripcion y precio unitario se copian exclusivamente desde
    `Service`.
  - DTOs cerrados rechazan snapshots o precios enviados por cliente.
  - el indice unico existente rechaza un servicio duplicado por atencion.
- Al actualizar cantidad se conservan todos los snapshots historicos.
- Al eliminar se borra solo `WorkSessionService`; el catalogo `Service`
  permanece intacto.
- No se guardan subtotales ni totales y no se realizan movimientos de
  inventario.
- Eventos `work_session.service_added`,
  `work_session.service_quantity_updated` y `work_session.service_removed`
  registrados en `SystemEvent` y `ActivityLog` con metadata limitada a IDs,
  cantidad, estado y flags seguros.
- Regresion ampliada con `WS-010` a `WS-018` para cubrir:
  - ciclo completo ADMIN y STAFF asignado.
  - rechazo de STAFF no asignado, servicio inexistente/inactivo, atencion
    inexistente, estados `COMPLETED`/`CANCELLED` y duplicados.
  - cantidades invalidas, snapshots inmutables, catalogo intacto y auditoria
    segura.
- La limpieza QA elimina tambien las WorkSessions `COMPLETED` creadas para
  probar inmutabilidad mediante una transaccion aislada que rehabilita el
  trigger antes de confirmar.
- Verificaciones ejecutadas:
  - `npm.cmd run lint`: correcto.
  - `npm.cmd run test:regression`: `64/64` casos funcionales.
  - `npm.cmd run test:qa`: `64/64` casos funcionales y `5/5` reglas de
    configuracion segura.
  - Prisma valido, 12 migraciones al dia, frontend lint/build correcto.
  - consulta posterior de limpieza: usuarios, tutores, mascotas, citas,
    servicios, fichas, recordatorios, WorkSessions, WorkSessionServices,
    eventos y actividad QA = 0.
  - trigger `WorkSession_protect_completed` habilitado y puerto temporal
    `3101` libre al cierre.
  - `git diff --check`: sin errores; solo advertencias conocidas de line
    endings.
- Advertencias conocidas sin bloqueo:
  - Prisma mantiene aviso de deprecacion de `package.json#prisma`.
  - Vite mantiene aviso conocido por bundle mayor a 500 kB.
- Fuera de alcance respetado: frontend, cancelacion/cierre por API,
  cotizaciones, pagos, stock, inventario y totales persistidos.
- No se instalaron dependencias.
- No se hizo commit.

### VetLite Hito 22.2C - cancelacion controlada de atenciones

- Modelo `WorkSession` ampliado con:
  - `cancellationReason` opcional fuera de `CANCELLED` y obligatorio en ese
    estado.
  - `cancelledById` relacionado opcionalmente con `User`.
  - `cancelledByNameSnapshot` para conservar el nombre historico del actor.
- Migraciones incrementales creadas y aplicadas sin modificar migraciones
  anteriores:
  - `20260613190000_add_work_session_cancellation` agrega campos, relacion,
    indice, check y proteccion terminal de WorkSession.
  - `20260613193000_protect_terminal_work_session_services` bloquea en
    PostgreSQL mutaciones de servicios que compitan con cancelacion o cierre.
  Detalle de la primera:
  - agrega campos, relacion e indice de cancelacion.
  - agrega check PostgreSQL para exigir datos completos, motivo recortado y
    maximo 500 caracteres solamente en `CANCELLED`.
  - amplia la proteccion terminal para impedir borrado fisico o cambio de estado
    tanto en `COMPLETED` como en `CANCELLED`.
- Endpoint protegido `POST /work-sessions/:id/cancel` agregado:
  - solamente cancela una atencion `IN_PROGRESS`.
  - `ADMIN` puede cancelar cualquiera; `STAFF` solo la atencion donde es
    profesional asignado.
  - acepta solo `cancellationReason`; actor, snapshot y `closedAt` se derivan en
    backend.
  - no cambia la cita relacionada ni elimina servicios, fichas, recordatorios,
    adjuntos o documentos.
- Respuestas:
  - listado expone `hasCancellationReason` sin motivo ni actor.
  - detalle autenticado puede mostrar motivo, `cancelledById` y snapshot.
- Auditoria `work_session.cancelled` agregada en `SystemEvent` y `ActivityLog`
  con IDs, estado anterior/nuevo, `closedAt`, presencia de motivo y actor, sin
  copiar el texto completo del motivo.
- Regresion ampliada con `WS-019` a `WS-028` para cubrir permisos ADMIN/STAFF,
  validacion cerrada, inexistentes/terminales, campos derivados, preservacion de
  relaciones, cita intacta, respuesta segura, checks PostgreSQL, proteccion
  terminal y auditoria.
- Limpieza QA ampliada para eliminar de forma aislada solo las WorkSessions
  terminales del run y rehabilitar el trigger antes de confirmar.
- Verificaciones ejecutadas:
  - `npx.cmd prisma format`, `npx.cmd prisma validate`,
    `npx.cmd prisma migrate dev --skip-generate`, `npm.cmd run prisma:generate`
    y `npx.cmd prisma migrate status`.
  - `npm.cmd run lint`, `npm.cmd run build` y `npm.cmd run db:check` en backend.
  - `npm.cmd run test:regression`: `74/74` casos funcionales.
  - `npm.cmd run test:qa`: `74/74` casos funcionales y `5/5` reglas de
    configuracion segura.
  - lint/build frontend incluidos en `test:qa`.
  - datos QA eliminados, ambos triggers habilitados y puerto temporal `3101`
    libre al cierre.
  - `git diff --check`: sin errores; solo advertencias conocidas de line
    endings.
- Advertencias conocidas sin bloqueo:
  - Prisma mantiene aviso de deprecacion de `package.json#prisma`.
  - Vite mantiene aviso conocido por bundle mayor a 500 kB.
- Fuera de alcance respetado: completar consulta, historial medico y frontend.
- No se instalaron dependencias.
- No se hizo commit.

### VetLite Hito 22.4 QA - validacion pantalla operativa de atenciones

- Revision QA corta end-to-end ejecutada sobre la pantalla `/work-sessions` y
  el flujo relacionado desde `/appointments`.
- Servidores temporales usados:
  - backend NestJS en `127.0.0.1:3100` con `AUTH_ENABLED=1`.
  - frontend Vite en `127.0.0.1:5174` con `VITE_API_BASE_URL` apuntando al
    backend temporal.
- Datos demo preparados con `npm.cmd run db:seed` usando
  `DEMO_ADMIN_PASSWORD=local-demo-password` para validar login admin real.
- Flujos navegador validados:
  - login admin y recuperacion desde sesion expirada.
  - abrir Atenciones.
  - crear atencion directa.
  - ver detalle.
  - agregar servicio realizado.
  - editar cantidad de servicio.
  - eliminar servicio.
  - completar atencion con ficha clinica.
  - confirmar estado `COMPLETED` y ficha clinica asociada.
  - confirmar que despues de `COMPLETED` no aparecen acciones de servicios ni
    cancelar/completar, y que API responde `409 WORK_SESSION_NOT_IN_PROGRESS`.
  - crear otra atencion directa.
  - validar motivo obligatorio de cancelacion.
  - cancelar y confirmar estado `CANCELLED`.
  - confirmar que despues de `CANCELLED` no aparecen acciones de servicios ni
    completar/cancelar, y que API responde `409 WORK_SESSION_NOT_IN_PROGRESS`.
  - crear cita QA y usar `Iniciar atencion` desde la lista de Citas.
  - confirmar WorkSession vinculada a la cita.
  - completar atencion desde cita y confirmar que la cita queda `COMPLETED`.
- Privacidad revisada:
  - detalle de WorkSession no mostro notas, diagnostico ni tratamiento
    ingresados al completar.
  - consulta de respuesta API, `SystemEvent` y `ActivityLog` no encontro texto
    clinico de QA ni `passwordHash`, `storageKey`, JWT plano o secretos.
- Responsive aproximado `390x760` revisado sin overflow horizontal y con
  acciones principales visibles.
- Consola del navegador revisada sin `warn` ni `error`.
- Errores revisados:
  - `401`: sesion previa invalida redirigio a login con mensaje entendible.
  - `400`: validacion visible de motivo obligatorio antes de cancelar.
  - `409`: estados terminales bloquearon mutaciones por API.
  - `403`: cubierto por regresion/RBAC automatizada; no se forzo visualmente en
    este QA al no existir gestion frontend de usuarios/profesionales.
- Verificaciones ejecutadas:
  - backend: `npm.cmd run lint`, `npm.cmd run build`,
    `npm.cmd run db:check`, `npm.cmd run test:regression`,
    `npm.cmd run test:qa`.
  - frontend: `npm.cmd run lint`, `npm.cmd run build`.
  - `test:regression`: `83/83` casos funcionales.
  - `test:qa`: `83/83` casos funcionales y `5/5` reglas de configuracion
    segura.
- Advertencias conocidas sin bloqueo:
  - Prisma mantiene aviso de deprecacion de `package.json#prisma`.
  - Vite mantiene aviso conocido por bundle mayor a 500 kB.
- No se modifico codigo funcional, no se modifico Prisma, no se crearon
  migraciones, no se instalaron dependencias y no se hizo commit.

### VetLite Hito 22.5 - usuarios y profesionales

- Backend:
  - modulo `backend/src/users` agregado con endpoints `GET /users`,
    `GET /users/professionals`, `GET /users/:id`, `POST /users` y
    `PATCH /users/:id`.
  - administracion protegida con rol `ADMIN`; selector de profesionales
    disponible para `ADMIN` y `STAFF`.
  - respuestas con select publico sin `passwordHash`.
  - creacion de usuario con `temporaryPassword` obligatoria, hasheada con
    Argon2id y excluida de respuestas/auditoria.
  - auditoria segura para `user.created`, `user.updated`,
    `user.deactivated` y `user.activated`.
- Frontend:
  - cliente API de usuarios agregado.
  - ruta `/users` y navegacion Equipo agregadas para `ADMIN`.
  - pantalla permite listar, filtrar, crear y editar nombre, rol y estado.
  - Atenciones directas y desde cita cargan profesionales activos y permiten
    seleccionar profesional; si queda vacio, se conserva fallback al usuario
    autenticado.
- Decision documentada:
  - Citas no recibe selector de profesional en este hito porque
    `Appointment` solo tiene `createdById`; asignacion de profesional de agenda
    queda pendiente de diseno.
- QA automatizada:
  - regresion ampliada con `USR-001` a `USR-006` para listar usuarios, bloquear
    STAFF, crear con clave temporal hasheada, editar/desactivar/reactivar,
    listar solo profesionales activos y validar email unico/roles.
- Sin migraciones, sin roles nuevos, sin invitaciones por email y sin commit.

### VetLite Hito 23.2 - PDF no tributario para cotizaciones

- Backend:
  - `DocumentEntityType.QUOTE` agregado para asociar documentos generados a
    cotizaciones.
  - `GeneratedDocument.templateId` ahora es opcional para permitir documentos
    renderizados por flujo especifico sin crear plantillas falsas.
  - `POST /quotes/:id/documents` agregado para generar PDF no tributario desde
    snapshots guardados de `Quote` y `QuoteItem`.
  - `GET /quotes/:id/documents` agregado para listar PDFs generados de una
    cotizacion.
  - La descarga reutiliza `GET /documents/:id/file`, manteniendo respuesta
    publica sin `storageKey`.
  - Renderer PDFKit agregado para cotizaciones con datos de negocio, numero,
    fecha, estado, cliente, mascota/sujeto, profesional, items, subtotal,
    descuento MVP, total, notas, terminos y leyenda no tributaria.
  - Auditoria `quote.document_generated` y actividad visible agregadas con
    metadata segura, sin items completos, notas, terminos, snapshot PDF,
    `storageKey`, pagos ni contenido clinico.
- Frontend:
  - `/quotes` muestra seccion `Documentos` en el detalle de cotizacion.
  - Boton `Generar PDF`, lista de PDFs generados y descarga autenticada
    agregados.
  - La UI muestra el texto claro: `Cotizacion no tributaria. No valida como
    boleta, factura ni comprobante de pago.`
- Limites respetados:
  - No se implemento venta, pago, caja, inventario, email/WhatsApp, SII, firma
    digital ni documentos tributarios.
  - No se instalaron dependencias nuevas.
  - No se hizo commit.
- Verificaciones ejecutadas:
  - Prisma: `npx.cmd prisma format`, `npx.cmd prisma validate`,
    `npx.cmd prisma migrate dev`, `npx.cmd prisma generate`,
    `npx.cmd prisma migrate status`.
  - Backend: `npm.cmd run lint`, `npm.cmd run build`,
    `npm.cmd run db:check`, `npm.cmd run test:regression`,
    `npm.cmd run test:qa`.
  - Frontend: `npm.cmd run lint`, `npm.cmd run build`.
  - QA HTTP especifico: login admin temporal, crear cotizacion, generar PDF,
    listar documentos, descargar PDF, confirmar firma `%PDF-`, confirmar
    ausencia de `storageKey`, confirmar `quote.document_generated`, validar
    STAFF asignado y STAFF no asignado con `403`.
  - QA navegador: `/quotes` desktop y mobile basico, generacion desde UI, lista
    de documentos visible, consola sin errores.
- Resultados:
  - Regresion automatizada: `92/92` casos funcionales.
  - Config safety: `5/5`.
  - `test:qa` completo en verde.
  - Vite mantiene advertencia conocida por bundle mayor a 500 kB.
  - Poppler no estuvo disponible en el bundle local; se valido el PDF con firma
    `%PDF-` y extraccion de texto mediante Python/pypdf.

### VetLite Hito 24.1 - modelo y backend base de productos e inventario

- Prisma:
  - Modelos `Product`, `ProductCategory`, `Supplier` e `InventoryMovement`
    agregados.
  - Enums `ProductUnitOfMeasure`, `InventoryMovementType`,
    `InventoryMovementReason` e `InventoryMovementSourceType` agregados.
  - `ActivityLogEntityType.PRODUCT` agregado para historial visible de producto.
  - Migracion `20260620170000_add_products_inventory` aplicada.
  - `barcode` e `internalCode` usan indices unicos parciales SQL solo para
    productos activos.
- Backend:
  - Modulo `products` agregado con CRUD de productos, categorias y proveedores.
  - Modulo `inventory` agregado con entrada de stock, ajuste por stock fisico
    final e historial por producto.
  - `PATCH /products/:id` no acepta `currentStock`; todo cambio pasa por
    movimiento de inventario.
  - Movimientos ejecutan transaccion serializable, bloquean la fila del producto
    con `FOR UPDATE`, actualizan `currentStock` y crean `InventoryMovement`.
  - `STAFF` puede listar/buscar productos y ver historial; `ADMIN` administra
    catalogo y movimientos.
  - Costos quedan ocultos para `STAFF`.
  - Auditoria `SystemEvent` y `ActivityLog` registran IDs, tipo, motivo, delta,
    stock anterior/nuevo y flags seguros, sin notas completas ni costos.
- Limites respetados:
  - Sin frontend.
  - Sin ventas, pagos, caja, productos en cotizaciones, consumo desde
    WorkSessions, integracion externa de barcode, lotes, vencimientos,
    multi-bodega ni costeo avanzado.
- QA automatizada:
  - Regresion ampliada con casos `INV-001` a `INV-009`: categoria, proveedor,
    producto sin stock directo, busqueda por nombre/codigo/barcode, stock-in,
    ajuste, historial, rechazo de `currentStock`, duplicados activos y bloqueo
    de STAFF para movimientos.
- No se hizo commit.

### VetLite Hito 24.2 - frontend operativo de productos e inventario

- Frontend:
  - Ruta `/products` agregada bajo el modulo de negocio `inventory`.
  - Navegacion agrega Inventario dentro de Gestion.
  - Pantalla maestro-detalle de productos con busqueda por nombre, marca,
    codigo interno o barcode, filtros por estado/categoria/proveedor y detalle
    operativo.
  - Formulario de producto permite editar catalogo, categoria, proveedor,
    precio, unidad, stock minimo y estado, pero muestra `currentStock` como
    solo lectura y no lo envia al backend.
  - Administracion basica de categorias y proveedores integrada con crear,
    editar y desactivar para `ADMIN`.
  - Flujo de ingreso de stock conectado a `POST /inventory/stock-in`.
  - Flujo de ajuste conectado a `POST /inventory/adjustments`, usando stock
    fisico final.
  - Historial conectado a `GET /inventory/products/:productId/movements`.
  - Soporte MVP de barcode mediante input `Escanea o escribe el codigo`, sin
    API externa.
  - Mensajes visibles agregados para duplicados, producto inactivo, producto
    sin control de stock, permisos y validaciones de cantidad/precio.
- Seguridad/UI:
  - `STAFF` puede listar/buscar/ver productos e historial.
  - Acciones administrativas quedan deshabilitadas para `STAFF`; el backend
    conserva la proteccion con `403`.
  - Costos quedan como `null` para `STAFF` si el backend los oculta.
- Backend:
  - No se modificaron endpoints ni reglas de negocio.
  - Seed demo ahora deja `inventoryModuleEnabled=true` porque el frontend de
    inventario ya existe y debe aparecer en instalaciones frescas.
- Verificaciones ejecutadas:
  - Backend: `npm.cmd run lint`, `npm.cmd run build`,
    `npm.cmd run db:check`, `npm.cmd run test:regression`,
    `npm.cmd run test:qa`.
  - Frontend: `npm.cmd run lint`, `npm.cmd run build`.
  - QA navegador con Auth activo: login ADMIN, abrir `/products`, crear
    categoria/proveedor/producto, buscar por barcode existente e inexistente,
    editar producto sin tocar stock, ingreso de stock, ajuste por stock fisico
    final, historial, responsive 390x760 sin overflow horizontal y consola sin
    errores/warnings.
  - QA permisos: login STAFF, lectura/listado/busqueda visible, acciones admin
    deshabilitadas, costos ocultos y `POST /inventory/stock-in` forzado por API
    responde `403 AUTH_ROLE_DENIED`.
- Resultados:
  - Regresion automatizada: `101/101`.
  - Config safety: `5/5`.
  - `test:qa` completo en verde.
  - Vite mantiene advertencia conocida por bundle mayor a 500 kB.
  - Prisma mantiene advertencias conocidas de config en `package.json` y update
    mayor disponible.
- No se hizo commit.

### VetLite Hito 24.3 - alertas de inventario y QA de cierre

- Backend:
  - `GET /inventory/summary` agregado como endpoint de solo lectura.
  - Disponible para `ADMIN` y `STAFF`.
  - Considera solo productos activos con `controlsStock=true`.
  - Incluye productos bajo stock, productos sin stock, stock negativo, ultimos
    movimientos y productos con mas ajustes recientes.
  - Bajo stock usa `currentStock <= minimumStock`; sin stock usa
    `currentStock = 0`; stock negativo usa `currentStock < 0`.
  - Costos de movimientos recientes quedan ocultos para `STAFF`, igual que en
    el historial por producto.
- Frontend:
  - `/products` muestra bloque de alertas/resumen de inventario.
  - Las alertas permiten revisar producto o abrir historial, sin ejecutar
    movimientos ni modificar stock.
  - Dashboard muestra card simple de inventario con bajo stock, sin stock y
    stock negativo.
  - Ingresos y ajustes invalidan el resumen para actualizar alertas.
- QA automatizada:
  - Regresion ampliada con `INV-010` a `INV-012`.
  - Casos cubiertos: STAFF ve resumen, producto bajo stock/sin stock aparece,
    producto `controlsStock=false` no aparece, ingreso de stock limpia alertas,
    ajuste vuelve a activar/limpiar bajo stock y ultimos movimientos se
    actualizan.
- Limites respetados:
  - Sin ventas, pagos, caja, compras completas ni API externa de barcode.
  - Las alertas son informativas y no modifican existencias.
- No se instalaron dependencias.
- No se hizo commit.

### VetLite Hito 25.3 - QA de conexion operacional Consultas, Cotizaciones e Inventario

- Objetivo:
  - Validar integralmente la conexion entre cotizaciones, PDFs, productos usados
    en atenciones e inventario despues de Hitos 25.1 y 25.2.
- Backend/API:
  - Se confirmo que cotizaciones con productos no modifican
    `Product.currentStock` ni crean `InventoryMovement`.
  - Se confirmo que generar PDF de cotizacion no mueve stock.
  - Se confirmo que enviar, aceptar, rechazar y cancelar cotizaciones no mueve
    stock.
  - Se confirmo que productos usados en atenciones con `controlsStock=true`
    crean `WORK_SESSION_USE`, descuentan stock y guardan
    `sourceType=WORK_SESSION` con `sourceId=WorkSessionProduct.id`.
  - Se confirmo que editar cantidad crea movimientos por diferencia y que
    anular crea reversa `WORK_SESSION_USE_VOID` sin borrar historia.
  - Se confirmo que productos con `controlsStock=false` se registran en
    atencion sin movimiento de inventario.
  - Se confirmo que servicios realizados y productos usados viven separados en
    `WorkSessionService` y `WorkSessionProduct`.
  - Se confirmo que atenciones `COMPLETED` y `CANCELLED` bloquean mutaciones de
    productos usados por API y trigger PostgreSQL.
  - Se confirmaron permisos: `ADMIN` gestiona, `STAFF` asignado gestiona su
    atencion y `STAFF` no asignado recibe `403 WORK_SESSION_MANAGEMENT_DENIED`.
  - Se confirmo que historial y resumen de inventario reflejan uso/reversa de
    atenciones.
  - Se confirmo que no existen ventas, pagos ni caja involucrados en el flujo.
- Auditoria y privacidad:
  - `SystemEvent` y `ActivityLog` existen para los flujos revisados.
  - Metadata verificada sin notas clinicas, diagnostico, tratamiento, snapshots
    completos, JWT, `passwordHash`, `storageKey` ni contenido PDF.
- Frontend/navegador:
  - Login admin demo validado contra API QA.
  - Rutas `/quotes`, `/products` y `/work-sessions` cargan sin errores de
    consola.
  - Responsive basico 390x760 en `/work-sessions` sin overflow horizontal.
  - La UI actual todavia no expone controles para productos usados en
    atenciones; ese flujo queda validado por API para este hito.
- Verificaciones ejecutadas:
  - Backend: `npx.cmd prisma validate`, `npx.cmd prisma migrate status`,
    `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd run db:check`,
    `npm.cmd run test:regression`, `npm.cmd run test:qa`.
  - Frontend: `npm.cmd run lint`, `npm.cmd run build`.
  - QA navegador local con backend `3102` y frontend `5175`.
  - Cierre: servidores QA apagados, puertos revisados, `git diff --check` y
    `git status --short`.
- Resultados:
  - Regresion automatizada: `120/120`.
  - Config safety: `5/5`.
  - `test:qa` completo en verde.
  - Advertencias conocidas: Prisma recomienda migrar configuracion fuera de
    `package.json`; Vite advierte bundle mayor a 500 kB.
- No se detectaron bugs funcionales directos del hito.
- No se hicieron cambios funcionales ni migraciones.
- No se hizo commit.

## Hito 26.4A - Preset VET y registry de labels/navegacion

- Fecha: 2026-06-29.
- Objetivo: implementar el primer bloque tecnico seguro del giro LiteCore sin
  tocar Prisma, migraciones, tablas, rutas API existentes ni nombres de
  modulos backend principales.
- Backend:
  - Se agrego preset versionado `VET` en `backend/src/presets/`.
  - `BusinessSettings` conserva `labels` historicos y agrega `presetId` y
    `resolvedLabels` derivados para `customer`, `subject`, `booking`,
    `subjectRecord`, `workSession`, `service`, `product`, `quote`, `sale`,
    `reminder`, `team` y `settings`.
  - `presetId` queda derivado en respuesta, no persistido en DB, para evitar
    migracion.
- Frontend:
  - Se agrego `frontend/src/config/presets.ts`.
  - `useBusinessLabels` mantiene compatibilidad con labels antiguos y expone
    labels LiteCore completos.
  - `navigation-registry.ts` usa ids internos futuros `customers`, `subjects`,
    `bookings` y `subject-records`, manteniendo rutas actuales.
  - La UI visible conserva labels VetLite.
- Fuera de alcance respetado:
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin renombre de tablas, rutas API, DTOs o paginas principales.
  - Sin commit.

## Hito 26.4C - API alias Subject para Mascotas

- Fecha: 2026-06-29.
- Objetivo: agregar `/subjects` como alias LiteCore de `/pets` sin tocar
  Prisma, migraciones, frontend ni persistencia fisica.
- Backend:
  - Se agrego `backend/src/subjects/` con `SubjectsModule`,
    `SubjectsController` y DTOs alias.
  - `SubjectsModule` importa `PetsModule` y reutiliza `PetsService`; no duplica
    reglas de negocio de mascotas.
  - `PetsModule` exporta `PetsService` para permitir el alias.
  - `AppModule` registra `SubjectsModule`.
  - Endpoints disponibles: `GET /subjects`, `GET /subjects/:id`,
    `POST /subjects`, `PATCH /subjects/:id` y `DELETE /subjects/:id`.
  - `POST /subjects` y `PATCH /subjects/:id` aceptan `customerId` como alias
    temporal de `tutorId`; si `customerId` y `tutorId` vienen juntos y son
    distintos, se responde `400 VALIDATION_ERROR`.
  - Las respuestas y la persistencia siguen usando `Pet` y `tutorId` durante
    esta fase.
- Regresion:
  - Swagger esperado incluye `/subjects`.
  - Se agrego caso `CRUD-004B` para crear subject con `customerId`, buscarlo por
    `/subjects`, leerlo por `/pets`, editar con `customerId`, editar con
    `tutorId`, rechazar aliases en conflicto y borrar por `/subjects`.
- Documentacion:
  - README, roadmap, estrategia LiteCore, plan de migracion, modelo de dominio,
    handoff global y este log dejan documentado el alias.
- Fuera de alcance respetado:
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin rutas frontend nuevas.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.4D - API alias Booking para Citas

- Fecha: 2026-06-30.
- Objetivo: agregar `/bookings` como alias LiteCore de `/appointments` sin
  tocar Prisma, migraciones, frontend ni persistencia fisica.
- Backend:
  - Se agrego `backend/src/bookings/` con `BookingsModule`,
    `BookingsController` y DTOs alias.
  - `BookingsModule` importa `AppointmentsModule` y reutiliza
    `AppointmentsService`; no duplica reglas de negocio de agenda.
  - `AppointmentsModule` exporta `AppointmentsService` para permitir el alias.
  - `AppModule` registra `BookingsModule`.
  - Endpoints disponibles: `GET /bookings`, `GET /bookings/:id`,
    `POST /bookings`, `PATCH /bookings/:id` y `DELETE /bookings/:id`.
  - `POST /bookings` y `PATCH /bookings/:id` aceptan `subjectId` como alias
    temporal de `petId`; si `subjectId` y `petId` vienen juntos y son
    distintos, se responde `400 VALIDATION_ERROR`.
  - Las respuestas, auditoria y persistencia siguen usando `Appointment` y
    `petId` durante esta fase.
- Regresion:
  - Swagger esperado incluye `/bookings`.
  - El bloqueo de modulo `agenda` cubre `/appointments` y `/bookings`.
  - Se agrego caso `CRUD-008B` para crear booking con `subjectId`, buscarlo por
    `/bookings`, leerlo por `/appointments`, editar con `subjectId`, editar con
    `petId`, rechazar aliases en conflicto y borrar por `/bookings`.
- Documentacion:
  - README, roadmap, estrategia LiteCore, plan de migracion, modelo de dominio,
    handoff global y este log dejan documentado el alias.
- Fuera de alcance respetado:
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin rutas frontend nuevas.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.4E - API alias SubjectRecord para Fichas clinicas

- Fecha: 2026-06-30.
- Objetivo: agregar `/subject-records` como alias LiteCore de
  `/clinical-records` sin tocar Prisma, migraciones, frontend ni persistencia
  fisica.
- Backend:
  - Se agrego `backend/src/subject-records/` con `SubjectRecordsModule`,
    `SubjectRecordsController` y DTOs alias.
  - `SubjectRecordsModule` importa `ClinicalRecordsModule` y reutiliza
    `ClinicalRecordsService`; no duplica reglas de negocio de fichas clinicas.
  - `ClinicalRecordsModule` exporta `ClinicalRecordsService` para permitir el
    alias.
  - `AppModule` registra `SubjectRecordsModule`.
  - Endpoints disponibles: `GET /subject-records`,
    `GET /subject-records/:id`, `POST /subject-records`,
    `PATCH /subject-records/:id` y `DELETE /subject-records/:id`.
  - `POST /subject-records` y `PATCH /subject-records/:id` aceptan
    `subjectId` como alias temporal de `petId`; si `subjectId` y `petId`
    vienen juntos y son distintos, se responde `400 VALIDATION_ERROR`.
  - Las respuestas, auditoria y persistencia siguen usando `ClinicalRecord` y
    `petId` durante esta fase.
- Regresion:
  - Swagger esperado incluye `/subject-records`.
  - Se agrego caso `CRUD-009B` para crear subject record con `subjectId`,
    listarlo por `/subject-records`, leerlo por `/clinical-records`, editar con
    `subjectId`, editar con `petId`, rechazar aliases en conflicto y borrar por
    `/subject-records`.
  - `RBAC-001` cubre tambien `DELETE /subject-records/:id` para `STAFF`.
- Documentacion:
  - README, roadmap, estrategia LiteCore, plan de migracion, modelo de dominio,
    checklist de seguridad, handoff global y este log dejan documentado el
    alias.
- Fuera de alcance respetado:
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin rutas frontend nuevas.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.5A - Frontend API LiteCore aliases

- Fecha: 2026-06-30.
- Objetivo: agregar una capa frontend de API/types LiteCore compatible sin
  renombrar pantallas, rutas visibles ni labels VetLite.
- Frontend API:
  - `frontend/src/api/vetlite-api.ts` agrega tipos alias `Customer`,
    `Subject`, `Booking` y `SubjectRecord`.
  - `CustomerInput` reutiliza el contrato de `TutorInput`.
  - `SubjectInput` permite `customerId` y mantiene compatibilidad con
    `tutorId` via `SubjectLegacyInput`.
  - `BookingInput` y `SubjectRecordInput` permiten `subjectId` y mantienen
    compatibilidad temporal con `petId`.
  - Se agregaron funciones `list/create/update/delete` para customers,
    subjects, bookings y subject records contra `/customers`, `/subjects`,
    `/bookings` y `/subject-records`.
  - Se agregaron objetos agrupados `customersApi`, `subjectsApi`,
    `bookingsApi` y `subjectRecordsApi`.
- Compatibilidad:
  - Las funciones legacy de tutores, mascotas, citas y fichas clinicas siguen
    exportadas y apuntan a `/tutors`, `/pets`, `/appointments` y
    `/clinical-records`.
  - Las paginas actuales no se modificaron, por lo que mantienen query keys,
    rutas visibles y textos VetLite.
- Documentacion actualizada:
  - `README.md`.
  - `docs/SETUP_LOG.md`.
  - `docs/ROADMAP.md`.
  - `docs/LITECORE_MIGRATION_PLAN.md`.
  - `docs/LITECORE_STRATEGY.md`.
  - `docs/CHAT_HANDOFF.md`.
- Verificaciones ejecutadas:
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con advertencia Vite conocida de chunk
    mayor a 500 kB si aparece.
  - `git diff --check`: OK.
  - `git status --short`: revisado.
- QA runtime:
  - No se levanto backend ni frontend en navegador para este hito; no era
    bloqueante porque el cambio no altera pantallas ni reglas backend.
- Fuera de alcance respetado:
  - Sin cambios backend.
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin rutas frontend nuevas.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.5B - Frontend Tutores usando customersApi

- Fecha: 2026-06-30.
- Objetivo: migrar internamente la pantalla visible de Tutores para consumir el
  alias LiteCore `/customers`, sin cambiar ruta, labels ni experiencia VetLite.
- Frontend:
  - `frontend/src/pages/TutorsPage.tsx` importa `customersApi` y tipos
    `Customer`/`CustomerInput`.
  - Listado, creacion, edicion y eliminacion usan `customersApi.list`,
    `customersApi.create`, `customersApi.update` y `customersApi.delete`.
  - Se mantuvieron query keys `['tutors']`, ruta `/tutors`, nombre del archivo,
    formularios, validaciones, custom fields e historial visible con entity
    type `TUTOR`.
- Documentacion actualizada:
  - `README.md`.
  - `docs/SETUP_LOG.md`.
  - `docs/ROADMAP.md`.
  - `docs/LITECORE_MIGRATION_PLAN.md`.
  - `docs/CHAT_HANDOFF.md`.
- Fuera de alcance respetado:
  - Sin cambios backend.
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin rutas frontend nuevas.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.5C - Frontend Mascotas usando subjectsApi

- Fecha: 2026-06-30.
- Objetivo: migrar internamente la pantalla visible de Mascotas para consumir
  el alias LiteCore `/subjects`, sin cambiar ruta, labels ni experiencia
  VetLite.
- Frontend:
  - `frontend/src/pages/PetsPage.tsx` importa `subjectsApi` y tipos
    `Subject`/`SubjectLegacyInput`.
  - Listado, creacion, edicion y eliminacion usan `subjectsApi.list`,
    `subjectsApi.create`, `subjectsApi.update` y `subjectsApi.delete`.
  - Se mantuvieron query keys `['pets']`, ruta `/pets`, nombre del archivo,
    formularios, validaciones, selector de tutores, custom fields, adjuntos e
    historial visible con entity type `PET`.
  - El formulario mantiene `tutorId` como payload compatible, aceptado por el
    alias backend `/subjects`.
- Documentacion actualizada:
  - `README.md`.
  - `docs/SETUP_LOG.md`.
  - `docs/ROADMAP.md`.
  - `docs/LITECORE_MIGRATION_PLAN.md`.
  - `docs/CHAT_HANDOFF.md`.
- Fuera de alcance respetado:
  - Sin cambios backend.
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin rutas frontend nuevas.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.5D - Frontend Citas usando bookingsApi

- Fecha: 2026-06-30.
- Objetivo: migrar internamente la pantalla visible de Citas para consumir el
  alias LiteCore `/bookings`, sin cambiar ruta, labels ni experiencia VetLite.
- Frontend:
  - `frontend/src/pages/AppointmentsPage.tsx` importa `bookingsApi` y tipos
    `Booking`/`BookingLegacyInput`/`BookingRangeInput`.
  - Listado, creacion, edicion y eliminacion usan `bookingsApi.list`,
    `bookingsApi.create`, `bookingsApi.update` y `bookingsApi.delete`.
  - Drag/drop y resize del calendario usan `bookingsApi.update`, manteniendo
    la reversion visual ante errores del backend.
  - Se mantuvieron query keys `['appointments']`, ruta `/appointments`, nombre
    del archivo, formularios, validaciones, relaciones visibles con Mascotas,
    custom fields, historial visible con entity type `APPOINTMENT` e inicio de
    atencion desde cita.
  - El formulario mantiene `petId` como payload compatible, aceptado por el
    alias backend `/bookings`.
- Documentacion actualizada:
  - `README.md`.
  - `docs/SETUP_LOG.md`.
  - `docs/ROADMAP.md`.
  - `docs/LITECORE_MIGRATION_PLAN.md`.
  - `docs/CHAT_HANDOFF.md`.
- Fuera de alcance respetado:
  - Sin cambios backend.
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin rutas frontend nuevas.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.5E - Frontend Fichas clinicas usando subjectRecordsApi

- Fecha: 2026-06-30.
- Objetivo: migrar internamente la pantalla visible de Fichas clinicas para
  consumir el alias LiteCore `/subject-records`, sin cambiar ruta, labels ni
  experiencia VetLite.
- Frontend:
  - `frontend/src/pages/ClinicalRecordsPage.tsx` importa `subjectRecordsApi` y
    tipos `SubjectRecord`/`SubjectRecordLegacyInput`.
  - Listado, creacion, edicion y eliminacion usan `subjectRecordsApi.list`,
    `subjectRecordsApi.create`, `subjectRecordsApi.update` y
    `subjectRecordsApi.delete`.
  - Se mantuvieron query keys `['clinical-records']`, ruta
    `/clinical-records`, nombre del archivo, formularios, validaciones,
    relaciones visibles con Mascotas, custom fields e historial visible con
    entity type `CLINICAL_RECORD`.
  - El formulario mantiene `petId` como payload compatible, aceptado por el
    alias backend `/subject-records`.
- Documentacion actualizada:
  - `README.md`.
  - `docs/SETUP_LOG.md`.
  - `docs/ROADMAP.md`.
  - `docs/LITECORE_MIGRATION_PLAN.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/CHAT_HANDOFF.md`.
- Fuera de alcance respetado:
  - Sin cambios backend.
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin rutas frontend nuevas.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.5G - QA runtime de aliases LiteCore con Docker/PostgreSQL

- Fecha: 2026-06-30.
- Objetivo: completar el QA runtime pendiente de Hito 26.5F para validar en
  entorno real local los aliases LiteCore con base de datos, API y navegador.
- Entorno:
  - Workspace confirmado:
    `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`.
  - Docker Desktop se inicio correctamente y `docker compose up -d` dejo
    `vetlite-postgres` healthy en `5433` y Adminer en `8080` durante la QA.
  - `npm.cmd run db:check`: OK.
  - `npx.cmd prisma migrate status`: 22 migraciones, schema al dia.
- QA automatizada:
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con warning Vite conocido por chunk
    mayor a 500 kB.
  - `npm.cmd run test:regression`: `135/135` OK.
  - `npm.cmd run test:qa`: OK, regresion `135/135` y config safety `5/5`.
- QA HTTP runtime:
  - API temporal levantada en `http://127.0.0.1:3100` con `AUTH_ENABLED=1`,
    `RATE_LIMIT_ENABLED=1` y `SWAGGER_ENABLED=1`.
  - Login ADMIN y STAFF temporal: OK.
  - `GET /customers`, `/tutors`, `/subjects`, `/pets`, `/bookings`,
    `/appointments`, `/subject-records` y `/clinical-records` con token: OK.
  - `GET /customers` sin token: `401` OK.
  - Crear customer por `/customers` y leer por `/tutors/:id`: OK.
  - Crear subject por `/subjects` con `customerId` y leer por `/pets/:id`: OK.
  - Crear booking por `/bookings` con `subjectId`, leer por
    `/appointments/:id` y validar conflicto `APPOINTMENT_TIME_CONFLICT`: OK.
  - Crear subject record por `/subject-records`, leer por
    `/clinical-records/:id` y validar error claro para `subjectId` + `petId`
    distintos: OK.
  - Borrado sensible con STAFF temporal: `403` OK.
  - Respuestas y actividad revisadas sin `passwordHash`, `storageKey`, JWT
    plano fuera del login ni contenido clinico sensible nuevo en metadata.
- QA navegador:
  - Frontend temporal levantado en `http://127.0.0.1:5173` apuntando a la API
    temporal `3100`.
  - Login ADMIN temporal: OK.
  - Tutores, Mascotas, Citas y Fichas clinicas listan y abren formulario: OK.
  - UI visible conserva labels VetLite y no muestra labels internos LiteCore.
  - Viewport `390x760`: sin overflow horizontal global en las cuatro rutas.
  - Consola del navegador: sin errores.
- Cierre:
  - Datos CRUD temporales y usuarios QA temporales eliminados.
  - API/frontend temporales apagados; puertos `3100`, `5173` y `5174` sin
    listeners.
  - `docker compose down` ejecutado sin `-v`; puertos `5433` y `8080` sin
    listeners.
- Fuera de alcance respetado:
  - Sin cambios de codigo funcional.
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.6A - Diagnostico de enums transversales LiteCore

- Fecha: 2026-06-30.
- Objetivo: mapear dependencias actuales de nombres VetLite en enums
  transversales antes de proponer aliases o migraciones LiteCore.
- Documento central creado:
  - `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`.
- Hallazgos:
  - Enums Prisma afectados: `CustomFieldEntityType`,
    `AttachmentEntityType`, `ActivityLogEntityType` y `DocumentEntityType`.
  - Tablas afectadas: `CustomFieldDefinition`, `CustomFieldValue`,
    `Attachment`, `GeneratedDocument` y `ActivityLog`.
  - `SystemEvent` no usa enum Prisma para entidad, pero contiene nombres
    legacy en `entityType`, `action` y metadata historica.
  - Backend afectado: custom fields, attachments, activity logs, documents,
    CRUDs legacy, WorkSessions, quotes, sales y reminders por entity types,
    eventos y codigos de error.
  - Frontend afectado: `vetlite-api.ts`, paginas de Tutores/Mascotas/Citas/
    Fichas clinicas, `custom-fields-ui.tsx`, `DocumentsPage.tsx`,
    `QuotesPage.tsx`, `resource-utils.tsx`, `ActivityTimeline` y
    `AttachmentGallery`.
  - Seed afectado por plantilla de receta con variables `pet.*` y `tutor.*`,
    ademas de datos demo VetLite visibles.
- Decision tecnica:
  - No reemplazar valores `TUTOR`, `PET`, `APPOINTMENT` ni
    `CLINICAL_RECORD` directamente.
  - Agregar aliases `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD` en
    una migracion incremental futura.
  - Aceptar legacy+nuevo por una ventana de compatibilidad.
  - Backfill controlado con conteos antes/despues para tablas polimorficas.
  - Mantener snapshots de documentos y acciones historicas sin reescritura
    masiva.
- Verificaciones:
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con warning Vite conocido por chunk
    mayor a 500 kB.
  - `npx.cmd prisma validate`: OK.
  - `git diff --check`: OK.
- Fuera de alcance respetado:
  - Sin cambios de codigo funcional.
  - Sin cambios Prisma.
  - Sin migraciones.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.6B - Aliases de enums backend LiteCore

- Fecha: 2026-06-30.
- Objetivo: agregar aliases LiteCore a enums transversales y aceptar legacy +
  nuevos valores en backend sin backfill ni retiro de valores antiguos.
- Prisma:
  - `CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y
    `DocumentEntityType` ahora mantienen `TUTOR`, `PET`, `APPOINTMENT` y
    `CLINICAL_RECORD`, y agregan `CUSTOMER`, `SUBJECT`, `BOOKING` y
    `SUBJECT_RECORD`.
  - Migracion creada:
    `backend/prisma/migrations/20260630212318_add_litecore_enum_aliases`.
  - El SQL solo usa `ALTER TYPE ... ADD VALUE`; no hay `UPDATE`, backfill,
    drops ni recreacion de tablas.
- Backend:
  - Custom fields acepta aliases y resuelve `CUSTOMER -> Tutor`,
    `SUBJECT -> Pet`, `BOOKING -> Appointment` y
    `SUBJECT_RECORD -> ClinicalRecord`.
  - Attachments acepta aliases en endpoint generico y lectura compatible por
    pares legacy/LiteCore.
  - Activity logs consulta pares compatibles legacy/LiteCore y puede registrar
    actividad nueva con aliases.
  - Documents acepta `SUBJECT` y `SUBJECT_RECORD` para recetas/listado,
    manteniendo recetas VET con `PET` y `CLINICAL_RECORD`.
- Regresion:
  - Agregados casos para custom field definition/value con `SUBJECT`,
    attachment generico con `SUBJECT`, activity por `SUBJECT`, y generacion /
    listado de documento con `SUBJECT` + `SUBJECT_RECORD`.
- Verificaciones:
  - `npx.cmd prisma format`: OK.
  - `npx.cmd prisma validate`: OK.
  - `npm.cmd run prisma:migrate -- --name add_litecore_enum_aliases`: OK tras
    levantar `docker compose up -d`.
  - `npm.cmd run prisma:generate`: OK.
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - Backend `npm.cmd run db:check`: OK.
  - `npm.cmd run test:regression`: `138/138` OK.
  - `npm.cmd run test:qa`: OK, regression `138/138` y config safety `5/5`.
  - Frontend lint/build incluidos en `test:qa`: OK, con warning Vite conocido
    por chunk mayor a 500 kB.
- Fuera de alcance respetado:
  - Sin cambios de frontend funcional.
  - Sin cambios de labels visibles VetLite.
  - Sin renombres fisicos de tablas.
  - Sin backfill ni retiro de valores legacy.
  - Sin cambios `.env`.
  - Sin commit.

## Hito 26.6C - Frontend custom fields usando entity types LiteCore

- Fecha: 2026-06-30.
- Objetivo: cambiar custom fields de entidades principales para usar aliases
  LiteCore en frontend sin cambiar labels visibles, rutas visibles ni
  pantallas.
- Frontend:
  - `vetlite-api.ts` acepta aliases LiteCore en tipos transversales de
    entityType.
  - `custom-fields-ui.tsx` crea nuevas definiciones para entidades principales
    con `CUSTOMER`, `SUBJECT`, `BOOKING` y `SUBJECT_RECORD`.
  - La administracion conserva labels VetLite y permite ver/editar definiciones
    legacy durante la transicion.
  - `CustomFieldValuesEditor` lee pares compatibles y guarda por
    `definition.entityType`, evitando ocultar datos legacy existentes.
  - `TutorsPage`, `PetsPage`, `AppointmentsPage` y `ClinicalRecordsPage`
    consultan custom fields con `CUSTOMER/TUTOR`, `SUBJECT/PET`,
    `BOOKING/APPOINTMENT` y `SUBJECT_RECORD/CLINICAL_RECORD`.
  - `SERVICE` y `REMINDER` quedaron sin cambios.
- Verificaciones:
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con warning Vite conocido por chunk
    mayor a 500 kB.
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - Backend `npm.cmd run db:check`: OK.
  - Backend `npm.cmd run test:regression`: `138/138` OK.
  - Backend `npm.cmd run test:qa`: OK, regression `138/138` y config safety
    `5/5`.
- QA navegador:
  - Login ADMIN con datos demo locales.
  - Creacion de definicion desde Campos personalizados para Mascota guardo
    `entityType=SUBJECT`.
  - Valor editado desde Mascotas persistio tras recargar.
  - Prueba corta adicional en Tutores guardo definicion `CUSTOMER` y valor
    persistente.
  - Labels visibles siguieron VetLite (`Mascotas`, `Tutores`).
  - Responsive `390x760` sin overflow horizontal global y consola sin errores.
  - Datos QA temporales eliminados; servidores temporales apagados.
- Fuera de alcance respetado:
  - Sin backend, Prisma ni migraciones.
  - Sin documentos/PDF, adjuntos/galeria ni activity timeline.
  - Sin cambios de rutas visibles ni labels visibles.
  - Sin commit.

## Hito 26.6D - Frontend adjuntos y activity timeline con entity types LiteCore

- Fecha: 2026-06-30.
- Objetivo: cambiar activity timeline y galeria de adjuntos de entidades
  principales para usar aliases LiteCore sin cambiar labels VetLite, rutas
  visibles ni datos legacy.
- Frontend:
  - `ActivityTimeline` en Tutores usa `CUSTOMER`.
  - `ActivityTimeline` en Mascotas usa `SUBJECT`.
  - `ActivityTimeline` en Citas usa `BOOKING`.
  - `ActivityTimeline` en Fichas clinicas usa `SUBJECT_RECORD`.
  - `AttachmentGallery` de Mascotas usa `SUBJECT`; los adjuntos nuevos quedan
    guardados con ese `entityType`.
  - Se mantuvieron `SERVICE`, `REMINDER`, `PRODUCT`, `QUOTE` y
    `WORK_SESSION` sin cambios.
  - Se limpio un separador visual de adjuntos a ASCII seguro.
- Backend:
  - `AttachmentsService` mantiene lectura dual `PET/SUBJECT` para galeria y
    ahora tambien para `primaryPhoto` en `PetResponse`.
  - Marcar una foto principal desmarca primarias del par compatible
    legacy/LiteCore.
  - El bloqueo de borrado de mascota cuenta adjuntos `PET` y `SUBJECT`.
- Verificaciones:
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con warning Vite conocido por chunk
    mayor a 500 kB.
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - Backend `npm.cmd run db:check`: OK.
  - Backend `npm.cmd run test:regression`: `138/138` OK.
  - Backend `npm.cmd run test:qa`: OK, regression `138/138` y config safety
    `5/5`.
- QA navegador:
  - Login ADMIN con datos demo locales.
  - Tutores, Mascotas, Citas y Fichas clinicas abrieron historial visible.
  - Mascotas mostro actividad de adjunto y galeria con un adjunto temporal
    `SUBJECT` como principal.
  - `PetResponse.primaryPhoto` mostro el adjunto temporal como `SUBJECT`.
  - Citas se valido con una cita temporal del rango actual.
  - Responsive `390x760` sin overflow horizontal global en las cuatro
    pantallas.
  - Consola sin errores.
  - Datos temporales de QA eliminados y servidores temporales apagados.
- Fuera de alcance respetado:
  - Sin Prisma ni migraciones.
  - Sin documentos/PDF.
  - Sin backfill ni retiro de valores legacy.
  - Sin cambios de labels ni rutas visibles.
  - Sin commit.

## Hito 26.6E - Documentos/PDF usando entity types LiteCore

- Fecha: 2026-07-01.
- Objetivo: cambiar la generacion/listado de recetas desde frontend para usar
  `SUBJECT` y `SUBJECT_RECORD`, manteniendo compatibilidad legacy y snapshots
  historicos intactos.
- Frontend:
  - `GeneratePrescriptionInput` acepta `PET/SUBJECT` y
    `CLINICAL_RECORD/SUBJECT_RECORD`.
  - `DocumentsPage.tsx` lista recetas por `SUBJECT`.
  - La generacion de recetas nuevas envia `entityType=SUBJECT`.
  - Si hay ficha clinica seleccionada, envia
    `relatedEntityType=SUBJECT_RECORD`.
  - La invalidacion de activity usa `SUBJECT`.
- Backend:
  - Se reviso que `DocumentsService` ya mantiene lectura compatible
    `PET/SUBJECT` y `CLINICAL_RECORD/SUBJECT_RECORD`.
  - Se reviso que la actividad nueva se mapea a `SUBJECT` y
    `SUBJECT_RECORD` cuando el input es LiteCore.
  - Swagger/DTOs documentan `SUBJECT/SUBJECT_RECORD` como preferidos y legacy
    como aceptado.
- Regression:
  - `DOC-005` valida generacion `SUBJECT/SUBJECT_RECORD`, listado por
    `SUBJECT`, inclusion de documento legacy `PET`, actividad LiteCore y
    respuestas sin `snapshot`, `storageKey` ni contenido de receta.
- Fuera de alcance respetado:
  - Sin Prisma ni migraciones.
  - Sin backfill.
  - Sin reescritura de snapshots historicos.
  - Sin ventas, pagos, caja ni plantillas avanzadas.
  - Sin cambios de labels visibles VetLite.
  - Sin commit.

## Hito 26.6H - QA runtime post-backfill LiteCore

- Fecha: 2026-07-01.
- Objetivo: validar en runtime real que, despues del backfill 26.6G, los
  aliases LiteCore y las pantallas principales siguen funcionando con datos
  migrados.
- Verificaciones base:
  - `docker compose up -d`: PostgreSQL y Adminer arriba; PostgreSQL healthy.
  - Backend `npm.cmd run db:check`: OK.
  - Backend `npx.cmd prisma validate`: OK, con warning conocido de
    `package.json#prisma` deprecado.
  - Backend `npx.cmd prisma migrate status`: schema al dia, 23 migraciones.
  - Backend `npm.cmd run preflight:litecore-enum-backfill`: OK, 0 legacy en
    `CustomFieldDefinition`, `CustomFieldValue`, `Attachment`,
    `GeneratedDocument.entityType`, `GeneratedDocument.relatedEntityType` y
    `ActivityLog`; sin colisiones bloqueantes.
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - Backend `npm.cmd run test:regression`: 138/138.
  - Backend `npm.cmd run test:qa`: OK, regression 138/138 y config safety 5/5.
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con warning Vite conocido por chunk
    mayor a 500 kB.
- QA HTTP:
  - API temporal en `127.0.0.1:3100`, con `AUTH_ENABLED=1`,
    `RATE_LIMIT_ENABLED=1` y `SWAGGER_ENABLED=1`.
  - Login ADMIN demo con `admin@vetlite.local`.
  - `GET /customers`, `/tutors`, `/subjects`, `/pets`, `/bookings`,
    `/appointments`, `/subject-records`, `/clinical-records` y
    `/business-settings`: 200.
- QA navegador:
  - Frontend temporal en `127.0.0.1:5174` apuntando a API `3100`.
  - Login ADMIN correcto; Dashboard carga API, settings y sesion.
  - Tutores, Mascotas, Citas, Fichas clinicas y Configuracion cargan con
    labels VetLite.
  - Mascotas muestra datos demo; historial de Luna carga actividad migrada
    via `SUBJECT`, incluidos campos personalizados, adjuntos y documentos.
  - Edicion de Luna muestra galeria multimedia sin romper y estado vacio
    `Sin archivos adjuntos`.
  - Campos personalizados muestra la definicion migrada como `Mascota`.
  - Documentos muestra receta generada, plantilla activa y descarga disponible.
  - Responsive `390x760` sin overflow horizontal global en Dashboard,
    Tutores, Mascotas, Citas, Fichas clinicas, Configuracion y Documentos.
  - Consola del navegador sin errores.
- Fuera de alcance respetado:
  - No se ejecuto `backfill:litecore-enum -- --apply`.
  - No se modifico codigo, Prisma schema, migraciones ni `.env`.
  - No se crearon datos QA nuevos.
  - No se hizo commit.

## Hito 26.7 - Frontend MVP de Ventas

- Fecha: 2026-07-01.
- Objetivo: crear la primera pantalla operativa de ventas internas sobre el
  backend `/sales` ya existente.
- Frontend:
  - `frontend/src/api/vetlite-api.ts` agrega tipos y funciones para listar,
    obtener, crear, confirmar, cancelar, anular y convertir ventas desde
    cotizacion o atencion.
  - `frontend/src/pages/SalesPage.tsx` agrega `/sales` con resumen por estado,
    listado, filtros de estado/origen/busqueda, detalle, creacion directa con
    items `PRODUCT`/`SERVICE`/`MANUAL` y acciones por estado.
  - `frontend/src/App.tsx` registra la ruta protegida por modulo `sales`.
  - `frontend/src/config/navigation-registry.ts` agrega el item visible
    Ventas cuando el modulo esta habilitado.
  - `frontend/src/pages/QuotesPage.tsx` agrega accion `Crear venta` para
    cotizaciones `ACCEPTED`.
  - `frontend/src/pages/WorkSessionsPage.tsx` agrega accion `Crear venta` para
    atenciones `COMPLETED`.
  - `frontend/src/pages/resource-utils.tsx` agrega mensajes claros para
    `STOCK_NOT_ENOUGH`, estados de venta no editables y origen ya usado.
- QA/documentacion:
  - `docs/VetLite_QA_Test_Cases.xlsx` actualiza la hoja
    `Hito 26 Ventas Pagos Caja` con casos `H26.7-001` a `H26.7-012`.
  - Documentacion actualizada para dejar claro que pagos, caja, documentos
    tributarios, SII y pasarelas siguen fuera de alcance.
- Reglas respetadas:
  - Sin Prisma, sin migraciones y sin `.env`.
  - La UI no modifica stock directamente.
  - `DRAFT`/`PENDING` no descuentan ni reservan stock.
  - Confirmar/anular delega `SALE_OUT`/`SALE_VOID` al backend.
  - Anulacion de venta confirmada queda reservada para `ADMIN`.
  - Sin pagos, caja, comprobantes tributarios, SII ni pasarelas.

## Hito 26.8 - Backend base de Pagos

- Fecha: 2026-07-01.
- Objetivo: agregar pagos/abonos internos separados de ventas, con saldo
  pendiente derivado y anulacion controlada, sin caja diaria ni frontend.
- Prisma:
  - `PaymentMethod` agrega `CASH`, `CARD`, `BANK_TRANSFER` y `OTHER`.
  - `Payment` guarda venta, monto, metodo, referencia/nota opcionales,
    `receivedAt`, receptor, anulacion opcional y timestamps.
  - Relaciones agregadas en `Sale` y `User`; indices por venta, receptor y
    anulacion.
- Backend:
  - `GET /sales/:id/payments` lista pagos de una venta accesible.
  - `POST /sales/:id/payments` registra pago para ventas `PENDING` o
    `CONFIRMED`, bloquea `DRAFT`, `CANCELLED`, `VOIDED` y sobrepago.
  - `POST /payments/:id/void` anula pagos como `ADMIN`; el pago no se borra.
  - `SaleDetailResponseDto`/resumen de venta exponen `paidCents`,
    `balanceCents`, `paymentCount` y `hasVoidedPayments`.
- Seguridad y auditoria:
  - `ADMIN` puede registrar y anular pagos.
  - `STAFF` puede registrar pagos de ventas propias o de WorkSessions
    asignadas; anulacion queda bloqueada por rol.
  - `payment.created` y `payment.voided` se registran con metadata segura:
    IDs, monto, metodo, flags `hasReference`/`hasNotes` y saldos, sin
    referencia/nota completa ni datos de tarjeta.
- QA automatizado/documental:
  - regression suite ampliada con casos `PAY-001` a `PAY-009`.
  - `docs/VetLite_QA_Test_Cases.xlsx` actualizado con casos `H26.8-001` a
    `H26.8-008`.
- Reglas respetadas:
  - Sin frontend de pagos, caja diaria, pasarelas, tarjetas, boletas/facturas,
    SII ni cambios en `.env`.
  - Pagos no crean movimientos de inventario ni cambian estado operativo de la
    venta.
  - No se hizo commit.

## Hito 26.9 - Frontend de Pagos en Ventas

- Fecha: 2026-07-01.
- Objetivo: exponer pagos/abonos internos dentro de `/sales`, usando el
  backend de Hito 26.8, sin caja diaria, pasarelas ni documentos tributarios.
- Frontend:
  - `frontend/src/api/vetlite-api.ts` agrega `PaymentMethod`, `Payment`,
    `PaymentInput`, `listSalePayments`, `createSalePayment` y `voidPayment`.
  - `frontend/src/pages/SalesPage.tsx` muestra pagado, saldo pendiente,
    cantidad de pagos, pagos anulados y chips financieros: `Sin pago`,
    `Pago parcial`, `Pagada` y `Con pagos anulados`.
  - El detalle lista pagos por fecha, metodo, monto, referencia acotada,
    estado activo/anulado y accion de anulacion para `ADMIN`.
  - El formulario permite registrar pago total o abono en ventas `PENDING` y
    `CONFIRMED` con saldo pendiente, boton `Pagar saldo`, metodo, fecha
    opcional, referencia y notas.
  - La anulacion de pagos usa modal con motivo obligatorio y refresca venta,
    listado de ventas y pagos.
  - `frontend/src/pages/resource-utils.tsx` agrega mensajes claros para
    `PAYMENT_OVERPAYMENT`, `PAYMENT_SALE_STATUS_NOT_ALLOWED` y
    `PAYMENT_CARD_DATA_FORBIDDEN`.
- Reglas respetadas:
  - Sin Prisma, sin migraciones, sin `.env` y sin commit.
  - No se implemento caja diaria, pasarelas, tarjetas reales, boletas,
    facturas ni SII.
  - La UI no calcula saldo como fuente de verdad; usa `paidCents` y
    `balanceCents` del backend.
  - Pagos no modifican stock ni cambian automaticamente el estado operativo de
    la venta.
  - Para `CARD`, la UI advierte que es registro interno y bloquea numeros
    largos con apariencia de tarjeta antes de enviar.

## Hito 26.10 - Diseno tecnico de Caja diaria

- Fecha: 2026-07-01.
- Objetivo: disenar caja diaria antes de implementar Prisma/backend/frontend.
- Documento central agregado:
  - `docs/CASH_REGISTER_MODEL.md`.
- Decisiones:
  - `CashSession` representa la caja diaria o turno de caja.
  - `CashMovement` representa movimientos administrativos manuales.
  - MVP usa una sola caja abierta por negocio, con estados `OPEN` y `CLOSED`.
  - No se persiste `CANCELLED` en el primer corte; caja cerrada queda terminal.
  - `CASH` requiere caja abierta y afecta efectivo esperado.
  - `CARD`, `BANK_TRANSFER` y `OTHER` se asocian a caja abierta y se reportan,
    pero no alteran efectivo fisico contado.
  - Si no hay caja abierta, el MVP debe bloquear todos los pagos para evitar
    pagos huerfanos.
  - Pagos se vinculan con futuro `Payment.cashSessionId`; `CashMovement` queda
    para movimientos administrativos.
- Auditoria propuesta:
  - `cash_session.opened`.
  - `cash_session.closed`.
  - `cash_movement.created`.
  - `cash_movement.voided`.
  - `payment.linked_to_cash_session`.
- QA/documentacion:
  - `docs/VetLite_QA_Test_Cases.xlsx` actualizado con casos `H26.10-001` a
    `H26.10-009`.
- Limites respetados:
  - Sin Prisma ni migraciones.
  - Sin backend funcional.
  - Sin frontend funcional.
  - Sin dependencias nuevas.
  - Sin `.env`.
  - Sin commit.

## Hito 26.11 - Backend de Caja diaria

- Fecha: 2026-07-01.
- Objetivo: implementar el backend MVP de caja diaria segun
  `docs/CASH_REGISTER_MODEL.md`.
- Prisma:
  - Enums `CashSessionStatus` y `CashMovementType`.
  - Modelos `CashSession` y `CashMovement`.
  - `Payment.cashSessionId?` con relacion opcional a `CashSession`.
  - `ActivityLogEntityType.CASH_SESSION`.
  - Migracion `20260701232708_add_cash_register_backend`.
  - Migracion SQL manual `20260701232709_add_cash_session_open_unique` con
    indice unico parcial PostgreSQL para permitir una sola caja `OPEN`.
- Backend:
  - Modulo `cash-sessions`.
  - Endpoints `GET /cash-sessions/current`, `GET /cash-sessions`,
    `GET /cash-sessions/:id`, `GET /cash-sessions/:id/report`,
    `POST /cash-sessions/open`, `POST /cash-sessions/:id/close`,
    `POST /cash-sessions/:id/movements` y
    `POST /cash-movements/:id/void`.
  - Pagos ahora exigen caja abierta y guardan `cashSessionId`.
  - Caja cerrada bloquea movimientos, anulacion de movimientos y anulacion de
    pagos vinculados.
  - Cierre calcula `expectedCashCents`, `countedCashCents` y
    `differenceCents`; diferencia distinta de cero exige `closingNote`.
- QA/documentacion:
  - Regression suite agrega casos `CASH-*`.
  - `docs/VetLite_QA_Test_Cases.xlsx` agrega casos `H26.11-001` a
    `H26.11-010`.
- Limites respetados:
  - Sin frontend de caja.
  - Sin pasarelas, tarjetas reales, boletas, facturas ni SII.
  - Sin `.env`.
  - Sin commit.

## Hito 26.12 - Frontend de Caja diaria

- Fecha: 2026-07-01.
- Objetivo: implementar pantalla frontend de caja diaria sobre el backend de
  Hito 26.11.
- Frontend:
  - Cliente API agrega tipos y funciones para `CashSession`, `CashMovement`,
    reporte, apertura, cierre, movimientos y anulacion.
  - Ruta visible `/cash-register` protegida por `ModuleRoute module="sales"`.
  - Navegacion agrega item `Caja` bajo Gestion usando el modulo `sales`.
  - `CashRegisterPage` muestra caja actual, apertura, movimientos
    administrativos, anulacion, cierre, reporte y historial corto.
  - `ADMIN` puede abrir/cerrar/mover/anular; `STAFF` consulta y ve bloqueos
    claros.
  - Mensajes comunes agregan errores de caja y pago asociado a caja cerrada.
- QA/documentacion:
  - `docs/VetLite_QA_Test_Cases.xlsx` agrega casos `H26.12-001` a
    `H26.12-009`.
- Limites respetados:
  - Sin Prisma ni migraciones.
  - Sin backend funcional nuevo salvo tipos frontend y mensajes.
  - Sin pasarelas, tarjetas reales, boletas, facturas ni SII.
  - Sin multi-caja ni rol `CASHIER`.
  - Sin `.env`.
  - Sin commit.

## Hito 26.13 - QA global del flujo comercial

- Fecha: 2026-07-02.
- Objetivo: validar de punta a punta el flujo comercial MVP ya implementado:
  productos/inventario, cotizaciones, ventas, pagos, caja diaria, atenciones,
  permisos, auditoria/privacidad y frontend responsive.
- Preparacion:
  - Docker/PostgreSQL ya estaba arriba y saludable en `127.0.0.1:5433`.
  - Seed demo ejecutado con `DEMO_ADMIN_PASSWORD` temporal solo en variable de
    entorno del proceso; no se escribieron secretos en `.env`.
  - Puertos QA revisados antes de levantar API/frontend temporales.
- Correccion acotada:
  - `backend/tsconfig.build.json` desactiva `incremental` para el build de
    distribucion. Sin este ajuste, un `tsconfig.build.tsbuildinfo` viejo podia
    hacer que `npm.cmd run build` reportara OK sin regenerar `dist` despues de
    limpiar la carpeta, dejando `npm.cmd run start`/`start:prod` sin
    `dist/main.js`.
- QA automatizado:
  - `npx.cmd prisma validate`: OK.
  - `npx.cmd prisma migrate status`: 26 migraciones al dia.
  - Backend `npm.cmd run lint`: OK.
  - Backend `npm.cmd run build`: OK.
  - `npm.cmd run db:check`: OK.
  - `npm.cmd run test:regression`: `162/162` passed.
  - `npm.cmd run test:qa`: regression `162/162` y config safety `5/5` passed.
  - Frontend `npm.cmd run lint`: OK.
  - Frontend `npm.cmd run build`: OK, con warning Vite conocido de chunk mayor
    a 500 kB.
- QA integrado:
  - API temporal en `127.0.0.1:3133`, Auth activa y CORS acotado para Vite QA.
  - Frontend temporal en `127.0.0.1:5177`.
  - Flujo HTTP validado: producto con stock, stock-in, ajuste, bloqueo de
    edicion directa de `currentStock`, cotizacion con producto, cotizacion
    mixta, PDF de cotizacion, venta pendiente sin movimiento, confirmacion con
    `SALE_OUT`, pago asociado a caja abierta, reporte/cierre/bloqueos de caja
    cerrada, producto usado en atencion con `WORK_SESSION_USE`, venta desde
    atencion sin doble descuento, permisos ADMIN/STAFF y auditoria visible sin
    datos sensibles.
  - Navegador: login ADMIN, Dashboard, `/products`, `/quotes`, `/sales`,
    `/cash-register` y `/work-sessions` en desktop y `390x760`, sin alertas,
    sin errores/warnings de consola y sin overflow horizontal global.
- Excel QA:
  - Revisada `docs/VetLite_QA_Test_Cases.xlsx`; existen casos para inventario,
    cotizaciones, ventas, pagos, caja diaria, flujo comercial integrado y caja
    frontend en la hoja `Hito 26 Ventas Pagos Caja`, ademas de casos de caja
    backend en `Casos Manuales`. No se agregaron casos H26.13 para evitar
    duplicar cobertura existente.
- Limites respetados:
  - Sin modelos Prisma ni migraciones nuevas.
  - Sin cambios de reglas de negocio.
  - Sin pasarelas, tarjetas reales, boletas, facturas, SII, multi-caja ni rol
    `CASHIER`.
  - Sin commit.

## Hito 27.0 - diseno tecnico de usuarios, roles y permisos finos

- Objetivo: disenar la evolucion de permisos finos para LiteCore sin tocar
  Prisma, migraciones, backend funcional ni frontend funcional.
- Documento central creado:
  - `docs/ROLE_PERMISSION_MODEL.md`.
- Decisiones:
  - `ADMIN` y `STAFF` siguen siendo el contrato real del MVP.
  - Los permisos futuros se nombran por accion, por ejemplo `users.manage`,
    `inventory.adjust`, `cash.close`, `payments.void`, `reports.view` y
    `exports.personal_data`.
  - Los presets adaptan labels visibles de roles por rubro, pero no reemplazan
    guards ni autorizacion backend.
  - No conviene agregar roles dinamicos, editor visual ni migraciones de
    permisos antes de un backend incremental y QA especifico.
- Documentacion actualizada:
  - `README.md`.
  - `docs/ROADMAP.md`.
  - `docs/SECURITY_CHECKLIST.md`.
  - `docs/REUSABLE_SYSTEMS.md`.
  - `docs/DOMAIN_MODEL.md`.
  - `docs/OPERATIONAL_ARCHITECTURE.md`.
  - `docs/LITECORE_STRATEGY.md`.
  - `docs/CHAT_HANDOFF.md`.
  - `docs/SETUP_LOG.md`.
- Verificaciones del hito:
  - `rg --files docs`.
  - `rg -n "ADMIN|STAFF|RolesGuard|@Roles|JwtAuthGuard|AUTH_ROLE_DENIED|users.manage|cash.close|inventory.adjust|exports.personal_data" README.md docs backend/src frontend/src`.
  - `git diff --check`.
  - `git status --short`.

## Hito 27.1 - backend registry de permisos finos

- Objetivo: crear una base backend reusable de permisos finos sin cambiar
  Prisma, roles persistidos ni guards activos.
- Backend:
  - `backend/src/auth/permissions/permission.registry.ts` define
    `PERMISSIONS`, `Permission`, `CANONICAL_PERMISSIONS` e `isPermission`.
  - `backend/src/auth/permissions/role-permissions.ts` mapea `ADMIN` a todos
    los permisos canonicos y `STAFF` a permisos operativos limitados.
  - Helpers agregados: `getRolePermissions`, `roleHasPermission`,
    `assertRolePermission` y `rolePermissionsAreCanonical`.
  - `backend/src/auth/permissions/index.ts` deja un export publico para
    futuros hitos.
- Regression:
  - Se agregaron casos `PERM-001` a `PERM-004` en
    `backend/scripts/regression-suite.ts`.
  - Los casos validan permisos criticos de `ADMIN`, bloqueos administrativos
    para `STAFF`, permisos operativos de `STAFF` y que el mapeo solo use
    permisos canonicos.
- Reglas respetadas:
  - Sin cambios en `backend/prisma/schema.prisma`.
  - Sin migraciones Prisma.
  - Sin roles nuevos en `UserRole`.
  - Sin frontend funcional.
  - Sin reemplazar `@Roles(...)` ni `RolesGuard`.
  - Sin `.env` y sin commit.

## Hito 27.2 - matriz read-only de roles y permisos en Equipo

- Objetivo: hacer visible para `ADMIN` la diferencia actual entre `ADMIN` y
  `STAFF` sin habilitar configuracion avanzada de permisos.
- Backend:
  - `GET /users/role-permissions` protegido por `@Roles(UserRole.ADMIN)`.
  - Respuesta derivada desde `getRolePermissions`, con roles reales
    `ADMIN/STAFF`, permisos canonicos y metadata segura de presentacion.
  - `STAFF` recibe `403 AUTH_ROLE_DENIED`.
  - No acepta payload, no edita permisos y no devuelve roles futuros como dato
    operativo.
- Frontend:
  - `/users` agrega seccion "Roles y permisos" con tarjetas `ADMIN` y `STAFF`.
  - La matriz agrupa permisos por modulo e indica si cada rol lo incluye.
  - La UI aclara que la matriz es informativa y que la edicion fina queda para
    un hito posterior.
- Regression:
  - Se agrego metadata segura para permisos canonicos.
  - Se agregaron casos para consulta `ADMIN`, bloqueo `STAFF`, permisos
    canonicos y ausencia de secretos.
- Reglas respetadas:
  - Sin cambios en `backend/prisma/schema.prisma`.
  - Sin migraciones Prisma.
  - Sin roles nuevos en `UserRole`.
  - Sin editor de permisos.
  - Sin reemplazar `@Roles(...)` ni `RolesGuard`.
  - Sin `.env` y sin commit.

## Hito 27.3 - QA integral de permisos

- Objetivo: validar seguridad y autorizacion del modelo `ADMIN/STAFF` actual
  sin agregar roles, migraciones ni editor de permisos.
- QA automatizada:
  - `npx.cmd prisma validate`: OK.
  - `npx.cmd prisma migrate status`: 26 migraciones al dia.
  - Backend `lint`, `build`, `db:check`: OK.
  - `npm.cmd run test:regression`: `169/169` passed.
  - `npm.cmd run test:qa`: regression `169/169` y config safety `5/5`.
  - Frontend `lint` y `build`: OK, con warning Vite conocido de chunk grande.
- QA HTTP:
  - `GET /users/role-permissions` con `ADMIN`: `200`.
  - `GET /users/role-permissions` con `STAFF`: `403 AUTH_ROLE_DENIED`.
  - Sin token: `401`.
  - `POST/PATCH/DELETE` sobre la ruta no cambian la matriz.
  - Respuesta y evento `auth.role_denied` sin `passwordHash`, JWT plano,
    tokens, `.env`, `storageKey` ni secretos.
- QA navegador:
  - Login `ADMIN` y `/users` muestran tarjetas `ADMIN/STAFF`, matriz agrupada
    por modulo y estados `Incluido`/`Restringido`.
  - No existe boton de edicion de permisos.
  - Viewport desktop y `390x760` sin errores de consola ni overflow global.
  - `STAFF` por URL directa a `/users` recibe bloqueo claro de rol.
- Correccion acotada:
  - Se agrego `frontend/src/components/AdminRoute.tsx` y se envolvio `/users`
    para no renderizar acciones administrativas a `STAFF` por URL directa.
- QA Excel:
  - `docs/VetLite_QA_Test_Cases.xlsx` agrega casos `H27.3-001` a
    `H27.3-006`.
- Reglas respetadas:
  - Sin Prisma, sin migraciones, sin roles nuevos, sin editor de permisos y
    sin migrar controladores desde `@Roles(...)`.

## Comandos utiles

```bash
docker compose up -d
docker compose ps
docker compose logs postgres
docker compose down
cd backend
npm.cmd install
npm.cmd run prisma:generate
npm.cmd run prisma:migrate
npm.cmd run db:seed
npm.cmd run db:check
npm.cmd run prisma:studio
npm.cmd run lint
npm.cmd run build
npm.cmd run start:prod
cd ../frontend
npm.cmd install
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
```

## Notas

- `.env` existe solo localmente y no debe subirse al repositorio.
- `backend/.env` existe solo localmente y no debe subirse al repositorio.
- El instalador `Docker Desktop Installer.exe` queda ignorado por Git.
# 2026-07-03 - Hito 30.2 configuracion de privacidad por negocio

- `BusinessSettings.privacySettings` agregado como JSONB no secreto con default
  `{}` y normalizacion backend hacia estructura segura.
- Seed demo actualizado para guardar defaults estructurados de privacidad:
  contacto/email nulos, version/fecha nulas, arrays vacios para finalidades,
  proveedores y canales, retencion e instrucciones nulas.
- `GET /business-settings` devuelve `privacySettings` a usuarios autenticados.
- `PATCH /business-settings` sigue reservado a `ADMIN` y valida:
  - email de privacidad;
  - strings con limites razonables;
  - fecha de politica `YYYY-MM-DD`;
  - arrays de finalidades, proveedores y canales con objetos estructurados;
  - claves desconocidas rechazadas por DTO cerrado.
- Auditoria agregada:
  - `business_settings.updated` conserva `changedFields` general;
  - `business_settings.privacy_updated` guarda solo `changedFields`,
    `hasPrivacyContactEmail`, `purposesCount`, `providersCount` y
    `channelsCount`.
- `/settings` agrega seccion Privacidad editable por `ADMIN`, visible bloqueada
  para `STAFF`, con aviso `Texto sujeto a validacion legal`.
- QA Excel actualizado en `docs/VetLite_QA_Test_Cases.xlsx`, hoja
  `Hito 30 Privacidad`, casos `H30.2-001` a `H30.2-006`.
- Fuera de alcance respetado: no solicitudes de titulares, exportacion,
  bloqueo, anonimizacion, canales externos ni politica legal definitiva.

# 2026-07-03 - Hito 30.3A backend base de solicitudes de titulares

- Prisma:
  - Enums `PrivacyRequestType` y `PrivacyRequestStatus`.
  - Modelo `PrivacyRequest` con solicitante, titular, `customerId` opcional,
    descripcion/notas/resumen acotados, fechas y actores internos.
  - Migracion `20260703202923_add_privacy_requests`.
- Backend:
  - Modulo `backend/src/privacy-requests/`.
  - Endpoints `GET /privacy-requests`, `GET /privacy-requests/:id`,
    `POST /privacy-requests` y `PATCH /privacy-requests/:id`.
  - `ADMIN` puede administrar; `STAFF` recibe `403 AUTH_ROLE_DENIED`.
  - Filtros por `status`, `type`, `customerId` y `search`.
  - `createdById`, `resolvedAt` y `resolvedById` se derivan en backend.
  - `COMPLETED` y `REJECTED` exigen `resolutionSummary`.
  - Estados terminales no pueden reabrirse.
  - `customerId` inexistente responde `404 PRIVACY_REQUEST_CUSTOMER_NOT_FOUND`.
  - `dueAt` debe ser mayor o igual a `receivedAt`; plazos legales requieren
    validacion legal.
- Auditoria:
  - `privacy_request.created`.
  - `privacy_request.updated`.
  - `privacy_request.status_changed`.
  - Metadata minima: tipo, estado, estado previo/siguiente, `hasCustomer` y
    `changedFields`; sin descripcion, notas, resumen, emails, telefonos,
    documentos ni payload completo.
- Regression:
  - Casos `PRV-001` a `PRV-011` agregados a
    `backend/scripts/regression-suite.ts`.
- Fuera de alcance respetado: no exportacion real, bloqueo real, supresion,
  anonimizacion, portal publico, adjuntos/documentos de identidad, emails ni
  resolucion legal automatica.

# 2026-07-03 - Hito 30.3B frontend de solicitudes de titulares

- Frontend:
  - Pantalla `frontend/src/pages/PrivacyRequestsPage.tsx`.
  - Ruta `/privacy-requests` protegida con `AdminRoute`.
  - Navegacion `Privacidad` visible solo para `ADMIN`.
  - Cliente API tipado en `frontend/src/api/vetlite-api.ts` para listar,
    obtener detalle, crear y actualizar solicitudes.
  - Filtros por `status`, `type`, `search` y `customerId`.
  - Creacion de solicitudes `ACCESS`, `RECTIFICATION`, `ERASURE`,
    `OPPOSITION`, `PORTABILITY`, `BLOCKING` y `OTHER`.
  - Detalle con datos acotados de solicitante/titular, cliente vinculado,
    descripcion, notas internas, resumen de resolucion y fechas.
  - Actualizacion de estado, notas internas, resumen de resolucion y
    vencimiento operativo.
  - `COMPLETED` y `REJECTED` exigen `resolutionSummary` desde la UI.
  - Estados terminales bloquean visualmente cambios de estado.
  - Aviso visible: `Gestion operativa. Plazos y resoluciones requieren
    validacion legal.`
- Seguridad/privacidad:
  - No se piden documentos de identidad ni adjuntos.
  - No hay exportacion real, bloqueo real, supresion, anonimizacion, portal
    publico ni envio de emails.
  - `STAFF` no ve el item de navegacion y por URL directa queda bloqueado por
    UI; el backend conserva `403 AUTH_ROLE_DENIED`.
- QA/documentacion:
  - Casos manuales agregados a `docs/VetLite_QA_Test_Cases.xlsx`.
  - Documentacion actualizada en README, roadmap, modelo de privacidad,
    checklist de seguridad, setup log y handoff global.
