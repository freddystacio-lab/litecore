# Role Permission Model

## 1. Objetivo

Este documento define el diseno tecnico para evolucionar usuarios, roles y
permisos finos en LiteCore sin romper VetLite ni el contrato actual basado en
`ADMIN` y `STAFF`.

Hito 27.0 fue documental. Hito 27.1 agrega una base backend en codigo para
permisos canonicos sin cambiar Prisma, migraciones, guards activos, frontend
funcional ni dependencias. Hito 27.2 expone esa base como matriz read-only en
Equipo mediante `GET /users/role-permissions`, sin editor de permisos ni roles
nuevos.

La decision central es incremental:

- mantener `ADMIN` y `STAFF` como roles reales del MVP;
- documentar permisos por accion como capa futura;
- preparar presets de rubro para traducir roles visibles sin duplicar logica;
- reforzar que el backend sigue siendo la fuente de verdad;
- no exponer un editor completo de permisos hasta tener un segundo rol real o
  una necesidad operativa validada.

## 2. Estado actual

### Roles actuales

El esquema actual define solo:

| Rol | Uso actual |
| --- | --- |
| `ADMIN` | Administracion general, usuarios, configuracion, mutaciones sensibles, inventario, caja, anulaciones y acciones globales. |
| `STAFF` | Operacion diaria autenticada, con restricciones por asignacion o autoria en modulos como atenciones, cotizaciones, ventas y pagos. |

`User.role` sigue siendo un enum Prisma cerrado. No existen todavia roles como
`OWNER`, `CASHIER`, `WAREHOUSE` o `ACCOUNTANT` en base de datos.

### Guards y decoradores actuales

La autorizacion actual usa:

| Pieza | Archivo | Funcion |
| --- | --- | --- |
| `@Public()` | `backend/src/auth/decorators/public.decorator.ts` | Marca rutas publicas. |
| `JwtAuthGuard` | `backend/src/auth/guards/jwt-auth.guard.ts` | Guard global que exige JWT cuando `AUTH_ENABLED=1`, valida tokens revocados y registra rechazos. |
| `@Roles(...)` | `backend/src/auth/decorators/roles.decorator.ts` | Define roles requeridos por controlador o metodo. |
| `RolesGuard` | `backend/src/auth/guards/roles.guard.ts` | Guard global que lee `@Roles(...)`, responde `403 AUTH_ROLE_DENIED` y registra `auth.role_denied`. |

`JwtAuthGuard` y `RolesGuard` estan registrados como guards globales en
`backend/src/app.module.ts`.

### Registry backend de permisos

Desde Hito 27.1 existe una capa reusable y no persistida en:

| Archivo | Funcion |
| --- | --- |
| `backend/src/auth/permissions/permission.registry.ts` | Define `PERMISSIONS`, `Permission`, `CANONICAL_PERMISSIONS` e `isPermission`. |
| `backend/src/auth/permissions/permission.presentation.ts` | Define metadata segura de presentacion por permiso canonico: modulo, label y descripcion breve. |
| `backend/src/auth/permissions/role-permissions.ts` | Mapea `ADMIN` y `STAFF` a permisos derivados y expone helpers. |
| `backend/src/auth/permissions/index.ts` | Export publico para futuros guards, servicios y pruebas. |

Helpers disponibles:

- `getRolePermissions(role)`
- `roleHasPermission(role, permission)`
- `assertRolePermission(role, permission)`
- `rolePermissionsAreCanonical(role)`

La integracion es intencionalmente minima: no hay tablas nuevas, no hay roles
nuevos, no hay `PermissionsGuard` activo y `@Roles(...)`/`RolesGuard` siguen
siendo la autorizacion ejecutable del MVP. El permiso
`subject_records.*` se mantiene como nombre canonico porque LiteCore ya separa
los registros sensibles del sujeto mediante `/subject-records`.

Desde Hito 27.2, `GET /users/role-permissions` devuelve para `ADMIN` la matriz
read-only derivada con `getRolePermissions`. `STAFF` recibe `403
AUTH_ROLE_DENIED`. La respuesta incluye solo roles reales `ADMIN` y `STAFF`,
permisos canonicos, labels de presentacion y una nota informativa; no acepta
payload, no expone secretos y no permite editar permisos.

Desde Hito 29.0, el contrato documental de reportes confirma que
`reports.view` y `exports.personal_data` son los permisos futuros minimos para
reportes agregados y exportaciones. El registry ya contiene ambos permisos:
`ADMIN` los incluye y `STAFF` no. Mientras no exista un guard fino activo, los
endpoints futuros de reportes deben protegerse al menos con `ADMIN` para
reportes financieros/globales y aplicar respuestas acotadas si alguna vista
operativa se habilita para `STAFF`.

### Rutas publicas

Con `AUTH_ENABLED=1`, las rutas publicas actuales son:

| Ruta | Motivo |
| --- | --- |
| `GET /health` | Healthcheck. |
| `POST /auth/login` | Inicio de sesion. |
| `POST /auth/password-reset/request` | Solicitud generica de reset. |
| `POST /auth/password-reset/confirm` | Confirmacion de reset con token. |
| `GET /api/docs`, `GET /api/docs-json` | Swagger local si `SWAGGER_ENABLED=1`. |

`POST /auth/logout` requiere token.

### Endpoints protegidos por `ADMIN`

Estos endpoints tienen proteccion declarativa `@Roles(UserRole.ADMIN)` o una
regla equivalente en servicio:

| Modulo | Endpoints o acciones `ADMIN` |
| --- | --- |
| Usuarios | `GET /users`, `GET /users/:id`, `POST /users`, `PATCH /users/:id`. |
| Tutores/Customers | `DELETE /tutors/:id`, `DELETE /customers/:id`. |
| Mascotas/Subjects | `DELETE /pets/:id`, `DELETE /subjects/:id`. |
| Citas/Bookings | `DELETE /appointments/:id`, `DELETE /bookings/:id`. |
| Servicios | `DELETE /services/:id`. |
| Fichas/SubjectRecords | `DELETE /clinical-records/:id`, `DELETE /subject-records/:id`. |
| Recordatorios | `DELETE /reminders/:id`. |
| Configuracion | `PATCH /business-settings`. |
| Campos personalizados | `POST/PATCH/DELETE /custom-fields/definitions`. |
| Productos | crear, editar y desactivar productos, categorias y proveedores. |
| Inventario | `POST /inventory/stock-in`, `POST /inventory/adjustments`. |
| Documentos | crear/editar/desactivar plantillas y administrar fondos. |
| Ventas | `POST /sales/:id/void`. |
| Pagos | `POST /payments/:id/void`. |
| Caja diaria | abrir caja, cerrar caja, crear movimientos y anular movimientos. |

Ademas, algunos servicios aplican reglas internas aunque el controlador permita
`ADMIN` y `STAFF`. Por ejemplo, `PaymentsService` reserva la anulacion a
`ADMIN`, y `CashSessionsService` exige `ADMIN` para mutaciones de caja.

### Endpoints protegidos por `ADMIN` o `STAFF`

Estos modulos aceptan ambos roles en el borde HTTP, y luego pueden aplicar
reglas internas de autoria o asignacion:

| Modulo | Endpoints o alcance |
| --- | --- |
| Usuarios | `GET /users/professionals`. |
| WorkSessions | controlador completo `/work-sessions`; `STAFF` solo gestiona atenciones asignadas. |
| Cotizaciones | controlador completo `/quotes`; `STAFF` ve/gestiona propias o vinculadas a WorkSessions asignadas. |
| Ventas | controlador completo `/sales`; `STAFF` ve/gestiona propias o vinculadas a WorkSessions asignadas, salvo anulacion confirmada. |
| Pagos | controlador `/payments`; la anulacion se restringe a `ADMIN`. |
| Caja diaria | lectura de caja actual/listado/detalle/reporte; mutaciones son `ADMIN`. |
| Productos | listar, consultar, categorias/proveedores de lectura e historial. |
| Inventario | resumen e historial por producto. |

Los CRUD base sin `@Roles(...)` quedan protegidos por JWT y no por rol fino:
crear/editar tutores, mascotas, citas, servicios, fichas y recordatorios puede
hacerlo un usuario autenticado mientras `AUTH_ENABLED=1`.

### Acciones sensibles ya auditadas

El sistema ya registra eventos `SystemEvent` y, cuando corresponde, historial
visible `ActivityLog`. Acciones relevantes:

| Area | Acciones auditadas actuales |
| --- | --- |
| Auth | `auth.login_success`, `auth.login_failed`, `auth.logout`, `auth.access_denied`, `auth.revoked_token_used`, `auth.role_denied`, `auth.rate_limit_exceeded`, reset de password. |
| Usuarios | `user.created`, `user.updated`, `user.activated`, `user.deactivated`, `user.admin_rule_blocked`. |
| CRUD principal | `tutor.*`, `pet.*`, `appointment.*`, `service.*`, `clinical_record.*`, `reminder.*`. |
| BusinessSettings | `business_settings.updated`. |
| Campos personalizados | definiciones creadas/editadas/desactivadas/borradas y valores actualizados, sin valores completos. |
| Adjuntos/documentos | cambios de adjuntos, plantillas, fondos, generacion de documentos y PDF de cotizacion, sin `storageKey` ni snapshots en auditoria. |
| WorkSessions | inicio directo/desde cita, servicios/productos usados, cancelacion, completado, bloqueo de uso de inventario. |
| Inventario | entradas, ajustes, movimientos bloqueados, ventas y uso de productos en atenciones. |
| Cotizaciones | creacion, edicion, transiciones, bloqueos y PDF generado. |
| Ventas | creacion, confirmacion, cancelacion, anulacion y movimientos `SALE_OUT`/`SALE_VOID`. |
| Pagos | creacion, anulacion y asociacion a caja. |
| Caja | apertura, cierre, movimiento administrativo y anulacion de movimiento. |

La regla vigente se mantiene: no guardar passwords, tokens, JWT, hashes,
`storageKey`, contenido clinico, valores personalizados completos, notas largas,
referencias completas de pago, snapshots completos ni datos de tarjeta en
metadata de auditoria o actividad visible.

### Bloqueos visuales frontend que requieren backend

El frontend ya oculta o deshabilita acciones, pero no debe ser la fuente de
seguridad. Estas superficies deben seguir protegidas en backend:

| Pantalla | Bloqueo visual | Proteccion backend requerida |
| --- | --- | --- |
| Equipo | Solo `ADMIN` ve ruta/navegacion y puede crear/editar usuarios. | `@Roles(ADMIN)` en `/users`; hardening de ultimo ADMIN activo. |
| Configuracion | `STAFF` ve aviso o no puede guardar. | `PATCH /business-settings` con `ADMIN`. |
| Campos personalizados | `STAFF` no crea/edita definiciones. | `POST/PATCH/DELETE /custom-fields/definitions` con `ADMIN`. |
| Productos/inventario | `STAFF` no ve acciones administrativas ni costos cuando no corresponde. | Productos/movimientos con `ADMIN`; costos ocultos desde service. |
| Atenciones | `STAFF` solo opera atenciones asignadas. | Reglas de asignacion en `WorkSessionsService`. |
| Cotizaciones | `STAFF` solo ve/gestiona propias o asignadas. | Filtros y checks de autoria/asignacion en `QuotesService`. |
| Ventas/pagos | `STAFF` no anula ventas confirmadas ni pagos. | `POST /sales/:id/void` y `POST /payments/:id/void` con `ADMIN`. |
| Caja | `STAFF` consulta; no abre/cierra/mueve/anula. | Mutaciones de caja con `ADMIN`. |
| Documentos | Administracion de plantillas solo `ADMIN`. | Plantillas/fondos con `ADMIN`; generacion/descarga con usuario autenticado y checks por servicio. |

## 3. Modelo objetivo reusable

### Principios

1. El backend decide autorizacion; frontend solo mejora UX.
2. `ADMIN` y `STAFF` se mantienen por compatibilidad.
3. Los permisos futuros deben nombrar acciones, no pantallas.
4. Los presets traducen nombres visibles; no alteran seguridad.
5. Las reglas por ownership/asignacion siguen viviendo en servicios de dominio.
6. La matriz de permisos debe poder probarse con QA automatizado.
7. No abrir permisos como strings libres sin validacion o seed controlado.

### Convencion de permisos

Formato recomendado:

```text
<resource>.<action>
```

Ejemplos:

- `customers.read`
- `customers.write`
- `subjects.read`
- `subjects.write`
- `bookings.manage`
- `subject_records.read`
- `subject_records.write`
- `work_sessions.manage`
- `services.manage`
- `products.read`
- `products.manage`
- `inventory.read`
- `inventory.adjust`
- `quotes.manage`
- `sales.create`
- `sales.confirm`
- `sales.void`
- `payments.create`
- `payments.void`
- `cash.read`
- `cash.open`
- `cash.close`
- `cash.movement`
- `documents.generate`
- `documents.templates.manage`
- `attachments.manage`
- `custom_fields.manage_definitions`
- `custom_fields.write_values`
- `settings.manage`
- `users.manage`
- `reports.view`
- `exports.personal_data`
- `audit.view`

Regla de naming:

- usar plural estable del recurso;
- usar verbos cortos: `read`, `write`, `manage`, `create`, `confirm`, `void`,
  `adjust`, `open`, `close`, `generate`, `export`, `view`;
- evitar nombres atados al preset, como `pets.clinical_delete`;
- si una accion implica datos personales o clinicos, documentarla
  explicitamente.

### Capa tecnica futura

Sin implementar todavia, una evolucion razonable seria:

| Capa | Decision futura |
| --- | --- |
| `User.role` | Mantener `ADMIN/STAFF` mientras no exista migracion. |
| Permisos canonicos | Definir lista versionada en codigo backend, no strings libres desde UI. |
| Mapeo rol-permisos | Seed/config versionada por preset y rol base. |
| Decorador | Agregar futuro `@Permissions('sales.void')` o extender `@Roles` con una capa de resolver. |
| Guard | Nuevo `PermissionsGuard` despues de `JwtAuthGuard`, compatible con `RolesGuard`. |
| Override por usuario | Posponer; primero roles base. |
| Persistencia | Evaluar tablas `Role`, `Permission`, `RolePermission` y, si se justifica, `UserPermissionOverride`. |
| Auditoria | Registrar cambios de rol/permisos siempre como `SECURITY` o `AUDIT` con metadata acotada. |

Para MVP, la opcion conservadora es no persistir permisos finos aun. Primero se
puede crear una matriz de permisos en codigo y usarla para documentacion,
tests y mensajes, manteniendo `UserRole` intacto.

## 4. Roles base sugeridos

### Roles genericos posibles

| Rol base | Proposito | Comentario |
| --- | --- | --- |
| `OWNER` | Dueno del negocio, administracion total y decisiones sensibles. | Futuro; hoy `ADMIN` cubre este rol. |
| `ADMIN` | Administracion operativa completa. | Mantener en MVP. |
| `MANAGER` | Gestiona operacion diaria, ventas, agenda y equipo limitado. | Futuro cuando `ADMIN` sea demasiado amplio. |
| `STAFF` | Operador general. | Mantener en MVP. |
| `PROFESSIONAL` | Atiende WorkSessions propias o asignadas. | Futuro; hoy es `STAFF` con regla de asignacion. |
| `SALES` | Vende, cotiza y cobra sin administrar configuracion. | Futuro para retail/servicios. |
| `CASHIER` | Crea pagos y opera caja sin administrar inventario ni usuarios. | Futuro cuando caja necesite separacion real. |
| `WAREHOUSE` | Administra stock, ingresos y ajustes controlados. | Futuro para retail/minimarket. |
| `ACCOUNTANT` | Consulta ventas, pagos, caja y reportes; exporta con controles. | Futuro con reportes/exportaciones. |
| `READ_ONLY` | Auditor, soporte o consulta general sin mutaciones. | Futuro. |

### Recomendacion MVP

No agregar todos estos roles ahora.

Mantener en base de datos:

- `ADMIN`
- `STAFF`

Preparar en documentacion y, en un hito posterior, en codigo:

- `OWNER` como alias futuro de maxima autoridad;
- `PROFESSIONAL`, `CASHIER`, `WAREHOUSE` y `ACCOUNTANT` como roles de preset o
  presets visibles;
- matriz de permisos canonica para evitar hardcodear diferencias por rubro.

El primer salto tecnico deberia ser permisos por accion o hardening incremental,
no una explosion de roles persistidos.

## 5. Presets por rubro

El usuario final debe ver nombres adaptados al rubro, pero el backend debe
evaluar permisos genericos.

| Preset | Nombre visible para `PROFESSIONAL` | Roles visibles sugeridos | Notas |
| --- | --- | --- | --- |
| `VET` | Veterinario / Profesional | Dueno, Administrador, Veterinario, Recepcion/Caja, Bodega, Contador, Solo lectura | `SubjectRecord` es clinico y sensible. |
| `RETAIL` | No aplica o Vendedor especializado | Dueno, Administrador, Vendedor, Cajero, Bodega, Contador, Solo lectura | Puede no usar `Subject`, `Booking` ni `WorkSession`. |
| `SERVICES` | Profesional / Tecnico | Dueno, Administrador, Profesional, Ventas, Cajero, Contador, Solo lectura | WorkSession puede ser orden de trabajo o servicio realizado. |
| `BEAUTY` | Estilista / Barbero | Dueno, Administrador, Estilista, Recepcion/Caja, Bodega, Contador | Similar a servicios con agenda fuerte. |
| `DENTAL` | Dentista / Profesional clinico | Dueno, Administrador, Dentista, Asistente, Recepcion/Caja, Contador | Registros clinicos mas sensibles; exportaciones deben ser cuidadosas. |
| `TATTOO` | Tatuador | Dueno, Administrador, Tatuador, Recepcion/Caja, Contador | Documentos/consentimientos son relevantes. |

Un preset no debe crear permisos nuevos dinamicamente. Debe mapear:

- labels visibles de rol;
- roles base habilitados por defecto;
- modulos visibles;
- permisos por defecto para cada rol base.

## 6. Matriz de permisos por modulo

Leyenda:

- MVP: `ADMIN` y `STAFF` actuales.
- Futuro: roles base recomendados cuando exista capa de permisos.

| Modulo | Permisos canonicos | MVP actual | Futuro recomendado |
| --- | --- | --- | --- |
| Clientes / Customers | `customers.read`, `customers.write`, `customers.delete` | Auth lee/escribe; delete `ADMIN`. | `OWNER/ADMIN/MANAGER/STAFF/SALES/PROFESSIONAL` leen; escritura para roles operativos; delete solo `OWNER/ADMIN`. |
| Sujetos / Subjects | `subjects.read`, `subjects.write`, `subjects.delete` | Auth lee/escribe; delete `ADMIN`. | Similar a customers; en VET/DENTAL aplicar sensibilidad extra si hay datos clinicos relacionados. |
| Reservas / Bookings | `bookings.read`, `bookings.manage`, `bookings.delete` | Auth gestiona; delete `ADMIN`. | `PROFESSIONAL`, `STAFF`, `SALES` gestionan agenda segun preset; delete/anulacion fuerte solo `ADMIN/MANAGER`. |
| Registros / SubjectRecords | `subject_records.read`, `subject_records.write`, `subject_records.delete` | Auth lee/escribe; delete `ADMIN`; metadata segura. | `PROFESSIONAL` gestiona propios/asignados; `ACCOUNTANT` normalmente no accede; delete solo `OWNER/ADMIN` y con auditoria fuerte. |
| Atenciones / WorkSessions | `work_sessions.read`, `work_sessions.manage`, `work_sessions.close`, `work_sessions.cancel` | `ADMIN/STAFF`; `STAFF` solo asignadas. | `PROFESSIONAL` asignado gestiona; `MANAGER/ADMIN` global; cierre/cancelacion auditada. |
| Servicios | `services.read`, `services.manage`, `services.delete` | Auth lee/escribe; delete `ADMIN`. | Catalogo gestionado por `ADMIN/MANAGER`; lectura para roles operativos. |
| Productos / Inventario | `products.read`, `products.manage`, `inventory.read`, `inventory.adjust` | `ADMIN/STAFF` leen; catalogo/movimientos `ADMIN`; costos ocultos a `STAFF`. | `WAREHOUSE` gestiona stock; `SALES/CASHIER` leen; costos solo `OWNER/ADMIN/MANAGER/ACCOUNTANT` segun preset. |
| Cotizaciones | `quotes.read`, `quotes.manage`, `quotes.transition`, `quotes.document.generate` | `ADMIN/STAFF`; `STAFF` propias/asignadas. | `SALES/PROFESSIONAL` crean; transiciones segun ownership; descuentos o terminos especiales requieren permiso separado futuro. |
| Ventas | `sales.read`, `sales.create`, `sales.confirm`, `sales.cancel`, `sales.void` | `ADMIN/STAFF`; void confirmada `ADMIN`. | `SALES/CASHIER` crean y confirman segun negocio; void solo `OWNER/ADMIN/MANAGER`. |
| Pagos | `payments.read`, `payments.create`, `payments.void` | `ADMIN/STAFF` crean segun reglas; void `ADMIN`. | `CASHIER/SALES` crean; void `OWNER/ADMIN/MANAGER`; auditoria obligatoria. |
| Caja diaria | `cash.read`, `cash.open`, `cash.close`, `cash.movement`, `cash.void_movement` | lectura `ADMIN/STAFF`; mutaciones `ADMIN`. | `CASHIER` podria operar caja; cierre y anulaciones fuertes para `OWNER/ADMIN/MANAGER`. |
| Documentos/PDF | `documents.read`, `documents.generate`, `documents.templates.manage` | generar/listar/descargar con Auth; plantillas `ADMIN`. | Generacion por roles operativos; plantillas solo `ADMIN/MANAGER`; documentos sensibles restringidos por preset. |
| Adjuntos | `attachments.read`, `attachments.upload`, `attachments.delete`, `attachments.primary` | Auth para listar/subir/marcar/descargar/eliminar. | Subida por roles operativos; delete/primary segun modulo; logs sin contenido. |
| Campos personalizados | `custom_fields.read_definitions`, `custom_fields.manage_definitions`, `custom_fields.write_values` | definiciones `ADMIN`; valores con Auth. | Definiciones `ADMIN/MANAGER`; valores por roles que escriben la entidad. |
| Configuracion | `settings.read`, `settings.manage` | GET Auth; PATCH `ADMIN`. | `OWNER/ADMIN`; algunos tabs podrian abrirse a `MANAGER`. |
| Usuarios | `users.read`, `users.manage`, `users.assign_roles` | `/users` `ADMIN`; profesionales `ADMIN/STAFF`. | `OWNER/ADMIN`; asignar roles/permisos requiere auditoria especial. |
| Reportes/exportaciones | `reports.view`, `exports.personal_data`, `audit.view` | Reportes futuros; exportaciones no modeladas. | `OWNER/ADMIN/ACCOUNTANT` con restricciones; exportar datos personales siempre auditado. |

Regla especifica Hito 29.0: `STAFF` puede ver solo datos operativos acotados
cuando el endpoint lo soporte; no debe ver costos, margen, diferencias
financieras historicas amplias, referencias completas de pago ni exportaciones
con datos personales.

## 7. Auditoria y privacidad

### Acciones que deben registrar auditoria especial

Estas acciones deben registrar `SystemEvent` y, cuando tenga sentido para el
usuario final, `ActivityLog`:

| Accion | Evento sugerido | Categoria |
| --- | --- | --- |
| Cambio de rol de usuario | `user.role_changed` | `SECURITY` o `AUDIT` con severidad segun riesgo. |
| Cambio de permisos de rol | `role.permissions_updated` | `SECURITY`. |
| Cambio de permisos por usuario | `user.permissions_updated` | `SECURITY`. |
| Activar/desactivar usuario | actual `user.activated` / `user.deactivated` | `AUDIT`; bloqueos como `SECURITY`. |
| Crear usuario o reset administrativo futuro | actual `user.created`; futuro `user.password_reset_forced` | `AUDIT`/`SECURITY`. |
| Exportar datos personales | `export.personal_data` | `AUDIT`, posiblemente `SECURITY` si masivo. |
| Ver reporte sensible | `report.sensitive_viewed` | `AUDIT`. |
| Anular pago | actual `payment.voided` | `AUDIT`. |
| Anular venta confirmada | actual `sale.voided` | `AUDIT`. |
| Cerrar caja | actual `cash_session.closed` | `AUDIT`. |
| Ajustar inventario | actual `inventory.adjustment_created` | `AUDIT`. |
| Cambiar configuracion | actual `business_settings.updated` | `AUDIT`. |
| Cambiar campos personalizados | actual `custom_field_definition.*` | `AUDIT`. |
| Descargar/generar documento sensible | actual `document.generated`; futuro `document.downloaded` si aplica | `AUDIT`. |

### Metadata segura

Permitido:

- IDs internos;
- rol anterior y nuevo;
- permiso agregado o quitado;
- campos cambiados;
- conteos;
- estados;
- montos;
- metodo de pago;
- flags como `hasNotes`, `hasReference`, `hasDifference`;
- request id, IP y user agent.

Prohibido:

- passwords, claves temporales, tokens, JWT o hashes;
- contenido clinico completo;
- valores personalizados completos;
- referencias completas de pago;
- datos de tarjeta;
- `storageKey` o rutas internas;
- snapshots completos de documentos, ventas, cotizaciones o items;
- notas/motivos extensos cuando baste un flag o resumen acotado.

## 8. Plan incremental

### Hito 27.1: backend base o hardening incremental

Estado: completado como base backend no persistida.

Implementado:

- no se migro Prisma;
- se creo un registry de permisos canonicos en backend;
- se mapearon `ADMIN` y `STAFF` a permisos derivados en codigo;
- se agregaron helpers para consultar permisos sin cambiar controladores
  masivos;
- la regression suite cubre permisos criticos actuales:
  `users.manage`, `settings.manage`, `inventory.adjust`, `cash.close`,
  `payments.void`, `exports.personal_data` y permisos operativos de `STAFF`;
- se valida que el mapeo no exponga permisos inexistentes.

No se hizo en 27.1:

- tablas nuevas de roles/permisos;
- editor visual de permisos;
- migrar `UserRole`;
- decorador o guard de permisos activo;
- permisos por sucursal, por campo o por dato individual;
- multi-tenant o planes comerciales.

### Hito 27.2: frontend de roles/permisos o mejoras Equipo

Estado: completado como matriz read-only.

Implementado:

- endpoint `GET /users/role-permissions` protegido por `ADMIN`;
- respuesta derivada desde `getRolePermissions`, con metadata de presentacion
  acotada por permiso canonico;
- `STAFF` recibe `403 AUTH_ROLE_DENIED`;
- pantalla Equipo muestra tarjetas `ADMIN`/`STAFF` y matriz agrupada por modulo;
- la UI aclara que la matriz es informativa y que la edicion fina queda
  planificada.

No hacer todavia:

- UI para crear roles dinamicos;
- overrides por usuario;
- permisos por campo;
- flujos de invitacion si no hay backend de invitaciones.

### Hito 27.3: QA de permisos

Estado: completado como QA integral.

Validado:

- `401` sin token en rutas protegidas;
- `403 AUTH_ROLE_DENIED` en rutas `ADMIN`;
- `STAFF` no asignado bloqueado en WorkSessions, quotes, sales y payments;
- `STAFF` sin costos en productos/inventario;
- caja: lectura `STAFF`, mutacion `ADMIN`;
- usuarios: ultimo `ADMIN` activo protegido;
- auditoria `auth.role_denied`, cambios de usuario, anulaciones, caja e
  inventario;
- frontend no como fuente de seguridad: probar API directa aunque la UI oculte
  botones.

Resultados del cierre:

- base automatizada verde: `test:regression` `169/169` y config safety `5/5`;
- `GET /users/role-permissions` se confirmo read-only, `ADMIN` 200, `STAFF`
  403, sin token 401 y sin secretos;
- Equipo muestra matriz informativa para `ADMIN` en desktop y `390x760`;
- `STAFF` por URL directa a `/users` recibe bloqueo claro de rol antes de
  renderizar acciones administrativas;
- `docs/VetLite_QA_Test_Cases.xlsx` agrega casos manuales `H27.3-001` a
  `H27.3-006`.

## 9. Decisiones fuera de alcance

No implementar aun:

- roles dinamicos persistidos;
- permisos por campo;
- permisos por registro individual;
- matriz editable por usuario;
- multi-sucursal o multi-tenant;
- planes comerciales;
- SSO, 2FA real o invitaciones;
- reportes avanzados o exportaciones masivas;
- eliminacion de `ADMIN/STAFF`.

## 10. Criterio de exito

El siguiente hito tecnico puede considerarse listo si:

- `ADMIN/STAFF` siguen funcionando sin migracion destructiva;
- cada accion sensible tiene permiso canonico documentado;
- el backend conserva la autoridad de autorizacion;
- la auditoria no guarda datos sensibles;
- el frontend explica o muestra permisos sin reemplazar guards;
- regression suite cubre al menos los permisos criticos existentes;
- presets adaptan labels y defaults, no reglas hardcodeadas por rubro.
