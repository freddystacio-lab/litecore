# Chat Handoff

## Estabilizacion 2026-10-05

Ver [handoff de seguridad y QA](handoffs/ESTABILIZACION_SEGURIDAD_QA_2026_10_05_HANDOFF.md).
2FA/CAPTCHA se declaran no disponibles en UI/API/runtime. Lint/build y pruebas
dirigidas sin DB pasaron; QA integral pendiente por fallo de Docker `dockerInference`.
No tratar la suite ampliada como ejecutada ni reemplazar resultados anteriores del Excel.
Recorrido del usuario: [QA manual](QA_MANUAL_ESTABILIZACION.md).
Diseno propuesto, aun no implementado: [opciones UI](DESIGN_OPTIONS_UI.md).

## Para que sirve este documento

Este documento define como deben reportar avances los chats especializados de VetLite al chat base. El objetivo es mantener el proyecto ordenado, evitar choques entre procesos y permitir una revision global despues de cada hito o bloque tecnico.

## Rol del chat base

El chat base actua como tablero central del proyecto:

- Mantiene la vision global de LiteCore y del preset VetLite.
- Revisa que los cambios calcen con el roadmap.
- Ejecuta pruebas finales cuando corresponda.
- Detecta conflictos entre documentacion, base de datos, API y decisiones de producto.
- Ordena ideas nuevas antes de convertirlas en tareas tecnicas.

Desde Hito 26.2, los chats futuros deben considerar que el proyecto esta
girando desde VetLite como producto unico hacia LiteCore como base reusable
multi-rubro. VetLite sigue siendo el preset vertical veterinario inicial y la
UI debe conservar sus labels visibles mientras no exista una migracion tecnica
aprobada.

## Workspace obligatorio

Cada agente debe trabajar desde la raiz Git de VetLite/LiteCore o desde un
worktree creado para su rama. No se fija una ruta absoluta: los worktrees y los
equipos Windows pueden usar ubicaciones diferentes.

Antes de modificar codigo, un agente debe comprobar:

```powershell
git rev-parse --show-toplevel
git branch --show-current
git status --short
Test-Path backend/src
Test-Path docs/LITECORE_STRATEGY.md
```

Si `git rev-parse` falla, no se inicia trabajo paralelo ni se crea un handoff
como si hubiera una rama valida.

## Formato de reporte entre chats

Desde Hito 26.4C, la forma preferida de trabajo es:

- El chat base crea prompts largos en `docs/prompts/`.
- El usuario o agente coordinador comunica el `task_id`, la rama, el SHA base y
  la ruta del prompt relativa a la raiz Git.
- El chat especializado lee el prompt completo desde archivo.
- El chat especializado crea su reporte en `docs/handoffs/`.
- El chat especializado responde al usuario solo con la ruta del handoff y un
  resumen de una o dos lineas.

Esto evita pegar bloques enormes en el chat, reduce gasto de tokens y deja un
historial auditable dentro del repo.

Los mensajes cortos entre agentes son avisos. El spec versionado, la rama, el
SHA y el handoff dentro de este repositorio son la fuente de verdad. Un handoff
de otro repositorio o sin SHA base no se considera valido para VetLite/LiteCore.

Cuando un chat especializado termine un bloque, debe crear un handoff en
Markdown compacto con este formato:

```md
# Hito X - Nombre corto

## Que hizo
- ...

## Archivos modificados
- ...

## Comandos ejecutados
- ...

## Resultados/pruebas
- ...

## Problemas o dudas
- ...

## Commit sugerido
`tipo(scope): mensaje`
```

La guia detallada para prompts y handoffs vive en:

```text
docs/prompts/README.md
```

## Reglas para evitar conflictos

- Solo un chat a la vez debe ejecutar migraciones Prisma.
- Solo un chat a la vez debe ejecutar `prisma generate`.
- Solo un chat a la vez debe instalar o actualizar dependencias.
- Solo un chat debe levantar la API en `localhost:3000`.
- Cada tarea paralela usa una rama y un worktree propios; no se comparte una
  rama entre worktrees.
- Cada worktree usa puertos y datos locales distintos. No se comparte una base
  mutable entre agentes.
- Si Prisma falla con `EPERM` en Windows, revisar si otro chat o terminal tiene NestJS o Prisma Studio abierto.
- Antes de cerrar un hito, revisar `git status` y confirmar que `.env`, `node_modules`, `dist` y archivos de cache sigan ignorados.

## Comentarios en codigo

El codigo debe ser entendible para aprendizaje, pero sin llenar cada linea con comentarios obvios.

Usar comentarios cuando expliquen:

- Por que se toma una decision.
- Que protege una pieza de seguridad.
- Que contrato reutilizable debe respetarse.
- Que parte puede servir para futuros proyectos.

Evitar comentarios que solo repitan el nombre del codigo, por ejemplo:

```ts
// Crea un usuario
createUser();
```

Preferir comentarios de intencion:

```ts
// Keep the public response shape stable so frontend clients can rely on it.
```

## Estado global actual

- Hito 0: entorno base completado.
- Hito 1: API base completado.
- Hito 2: modelo de datos inicial completado.
- Hito 2.5: base segura reutilizable completado.
- Hito 3: CRUD principal de tutores, mascotas y citas completado.
- Hito 3.5: configuracion central reusable completado.
- Hito 4.1: password hash y usuario demo completado.
- Hito 4.2: login JWT completado.
- Hito 4.3: JWT Guard y proteccion de rutas completado.
- Hito 4.4: roles ADMIN/STAFF completado.
- Hito 4.5: recuperacion/reset de password completado.
- Hito 4.6: logout y revocacion simple de JWT completado.
- Hito 4.7: rate limit / proteccion anti abuso completado.
- Hito 4.8: cierre QA general de Auth completado; Hito 4 cerrado.
- Hito 5: CRUD operativo de servicios, fichas clinicas y recordatorios completado.
- Hito 6: configuracion del negocio completado.
- Hito 7: campos personalizados reutilizables completado.
- Hito 8: historial visible de actividad completado.
- Hito 9: frontend base profesional completado.
- Hito 10: pantallas operativas iniciales completado.
- Hito 10.5: pulido visual profesional completado.
- Hito 10.6: transiciones y microinteracciones UI completado.
- Hito 10.7: ajuste fino de suavidad UI completado.
- Hito 11: agenda visual interna de citas completado.
- Hito 12: configuracion editable del negocio completado.
- Hito 13: campos personalizados en frontend completado como bloque de demo vendible; Hito 13 general sigue en progreso.
- Hito 14: archivos adjuntos y foto principal de mascota completado.
- Hito 15: pantallas operativas complementarias de servicios, fichas clinicas y recordatorios completado.
- Hito 16: historial visible de actividad en frontend completado.
- Hito 17: galeria multimedia reusable completado con Mascotas como primera integracion completa.
- Hito 18: campos personalizados completos en las seis entidades soportadas.
- Hito 19: plantillas estructuradas y documentos PDF reusables completado con receta veterinaria, PDFKit mantenido, imagenes decodificadas con Sharp, metadata y descarga protegida.
- Hito 20.1: QA integral completada con matriz Excel de pruebas manuales.
- Hito 20.2: resiliencia y estados esenciales completado.
- Hito 21: arquitectura operativa reusable y registro tipado de navegacion completados como fundacion.
- Hito 22.1: modelo reusable de consultas completado con `WorkSession`, snapshots historicos de participantes, relaciones preparadas y proteccion de sesiones completadas.
- Hito 22.1.1: `WorkSessionService` completado con snapshot historico minimo, cantidad decimal positiva y checks de integridad.
- Hito 22.2A: inicio directo/desde cita, listado y detalle backend de `WorkSession` completados; suite ampliada a 55 pruebas funcionales y 5 de configuracion segura.
- Hito 22.2B: administracion backend de servicios realizados durante atenciones en curso completada, con permisos por profesional, snapshots server-side y auditoria segura.
- Hito 22.2C: cancelacion terminal y trazable de atenciones en curso completada, con motivo/actor historicos, proteccion PostgreSQL y auditoria segura.
- Hito 22.3A: integridad de cierre clinico completada sin endpoint `complete`; una atencion completada requiere ficha clinica principal de la misma mascota, la ficha queda protegida al cierre y la auditoria sigue sin contenido clinico.
- Hito 22.3B: cierre real de atencion completado con `POST /work-sessions/:id/complete`, creacion/asociacion de ficha clinica principal, cita relacionada marcada como completada cuando corresponde y auditoria segura.
- Hito 22.4: pantalla operativa frontend de Atenciones completada para iniciar atenciones directas o desde citas, gestionar servicios realizados, completar con ficha clinica, cancelar con motivo, ver historial y bloquear acciones en estados terminales.
- Hito 22.4 QA: validacion corta end-to-end completada con login admin, flujos reales de Atenciones, inicio desde Citas, bloqueo terminal visual/API, responsive 390x760, consola sin errores y suite `test:qa` en verde.
- Hito 22.5: administracion base de usuarios/profesionales completada con endpoints `/users`, selector de profesionales activos en Atenciones, pantalla Equipo para ADMIN, auditoria segura y regresion ampliada.
- Hito 22.5B: hardening de administradores completado para impedir auto-desactivacion, auto-cambio de rol y acciones que dejen VetLite sin ADMIN activo; frontend muestra bloqueos/mensajes claros y backend registra bloqueos con auditoria segura.
- Hito 23.0: diseno tecnico de cotizaciones y cotizacion rapida completado en documentacion. Se definio `Quote`/`QuoteItem` como proxima capa comercial reusable, con cotizacion rapida como modo de creacion, snapshots historicos, estados controlados, PDF no tributario propuesto y limites claros frente a inventario, ventas, pagos y caja.
- Hito 23.1: MVP backend y frontend de cotizaciones sin PDF completado. `Quote` y `QuoteItem` existen en Prisma, cotizacion rapida y formal usan la misma entidad, items `SERVICE`/`MANUAL` funcionan con snapshots, totales backend, estados controlados, auditoria segura y pantalla `/quotes`.
- Hito 23.2: PDF no tributario para cotizaciones completado. `POST /quotes/:id/documents` genera PDF desde snapshots de `Quote`/`QuoteItem`, `GET /quotes/:id/documents` lista documentos, descarga protegida reutiliza `/documents/:id/file`, `GeneratedDocument` soporta documentos sin plantilla, `DocumentEntityType.QUOTE` queda agregado, la UI permite generar/listar/descargar desde `/quotes` y la auditoria registra `quote.document_generated` sin contenido sensible. No se toca inventario, ventas, pagos, caja ni SII.
- Hito 24.0: diseno tecnico de productos e inventario completado en documentacion. Se agrego `docs/INVENTORY_MODEL.md` y se definio `Product`, `ProductCategory`, `Supplier` opcional e `InventoryMovement` como base futura. Decision central: `currentStock` puede ser denormalizado, pero solo cambia en una transaccion backend que crea un movimiento; el formulario normal de producto no edita stock. Codigo de barra queda definido como identificador local compatible con lector USB tipo teclado, sin API externa obligatoria. Cotizaciones, PDFs y WorkSessions no mueven stock. No se modifico Prisma, no se crearon migraciones, no se implementaron endpoints ni frontend.
- Hito 24.1: modelo Prisma y backend base de productos e inventario completado. Se agregaron `Product`, `ProductCategory`, `Supplier`, `InventoryMovement`, enums de unidades/movimientos/motivos/origenes, `ActivityLogEntityType.PRODUCT`, migracion SQL con indices unicos parciales para `barcode` e `internalCode` solo en productos activos, endpoints `/products` y `/inventory`, entrada/ajuste transaccional con bloqueo de fila, auditoria segura y regresion automatizada de stock/permisos/duplicados.
- Hito 24.2: frontend operativo de productos e inventario completado. Se agrego ruta `/products` protegida por modulo `inventory`, navegacion, pantalla maestro-detalle de productos, busqueda por nombre/marca/codigo/barcode, formularios de producto sin edicion de `currentStock`, administracion basica de categorias/proveedores, ingreso de stock, ajuste por stock fisico final, historial por producto y soporte MVP de lector USB tipo teclado sin API externa. La UI diferencia ADMIN/STAFF, deshabilita acciones administrativas para STAFF y muestra mensajes claros para duplicados, producto inactivo, producto sin control de stock, permisos y validaciones.
- Hito 24.3: alertas de inventario y QA de cierre completado. Se agrego `GET /inventory/summary` para ADMIN/STAFF con productos activos que controlan stock, bajo stock, sin stock, stock negativo, ultimos movimientos y productos con mas ajustes recientes. Frontend `/products` muestra alertas informativas que navegan a producto/historial sin modificar stock y Dashboard muestra una card simple de inventario. Regresion ampliada a 104 casos funcionales cubriendo resumen, permisos, exclusion de productos sin control de stock y actualizacion tras ingreso/ajuste.
- Hito 25.0: diseno tecnico de conexion entre Consultas/Atenciones, Cotizaciones e Inventario completado en documentacion. Se agrego `docs/OPERATIONAL_LINKS_MODEL.md` y se definio que productos cotizados usan `QuoteItemType.PRODUCT`, `QuoteItem.productId?` futuro y snapshots sin mover stock; productos usados en atenciones deben ir en futura tabla `WorkSessionProduct`, separada de servicios; recomendacion MVP: descontar stock al agregar producto a atencion `IN_PROGRESS` con movimiento idempotente futuro `WORK_SESSION_USE` o equivalente. Ventas/pagos/caja quedan fuera y venta futura movera stock con `SALE_OUT` al confirmar venta, no al pagar.
- Hito 25.1: productos en cotizaciones sin mover stock completado. `QuoteItem` ahora soporta `PRODUCT` con `productId?` y snapshots de nombre, codigo interno, barcode, unidad, precio, cantidad y total; backend acepta solo productos activos, calcula totales, mantiene permisos de cotizaciones, genera PDF no tributario desde snapshots y registra auditoria segura con IDs/tipos/cantidades/flags sin snapshots completos. Frontend `/quotes` permite agregar productos, buscarlos por nombre/codigo/barcode y muestra unidad, precio y stock como informacion. Crear, editar, enviar, aceptar, rechazar, cancelar o generar PDF no crea `InventoryMovement` ni modifica `Product.currentStock`. Regresion ampliada a 110 casos funcionales.
- Hito 25.2: productos usados en atenciones con movimiento de inventario completado. `WorkSessionProduct` queda separado de `WorkSessionService`, guarda snapshots de producto, cantidad, precio y usuarios de creacion/correccion/anulacion; `InventoryMovementType.WORK_SESSION_USE` y `WORK_SESSION_USE_VOID` descuentan/reversan stock con `sourceType=WORK_SESSION`. Endpoints `GET/POST/PATCH/DELETE /work-sessions/:id/products` permiten listar, agregar, corregir y anular solo en atenciones `IN_PROGRESS`; `ADMIN` gestiona cualquiera y `STAFF` solo asignadas. Productos sin control de stock se registran sin movimiento. Auditoria segura y regresion `WSP-001` a `WSP-010` cubren stock, permisos, terminales, historial y resumen de inventario.
- Hito 25.3: QA de conexion operacional Consultas/Cotizaciones/Inventario completado. Se valido que crear/editar/transicionar cotizaciones y generar PDF no modifica stock ni crea movimientos; productos usados en atenciones con stock descuentan/reversan con `WORK_SESSION_USE` y `WORK_SESSION_USE_VOID`; productos sin control se registran sin movimiento; servicios realizados y productos usados siguen separados; terminales bloquean mutaciones; `sourceType=WORK_SESSION` y `sourceId=WorkSessionProduct.id` aparecen en historial/resumen; permisos ADMIN/STAFF asignado/no asignado y auditoria segura quedaron cubiertos por regresion `120/120`, config safety `5/5`, `test:qa` completo y QA navegador basico. Frontend todavia no expone UI para productos usados en atencion; se valido por API.
- Hito 25.4: UI de productos usados en Atenciones completada. `/work-sessions` ahora muestra `Productos usados` como seccion distinta de servicios, lista snapshots historicos, estado activo/anulado y movimiento inicial, permite buscar productos activos por nombre/codigo/barcode, ver stock/unidad/control de stock, agregar, corregir cantidad y anular en atenciones `IN_PROGRESS`. Terminales y lineas anuladas quedan bloqueadas visualmente; errores `403` usan mensaje claro de profesional asignado o ADMIN. Las mutaciones refrescan Atenciones, productos, resumen e historial de inventario relacionado.
- Hito 26.0: diseno tecnico de Ventas, Pagos y Caja completado en documentacion. Se agrego `docs/SALES_PAYMENTS_CASH_MODEL.md` y se definio `Sale`, `SaleItem`, `Payment`, `CashSession`, `CashMovement`, metodos `CASH`/`CARD`/`BANK_TRANSFER`/`OTHER`, estados, flujos MVP, endpoints y pantallas futuras. Decision central: venta directa confirmada descuenta stock con `SALE_OUT`; venta pendiente no descuenta ni reserva; venta desde atencion no vuelve a descontar productos ya movidos por `WorkSessionProduct`; pagos/abonos/caja no modifican inventario. Comprobantes iniciales quedan como internos/no tributarios. No se modifico Prisma, no se crearon migraciones, no se implementaron endpoints ni frontend.
- Hito 26.1: backend base de ventas sin pagos/caja completado. Se agregaron `Sale`, `SaleItem`, enums de venta, `BusinessSettings.salesModuleEnabled`, modulo `/sales`, conversion desde cotizacion aceptada y atencion completada, confirmacion con `SALE_OUT`, anulacion con `SALE_VOID`, bloqueo de stock insuficiente, permisos ADMIN/STAFF, auditoria segura y regresion `SAL-001` a `SAL-011`. Pagos, caja, comprobantes tributarios, SII, pasarelas y frontend quedan fuera.
- Hito 26.2: estrategia LiteCore y preset VetLite completada en documentacion. Se agrego `docs/LITECORE_STRATEGY.md` y se definio que LiteCore pasa a ser la base reusable multi-rubro, mientras VetLite queda como primer preset vertical `VET`. Se documento mapa Core vs Vertical, naming recomendado (`Tutor -> Customer`, `Pet -> Subject`, `Appointment -> Booking`, `ClinicalRecord -> SubjectRecord`), preset VetLite, presets futuros, limites fuera de alcance, impactos de migracion y secuencia propuesta 26.3 a 26.6. No se modifico Prisma, no se crearon migraciones, no se cambio backend/frontend funcional y no se hizo commit.
- Hito 26.3: plan tecnico de migracion LiteCore completado en documentacion. Se agrego `docs/LITECORE_MIGRATION_PLAN.md` y se definio la matriz de renombres, impacto Prisma/enums/backend/frontend, estrategia de rutas API, preset/config, QA, riesgos, hitos 26.4A a 26.5 y criterios de exito. No se modifico Prisma, no se crearon migraciones, no se cambio backend/frontend funcional, no se instalaron dependencias, no se ejecutaron servidores y no se hizo commit.
- Hito 26.4A: preset VET y registry de labels/navegacion completado. Se agrego preset versionado `VET` en backend y frontend, `GET /business-settings` conserva `labels` historicos y agrega `presetId`/`resolvedLabels` derivados, `useBusinessLabels` mantiene compatibilidad con pantallas actuales y `navigation-registry.ts` usa ids internos futuros `customers`, `subjects`, `bookings` y `subject-records` con rutas actuales. No se modifico Prisma, no se crearon migraciones, no se renombraron tablas, rutas API, DTOs, modulos backend principales ni paginas.
- Hito 26.4B: alias backend `Customer` completado. Se agrego modulo `customers` y endpoints `/customers` como alias compatible sobre `TutorsService`, manteniendo `/tutors`, tabla fisica `Tutor`, validaciones, JWT/RBAC, auditoria, ActivityLog, seeds y frontend sin cambios. No se modifico Prisma, no se crearon migraciones y no se hizo commit.
- Hito 26.4C: alias backend `Subject` completado. Se agrego modulo `subjects` y endpoints `/subjects` como alias compatible sobre `PetsService`, manteniendo `/pets`, tabla fisica `Pet`, validaciones, JWT/RBAC, auditoria, ActivityLog, seeds y frontend sin cambios. `customerId` se acepta como alias temporal de `tutorId` y se rechaza si ambos vienen distintos. No se modifico Prisma, no se crearon migraciones y no se hizo commit.
- Hito 26.4D: alias backend `Booking` completado. Se agrego modulo `bookings` y endpoints `/bookings` como alias compatible sobre `AppointmentsService`, manteniendo `/appointments`, tabla fisica `Appointment`, validaciones, JWT/RBAC, auditoria, ActivityLog, reglas de conflicto horario, seeds y frontend sin cambios. `subjectId` se acepta como alias temporal de `petId` y se rechaza si ambos vienen distintos. No se modifico Prisma, no se crearon migraciones y no se hizo commit.
- Hito 26.4E: alias backend `SubjectRecord` completado. Se agrego modulo `subject-records` y endpoints `/subject-records` como alias compatible sobre `ClinicalRecordsService`, manteniendo `/clinical-records`, tabla fisica `ClinicalRecord`, validaciones, JWT/RBAC, auditoria, ActivityLog, contenido clinico sensible y bloqueos de WorkSession terminal. `subjectId` se acepta como alias temporal de `petId` y se rechaza si ambos vienen distintos. No se modifico Prisma, no se crearon migraciones y no se hizo commit.
- Hito 26.5A: aliases frontend LiteCore completados en `vetlite-api.ts`. Se agregaron tipos `Customer`, `Subject`, `Booking` y `SubjectRecord`, funciones y objetos `customersApi`, `subjectsApi`, `bookingsApi` y `subjectRecordsApi` contra `/customers`, `/subjects`, `/bookings` y `/subject-records`, manteniendo wrappers legacy y pantallas/rutas visibles VetLite sin cambios. No se modifico backend, Prisma ni migraciones.
- Hito 26.5B: `TutorsPage.tsx` usa internamente `customersApi` y tipo `Customer` para listar, crear, editar y eliminar contra `/customers`, manteniendo la ruta `/tutors`, labels VetLite, formularios, custom fields, historial visible y query keys `['tutors']`. No se modifico backend, Prisma ni migraciones.
- Hito 26.5C: `PetsPage.tsx` usa internamente `subjectsApi` y tipo `Subject` para listar, crear, editar y eliminar contra `/subjects`, manteniendo la ruta `/pets`, labels VetLite, formularios con `tutorId` compatible, selector de tutores, custom fields, adjuntos, historial visible y query keys `['pets']`. No se modifico backend, Prisma ni migraciones.
- Hito 26.5D: `AppointmentsPage.tsx` usa internamente `bookingsApi` y tipo `Booking` para listar, crear, editar y eliminar contra `/bookings`; drag/drop y resize del calendario tambien actualizan por el alias. Se mantiene la ruta `/appointments`, labels VetLite, formularios con `petId` compatible, custom fields, historial visible, inicio de atencion desde cita y query keys `['appointments']`. No se modifico backend, Prisma ni migraciones.
- Hito 26.5E: `ClinicalRecordsPage.tsx` usa internamente `subjectRecordsApi` y tipo `SubjectRecord` para listar, crear, editar y eliminar contra `/subject-records`, manteniendo la ruta `/clinical-records`, labels VetLite, formularios con `petId` compatible, relaciones visibles con Mascotas, custom fields, historial visible y query keys `['clinical-records']`. No se modifico backend, Prisma ni migraciones.
- Hito 26.5G: QA runtime de aliases LiteCore completado con Docker/PostgreSQL real local. `db:check` y `prisma migrate status` OK; backend/frontend lint/build OK; `test:regression` `135/135`; `test:qa` OK con config safety `5/5`; QA HTTP alias/legacy con Auth/rate limit/Swagger activos OK; QA navegador en Tutores, Mascotas, Citas y Fichas clinicas OK en desktop y `390x760`, sin errores de consola ni overflow global. Datos/usuarios temporales eliminados y servidores temporales apagados.
- Hito 26.6A: diagnostico de enums transversales LiteCore completado en `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`. Se mapearon `TUTOR/PET/APPOINTMENT/CLINICAL_RECORD` hacia `CUSTOMER/SUBJECT/BOOKING/SUBJECT_RECORD` en Prisma, tablas polimorficas, backend, frontend, seed, regression, eventos, errores y docs. Decision: no migrar por reemplazo directo; agregar aliases, aceptar legacy+nuevo, backfill controlado y retirar legacy en hito posterior. No se modifico Prisma ni codigo funcional.
- Hito 26.6B: aliases de enums backend LiteCore completado. `CustomFieldEntityType`, `AttachmentEntityType`, `ActivityLogEntityType` y `DocumentEntityType` agregan `CUSTOMER/SUBJECT/BOOKING/SUBJECT_RECORD` sin retirar legacy; migracion `add_litecore_enum_aliases` solo usa `ALTER TYPE ... ADD VALUE`; backend acepta legacy+nuevo en custom fields, attachments, activity logs y documents; regression `138/138`, `test:qa` OK y frontend lint/build OK. No hubo backfill, cambios frontend, labels visibles ni renombres fisicos.
- Hito 26.6C: frontend custom fields usando entity types LiteCore completado. `custom-fields-ui.tsx` crea definiciones nuevas de entidades principales con `CUSTOMER/SUBJECT/BOOKING/SUBJECT_RECORD`, mientras Tutores, Mascotas, Citas y Fichas clinicas leen valores con pares LiteCore+legacy y guardan por `definition.entityType` para no ocultar datos anteriores al backfill. `SERVICE` y `REMINDER` siguen igual. Frontend lint/build OK, backend lint/build/db:check OK, regression `138/138`, `test:qa` OK y QA navegador confirmo `SUBJECT`, `CUSTOMER`, persistencia, labels VetLite, responsive `390x760` sin overflow y consola sin errores.
- Hito 26.6D: frontend adjuntos y activity timeline usando entity types LiteCore completado. `ActivityTimeline` de Tutores/Mascotas/Citas/Fichas clinicas usa `CUSTOMER/SUBJECT/BOOKING/SUBJECT_RECORD`; `AttachmentGallery` de Mascotas usa `SUBJECT`; backend mantiene lectura dual `PET/SUBJECT` para galeria, `PetResponse.primaryPhoto` y bloqueo de borrado de mascota. No hubo Prisma, migraciones, documentos/PDF, backfill, labels visibles ni rutas visibles.
- Hito 26.6E: documentos/PDF usando entity types LiteCore completado. `DocumentsPage.tsx` lista recetas por `SUBJECT`, genera nuevas recetas con `SUBJECT` y usa `SUBJECT_RECORD` para ficha clinica asociada; `GeneratePrescriptionInput` acepta legacy+nuevo; backend mantiene listado compatible `PET/SUBJECT` y actividad nueva `SUBJECT/SUBJECT_RECORD`. No hubo Prisma, migraciones, backfill, reescritura de snapshots, ventas, pagos, caja ni cambios de labels visibles.
- Hito 26.6F: preflight de backfill de enums LiteCore completado. Se agrego `docs/LITECORE_ENUM_BACKFILL_PREFLIGHT.md` y el script read-only `backend/scripts/litecore-enum-backfill-preflight.ts` con comando `npm.cmd run preflight:litecore-enum-backfill`. Resultado local: 1 legacy en `CustomFieldDefinition`, 1 en `CustomFieldValue`, 0 en `Attachment`, 0 en `GeneratedDocument` y 152 en `ActivityLog`, sin colisiones bloqueantes detectadas para custom fields.
- Hito 26.6G: backfill controlado de enums LiteCore completado. Se agrego `backend/scripts/litecore-enum-backfill.ts` y el comando `npm.cmd run backfill:litecore-enum`; dry-run limpio, apply transaccional y postflight con 0 legacy en columnas migradas. Se migraron 1 `CustomFieldDefinition`, 1 `CustomFieldValue` y 152 `ActivityLog.entityType`; no se tocaron snapshots, acciones historicas, metadata ni `SystemEvent`.
- Hito 26.6H: QA runtime post-backfill LiteCore completado. Preflight sigue con 0 legacy en columnas migradas; backend db/prisma/lint/build/regression `138/138`/`test:qa` OK; frontend lint/build OK; QA HTTP aliases y rutas legacy OK con token ADMIN; QA navegador en Dashboard, Tutores, Mascotas, Citas, Fichas clinicas, Configuracion, Campos personalizados y Documentos OK, labels VetLite conservados, responsive `390x760` sin overflow y consola sin errores. No se ejecuto backfill apply ni se modifico codigo/Prisma/migraciones/.env.
- Hito 26.7: frontend MVP de ventas completado. `/sales` lista, filtra, resume y muestra detalle de ventas internas; crea venta directa con items `PRODUCT`, `SERVICE` y `MANUAL`; confirma/cancela/anula segun estado y rol; integra `Crear venta` desde cotizaciones `ACCEPTED` y atenciones `COMPLETED`; muestra que `DRAFT/PENDING` no mueven stock; delega `SALE_OUT`/`SALE_VOID` al backend; agrega casos QA `H26.7-001` a `H26.7-012` en `docs/VetLite_QA_Test_Cases.xlsx`. No hubo Prisma, migraciones, pagos, caja, documentos tributarios, SII, pasarelas ni commit.
- Hito 26.8: backend base de pagos internos completado. Se agrego `Payment`, `PaymentMethod` (`CASH`, `CARD`, `BANK_TRANSFER`, `OTHER`), endpoints `GET/POST /sales/:id/payments` y `POST /payments/:id/void`, resumen financiero en ventas (`paidCents`, `balanceCents`, `paymentCount`, `hasVoidedPayments`), bloqueo de sobrepago, pagos solo en ventas `PENDING`/`CONFIRMED`, anulacion `ADMIN`, auditoria segura `payment.created`/`payment.voided` sin referencia/notas completas ni datos de tarjeta, regresion `PAY-001` a `PAY-009` y QA Excel `H26.8-001` a `H26.8-008`. No hubo frontend de pagos, caja diaria, pasarelas, boletas/facturas, SII ni commit.
- Hito 26.9: frontend de pagos en ventas completado. `/sales` muestra pagado, saldo pendiente, cantidad de pagos y pagos anulados; lista pagos por fecha/metodo/monto/referencia acotada/estado; registra pago total o abono en ventas `PENDING`/`CONFIRMED`; anula pagos activos como `ADMIN`; muestra mensajes claros para sobrepago, estado no permitido, permisos y datos de tarjeta prohibidos; advierte que no procesa tarjetas ni emite documento tributario; QA Excel agrega casos `H26.9-001` a `H26.9-008`. No hubo Prisma, migraciones, caja diaria, pasarelas, tarjetas reales, boletas/facturas, SII ni commit.
- Hito 26.10: diseno tecnico de caja diaria completado en documentacion. Se agrego `docs/CASH_REGISTER_MODEL.md` y se definio `CashSession`, `CashMovement`, una caja abierta por negocio en MVP, `CASH` como unico metodo que afecta efectivo fisico, metodos no efectivo reportados por metodo, bloqueo de pagos sin caja abierta, cierre terminal con diferencia, anulaciones futuras y auditoria segura. QA Excel agrega casos `H26.10-001` a `H26.10-009`. No hubo Prisma, migraciones, backend funcional, frontend funcional ni commit.
- Hito 26.11: backend MVP de caja diaria completado. Se agregaron `CashSession`, `CashMovement`, `Payment.cashSessionId?`, enums de caja, `ActivityLogEntityType.CASH_SESSION`, migracion Prisma y migracion SQL manual con indice unico parcial PostgreSQL para una sola caja `OPEN`. Nuevo modulo `cash-sessions` expone caja actual/listado/detalle/apertura/cierre/movimientos/reporte y `cash-movements/:id/void`; pagos exigen caja abierta con `CASH_SESSION_REQUIRED`, quedan asociados a `cashSessionId`, solo `CASH` suma efectivo esperado, cierre guarda esperado/contado/diferencia y caja cerrada bloquea movimientos/anulaciones de movimientos/anulacion de pagos vinculados. Auditoria segura implementada para caja, movimientos y asociacion de pagos; regression agrega casos `CASH-*` y QA Excel agrega `H26.11-001` a `H26.11-010`. No hubo frontend de caja, pasarelas, SII, boletas/facturas, multi-caja ni commit.
- Hito 26.12: frontend de caja diaria completado. `/cash-register` permite consultar caja actual, abrir caja como `ADMIN`, registrar/anular movimientos administrativos, cerrar con efectivo contado y nota obligatoria si hay diferencia, ver reporte con pagos por metodo/efectivo esperado y revisar historial corto. `STAFF` queda en consulta con mensajes claros. Navegacion agrega `Caja` bajo modulo `sales`; cliente API frontend agrega tipos/funciones de caja y `resource-utils` cubre mensajes de error de caja. QA Excel agrega `H26.12-001` a `H26.12-009`. No hubo Prisma, migraciones, pasarelas, SII, documentos tributarios, multi-caja ni rol `CASHIER`.
- Hito 26.13: QA global del flujo comercial completado. Se valido de punta a punta productos/inventario, cotizaciones, ventas, pagos, caja diaria, atenciones con productos, permisos, auditoria/privacidad y frontend responsive. Base automatizada OK: Prisma validate/migrate status, backend/frontend lint/build, `db:check`, `test:regression` `162/162` y `test:qa` con config safety `5/5`. QA HTTP confirmo que cotizaciones/PDF no mueven stock ni exponen datos sensibles, ventas `PENDING` no descuentan, confirmacion crea `SALE_OUT`, pagos quedan asociados a caja abierta, caja cerrada bloquea mutaciones, atencion con producto crea `WORK_SESSION_USE` y venta desde atencion no duplica stock. QA navegador en Dashboard, Productos, Cotizaciones, Ventas, Caja y Atenciones paso en desktop y `390x760`, sin alertas, errores de consola ni overflow. Se corrigio solo `backend/tsconfig.build.json` para desactivar `incremental` en build de distribucion y evitar `dist` stale despues de limpiar output.
- Hito 27.0: diseno tecnico de usuarios, roles y permisos finos completado en `docs/ROLE_PERMISSION_MODEL.md`. Se documento estado actual de `ADMIN/STAFF`, guards, endpoints protegidos, permisos por accion futuros, roles base, presets por rubro, matriz por modulo, auditoria/privacidad y plan incremental 27.1 a 27.3. No se modifico Prisma, backend funcional ni frontend funcional.
- Hito 27.1: backend registry de permisos finos completado. Se agrego `backend/src/auth/permissions/` con permisos canonicos, mapeo `ADMIN/STAFF` y helpers reutilizables; `@Roles(...)` y `RolesGuard` siguen intactos. La regression suite valida permisos criticos y que el mapeo solo use permisos canonicos. No hubo Prisma, migraciones, roles nuevos ni frontend funcional.
- Hito 27.2: matriz read-only de roles y permisos en Equipo completada. Se agrego `GET /users/role-permissions` protegido por `ADMIN`, metadata segura de presentacion por permiso canonico, cliente API frontend y seccion compacta en `/users` con tarjetas `ADMIN/STAFF` y tabla agrupada por modulo. `STAFF` recibe `403 AUTH_ROLE_DENIED`. No hubo Prisma, migraciones, roles nuevos, editor de permisos ni cambios en `UserRole`.
- Hito 27.3: QA integral de permisos completada. Se valido registry, endpoint read-only, acciones sensibles/operativas `ADMIN/STAFF`, auditoria segura y UI Equipo en desktop/mobile; se agregaron casos Excel `H27.3-001` a `H27.3-006` y se corrigio el bloqueo frontend de `/users` para `STAFF` por URL directa.
- Hito 28.0: diseno tecnico de notificaciones y automatizaciones completado en `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`. Se definio MVP in-app, reglas idempotentes, taxonomia de severidad/categorias, canales futuros, privacidad, modelos propuestos y plan 28.1 a 28.4. No hubo Prisma, migraciones ni cambios funcionales.
- Hito 28.1: backend MVP de notificaciones internas completado. Se agrego modelo Prisma `Notification`, enums cerrados, API protegida `/notifications`, servicio interno reusable con dedupeKey, metadata segura, auditoria `notification.created/read/dismissed` y regresion `NOTIF-001` a `NOTIF-006`. No hubo frontend, canales externos, jobs ni reglas automaticas.
- Hito 28.2: frontend centro de notificaciones completado. Se agrego cliente API tipado, campana con contador `UNREAD`, panel responsive con filtros por estado/categoria/severidad, acciones para marcar como leida y descartar, y listado seguro sin metadata completa ni `dedupeKey`. No hubo backend, reglas automaticas ni canales externos.
- Hito 28.3: reglas automaticas iniciales completadas como servicio backend interno. Cubre inventario bajo/sin stock, recordatorio vencido, cita proxima `SCHEDULED` sin confirmar y venta `PENDING` antigua, usando `createOrUpdateByDedupeKey`, destinatario `ADMIN`, metadata segura y auditoria `notification_rules.synced`; no agrega endpoint, scheduler persistente, canales externos ni frontend.
- Hito 28.4: QA integral de notificaciones completada. Base automatizada verde (`181/181` y config safety `5/5`), QA HTTP de permisos/visibilidad/filtros/acciones/privacidad OK, auditoria segura y QA navegador desktop/mobile `390x760` del centro in-app sin errores de consola ni overflow. No hubo fixes funcionales ni funcionalidades nuevas.
- Hito 29.0: diseno tecnico de reportes y dashboard operativo completado en
  `docs/REPORTS_DASHBOARD_MODEL.md`. No hubo Prisma, migraciones, backend
  funcional ni frontend funcional.
- Hito 29.1: backend MVP read-only `GET /reports/dashboard` completado con
  modulo `reports`, rango diario UTC, vista completa `ADMIN`, variante acotada
  `STAFF`, regresion `RPT-001` a `RPT-007`, sin frontend, exportaciones,
  Prisma ni migraciones.
- Hito 29.2: frontend dashboard operativo completado. `/` consume
  `GET /reports/dashboard`, muestra caja, ventas/pagos, inventario,
  operaciones y notificaciones con estados de carga/error/vacio, reintento y
  responsive `390x760`, sin recalcular diferencias ni exponer datos
  enmascarados por rol.
- Hito 30.0: diagnostico tecnico de privacidad y datos personales completado en
  `docs/PRIVACY_DATA_PROTECTION_MODEL.md`, con inventario, riesgos,
  minimizacion, auditoria, derechos de titulares, bloqueo/anonimizacion,
  retencion, proveedores, politica configurable y plan MVP 30.1 a 30.7. No se
  modifico Prisma, backend/frontend funcional, permisos ni `.env`.
- Hito 30.1: catalogo tecnico de finalidades de datos personales completado en
  `docs/PRIVACY_DATA_CATALOG.md`, con matriz por entidad/campo, reglas de
  minimizacion, exportacion futura, bloqueo/anonimizacion, validacion legal,
  campos fuera de logs/reportes y checklist para nuevas features. QA Excel
  agrega hoja `Hito 30 Privacidad`. No se modifico Prisma, backend/frontend
  funcional, permisos ni `.env`.
- Hito 30.2: configuracion de privacidad por negocio completada. Agrega
  `BusinessSettings.privacySettings` como JSON no secreto, validaciones backend,
  defaults en seed, seccion Privacidad en `/settings`, permisos `ADMIN` para
  guardar, vista bloqueada para `STAFF`, aviso `Texto sujeto a validacion
  legal`, auditoria `business_settings.privacy_updated` con metadata minima y
  casos QA `H30.2-001` a `H30.2-006`.
- Hito 30.3A: backend base de solicitudes de titulares completado. Agrega
  `PrivacyRequest`, `/privacy-requests` ADMIN-only, filtros, reglas de estados,
  resolucion interna derivada y auditoria segura sin textos/contactos
  completos. No implementa exportacion, bloqueo, supresion, anonimizacion,
  portal publico ni emails.
- Hito 30.3B: frontend de solicitudes de titulares completado. Agrega
  `/privacy-requests`, navegacion `Privacidad` solo para `ADMIN`, bloqueo UI
  para `STAFF`, filtros, creacion, detalle, actualizacion de estado/notas/
  vencimiento/resumen, exigencia de resumen al completar o rechazar y bloqueo
  visual de cambios de estado terminales. Mantiene aviso de validacion legal y
  no implementa exportacion, bloqueo, supresion, anonimizacion, portal publico
  ni emails.
- Hito 30.4A: backend de exportacion JSON de datos personales completado.
  Agrega `GET /privacy-requests/:id/export` protegido por `ADMIN`, exige
  `customerId`, devuelve paquete versionado con cliente/titular, sujetos,
  citas, fichas, recordatorios, atenciones, cotizaciones, ventas, pagos,
  metadata de documentos/adjuntos y solicitudes previas del cliente. La
  exportacion omite credenciales, hashes, localizadores internos de archivos,
  binarios, snapshots de documentos, metadata cruda de auditoria y valores
  personalizados sin clasificacion. Auditoria
  `privacy_request.export_generated` queda con IDs, actor, `requestId` y
  conteos, sin datos personales completos. No hubo frontend, CSV, Excel, PDF,
  archivo persistente, email, portal publico, bloqueo, supresion ni
  anonimizacion.
- Hito 30.4B: frontend de exportacion JSON de datos personales completado.
  `/privacy-requests` agrega accion ADMIN `Descargar exportacion JSON`, usa
  JWT contra el endpoint real, genera archivo
  `privacy-request-<id>-export.json`, exige cliente vinculado, muestra bloqueo
  claro si falta `customerId` y mantiene advertencias de revision/validacion
  legal. No muestra el JSON completo, no lo guarda en `localStorage`, no lo
  imprime en consola y no implementa Excel, PDF, email, portal publico,
  bloqueo, supresion ni anonimizacion.
- Hito 30.5A: backend MVP de bloqueo operativo y anonimizacion MVP del
  registro maestro completado. `Tutor` agrega `TutorPrivacyStatus` y campos de
  trazabilidad, `/privacy-requests/:id/block-customer` y
  `/privacy-requests/:id/anonymize-customer` quedan protegidos por `ADMIN`,
  actuan en transaccion, derivan actor desde JWT y auditan metadata minima sin
  PII completa. No borra ventas, pagos, caja, cotizaciones, atenciones,
  documentos, adjuntos, auditoria ni snapshots; historicos y snapshots pueden
  conservarse por trazabilidad y requiere validacion legal.
- Hito 30.5B: frontend MVP de bloqueo y anonimizacion completado. En
  `/privacy-requests`, ADMIN puede ejecutar `Bloquear cliente` y
  `Anonimizar cliente` contra los endpoints reales con confirmacion explicita,
  carga, exito/error, bloqueo sin `customerId`, estado de privacidad visible si
  esta disponible e invalidacion de caches de solicitudes/clientes/tutores. No
  agrega enforcement transversal, portal publico, emails, borrado fisico ni
  promesas legales.
- Hito 30.6: QA integral de privacidad completado. Pasan Prisma
  validate/migrate status, backend lint/build/db:check/regression/test:qa,
  frontend lint/build, regression `216/216` y config safety `5/5`. QA API real
  valida settings, solicitudes, exportacion limpia, `403` STAFF, bloqueo,
  anonimizacion y preservacion de sujeto/cita/ficha. QA UI valida
  `/privacy-requests` ADMIN, creacion por UI, bloqueo STAFF, responsive
  `390x760` y consola sin errores. Excel QA agrega casos H30.5A/H30.5B/H30.6.
- Hito 31.0: QA global de cierre MVP base completado. Pasan Prisma
  validate/migrate status, backend lint/build/db:check/regression/test:qa,
  frontend lint/build, regression `216/216` y config safety `5/5`. QA API real
  valida Auth, roles, operacion base, comercial, plataforma reusable,
  privacidad, logout y ausencia de campos internos en adjuntos/documentos/
  exportacion. QA navegador valida Dashboard, Tutores, Mascotas, Citas,
  Atenciones, Productos, Ventas, Caja y Privacidad en desktop, mas responsive
  `390x760` en Dashboard y Productos, sin errores de consola ni overflow
  horizontal global. No hubo features nuevas ni cambios Prisma.
- Hito 31.1: documento final de alcance y backlog priorizado completado en
  `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`. Define alcance incluido, flujos demo,
  QA manual recomendado, fuera de alcance, backlog P0/P1/P2/P3, riesgos y
  criterio de cierre del MVP base sin tocar codigo.
- Hito 32.0: sincronizacion documental LiteCore completada. El MVP incluye
  ventas frontend, pagos/caja internos, dashboard read-only, notificaciones
  in-app y privacidad MVP; las reglas de notificacion aun no tienen scheduler
  persistente y la instancia actual es de un negocio, no multiempresa.
- Hito 32.1: CSS frontend modularizado sin rediseno. `frontend/src/styles.css`
  queda como unico indice hacia 12 modulos numerados en `frontend/src/styles/`;
  el contenido original se preservo byte por byte y lint/build pasan.
- Hito 32.2: QA aislada de datos demo/manuales completada. `test:qa` crea una
  base local temporal `litecore_qa_*`, aplica migraciones reales, ejecuta
  backend/frontend/Prisma/regresion/config safety y la elimina en `finally`.
  La URL se limita a loopback, el nombre destructible se genera internamente y
  `test:regression` queda bloqueado fuera del runner verificable. Dos pasadas
  consecutivas dieron `216/216` y `5/5`; fallo controlado y exito dejaron cero
  bases QA y la huella logica demo no cambio.
- Hito 32.3: stack backend actualizado coordinadamente a Nest 11.1.28, Config
  4.0.4, Swagger 11.4.5, JWT 11.0.2 y Passport 11.0.5, con Express 5.2.1 y
  Multer 2.2.0. No se cambiaron rutas, payloads ni parser de queries; solo se
  adapto el tipo de `expiresIn` de JWT. Audit de produccion paso de 12 a 0,
  `test:qa` dio `216/216` y `5/5`, smoke HTTP `15/15` y QA navegador verde.
