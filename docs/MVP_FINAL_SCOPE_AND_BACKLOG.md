# MVP Final Scope and Backlog

## 1. Resumen ejecutivo

LiteCore es la base reusable del producto: autenticacion, usuarios,
configuracion, permisos base, campos personalizados, adjuntos, auditoria,
actividad visible, documentos, operaciones, inventario, cotizaciones, ventas,
pagos, caja, dashboard, notificaciones y privacidad operativa.

VetLite es el primer preset vertical sobre esa base. Mantiene lenguaje visible
veterinario como Tutor, Mascota, Cita, Atencion y Ficha clinica, mientras la
arquitectura ya prepara conceptos LiteCore como Customer, Subject, Booking y
SubjectRecord.

El MVP base esta cerrable para demo local y portafolio. No es todavia un
despliegue productivo final: antes de produccion faltan revision legal,
deploy, backups, monitoring, storage externo, hardening de sesiones y otras
decisiones operativas.

## 2. Alcance incluido

### Plataforma y seguridad

- Estado: implementado y validado en QA global.
- Rutas/pantallas principales: `/login`, `/auth/login`, `/auth/logout`,
  `/auth/password-reset/*`, `/users`, `/users/role-permissions`.
- Observaciones: JWT con revocacion simple, password hash Argon2, recuperacion
  de password, rate limit en Auth, roles `ADMIN`/`STAFF`, matriz read-only de
  permisos y hardening para no dejar el sistema sin administrador activo. Los
  permisos finos existen como registry, pero los guards siguen usando
  `ADMIN`/`STAFF` como contrato MVP.

### Configuracion y presets

- Estado: implementado.
- Rutas/pantallas principales: `/settings`, `/business-settings`.
- Observaciones: configuracion del negocio separada de `.env`, labels visibles,
  flags de modulos, branding basico, moneda, zona horaria y preset VET
  derivado. La UI sigue mostrando lenguaje VetLite.

### Clientes, sujetos y agenda

- Estado: implementado.
- Rutas/pantallas principales: `/tutors`, `/customers`, `/pets`, `/subjects`,
  `/appointments`, `/bookings`.
- Observaciones: CRUD operativo de tutores/clientes, mascotas/sujetos y citas.
  La agenda usa calendario visual. Los aliases LiteCore conviven con rutas
  legacy para conservar compatibilidad.

### Atenciones

- Estado: implementado.
- Rutas/pantallas principales: `/work-sessions`, `/work-sessions/:id/*`.
- Observaciones: inicio directo o desde cita, servicios realizados, productos
  usados, cancelacion terminal con motivo, cierre con ficha clinica principal,
  permisos por profesional asignado y auditoria segura.

### Servicios, fichas y recordatorios

- Estado: implementado.
- Rutas/pantallas principales: `/services`, `/clinical-records`,
  `/subject-records`, `/reminders`.
- Observaciones: servicios agendables/vendibles, fichas clinicas con trato de
  contenido sensible, recordatorios operativos y relaciones con citas,
  mascotas y atenciones cuando corresponde.

### Campos personalizados

- Estado: implementado.
- Rutas/pantallas principales: `/custom-fields`,
  `/custom-fields/definitions`, `/custom-fields/values/:entityType/:entityId`.
- Observaciones: entidades principales soportadas, tipos cerrados, lectura
  dual LiteCore/legacy y edicion visual en pantallas operativas. Falta
  clasificacion de sensibilidad por campo antes de exportaciones avanzadas.

### Adjuntos y documentos

- Estado: implementado.
- Rutas/pantallas principales: `/documents`, `/attachments`,
  `/attachments/:id/file`, `/documents/:id/file`.
- Observaciones: galeria multimedia reusable, foto principal de mascota,
  descarga protegida, plantillas/documentos generados y PDFs no tributarios de
  receta/cotizacion. Los archivos se guardan localmente para MVP.

### Inventario

- Estado: implementado.
- Rutas/pantallas principales: `/products`, `/products`, `/inventory`,
  `/inventory/summary`.
- Observaciones: productos, categorias, proveedores, stock protegido por
  movimientos, ingreso/ajuste, lector de barcode tipo teclado y alertas de
  bajo/sin stock. El formulario normal no edita `currentStock`.

### Cotizaciones

- Estado: implementado.
- Rutas/pantallas principales: `/quotes`, `/quotes/:id/documents`.
- Observaciones: cotizacion formal y rapida sobre la misma entidad, items de
  servicio/producto/manual, snapshots historicos, estados controlados y PDF no
  tributario. Cotizar o generar PDF no mueve stock ni registra pago.

### Ventas, pagos y caja

- Estado: implementado para MVP interno.
- Rutas/pantallas principales: `/sales`, `/sales/:id/payments`,
  `/payments/:id/void`, `/cash-register`, `/cash-sessions`.
- Observaciones: ventas directas, desde cotizacion o desde atencion; pagos y
  abonos internos; caja diaria con apertura, cierre, movimientos y reporte.
  No hay pasarela de pago, tarjeta real, boleta, factura ni SII.

### Dashboard y notificaciones

- Estado: implementado.
- Rutas/pantallas principales: `/`, `/reports/dashboard`, `/notifications`.
- Observaciones: dashboard operativo diario, vista acotada por rol, centro
  in-app de notificaciones, filtros y reglas automaticas iniciales para stock,
  recordatorios, citas y ventas pendientes. No hay email, WhatsApp ni SMS.

### Privacidad

- Estado: implementado como MVP operativo.
- Rutas/pantallas principales: `/settings`, `/privacy-requests`,
  `/privacy-requests/:id/export`,
  `/privacy-requests/:id/block-customer`,
  `/privacy-requests/:id/anonymize-customer`.
- Observaciones: configuracion de privacidad, solicitudes internas,
  exportacion JSON, bloqueo operativo y anonimizacion MVP del registro maestro
  del cliente. Requiere validacion legal antes de uso formal.

## 3. Flujos demo recomendados

1. Login y dashboard: entrar como `ADMIN`, revisar cards de caja, ventas,
   inventario, operaciones y notificaciones.
2. Crear/ver cliente y sujeto: crear un Tutor, crear una Mascota asociada,
   revisar historial visible, valores personalizados y foto/adjuntos si se
   desea.
3. Agenda/cita: crear una Cita en calendario, moverla o editarla, confirmar
   que aparece con estado y horario correcto.
4. Atencion con servicio/producto: iniciar Atencion desde cita o directa,
   agregar servicio realizado, agregar producto usado, verificar descuento de
   stock si controla inventario y completar con ficha clinica.
5. Inventario y alerta: crear o seleccionar producto con stock minimo, hacer
   ingreso/ajuste, revisar historial y alertas de inventario en Productos y
   Dashboard.
6. Cotizacion/PDF: crear cotizacion con servicio/producto/manual, cambiar
   estado, generar PDF no tributario y descargarlo desde Documentos.
7. Venta/pago/caja: abrir caja, crear venta directa o desde cotizacion,
   confirmar venta, registrar pago, revisar saldo y cerrar caja.
8. Privacidad: crear solicitud de titular con cliente vinculado, descargar
   exportacion JSON, ejecutar bloqueo o anonimizacion MVP y revisar estado del
   cliente.

## 4. QA manual recomendado para el usuario

Esta checklist resume pruebas manuales ejecutables sin abrir el Excel. La
matriz completa vive en `docs/VetLite_QA_Test_Cases.xlsx`.

| Modulo | Accion | Resultado esperado | Validacion |
| --- | --- | --- | --- |
| Auth | Login ADMIN y logout | Entra al dashboard y logout invalida sesion | UI y API |
| Auth/roles | Entrar como STAFF a pantalla ADMIN | Se ve bloqueo claro o `403` | UI y API |
| Dashboard | Abrir `/` | Cards cargan sin errores y datos sensibles se acotan por rol | UI |
| Clientes | Crear y editar Tutor | Registro queda visible y con historial | UI y API |
| Sujetos | Crear Mascota asociada | Mascota queda vinculada al Tutor | UI y API |
| Agenda | Crear y mover Cita | Calendario refleja horario final; conflictos se bloquean | UI y API |
| Atenciones | Iniciar Atencion desde Cita | Atencion queda en progreso y asociada | UI y API |
| Atenciones | Agregar servicio y producto usado | Servicios y productos se ven separados; stock baja si corresponde | UI y API |
| Atenciones | Completar con ficha | Atencion queda terminal y ficha asociada queda protegida | UI y API |
| Servicios | Crear/editar Servicio | Servicio queda disponible para agenda, atencion y venta | UI y API |
| Fichas | Crear Ficha clinica | Contenido no aparece en auditoria visible insegura | UI y API |
| Recordatorios | Crear y cambiar estado | Estado cambia entre pendiente, hecho o cancelado | UI y API |
| Campos personalizados | Crear campo para Mascota y guardar valor | Campo aparece en formulario y conserva valor | UI y API |
| Adjuntos | Subir foto de Mascota | Foto se muestra; respuesta no expone `storageKey` | UI y API |
| Documentos | Generar/descargar PDF | PDF descarga por endpoint protegido | UI y API |
| Inventario | Ingreso y ajuste de stock | `currentStock` cambia solo con movimiento | UI y API |
| Inventario | Producto bajo minimo | Alerta aparece en Productos/Dashboard | UI |
| Cotizaciones | Crear cotizacion con producto | No mueve stock ni crea venta automaticamente | UI y API |
| Cotizaciones | Generar PDF | Documento no tributario se lista y descarga | UI y API |
| Ventas | Crear venta y confirmar | Confirmacion descuenta stock cuando aplica | UI y API |
| Pagos | Registrar abono o pago total | Saldo se actualiza sin mover inventario | UI y API |
| Caja | Abrir, mover y cerrar caja | Cierre queda terminal y bloquea mutaciones tardias | UI y API |
| Notificaciones | Leer/descartar aviso | Estado cambia sin exponer metadata interna | UI y API |
| Privacidad | Crear solicitud y exportar JSON | Exportacion descarga sin hashes, JWT, base64 ni `storageKey` | UI y API |
| Privacidad | Bloquear/anonimizar cliente | Estado cambia y se conserva historia operacional | UI y API |
| Responsive | Revisar Dashboard y Productos en `390x760` | Sin overflow horizontal global ni contenido roto | UI |

## 5. Fuera de alcance del MVP

- Facturacion tributaria, boletas, facturas e integracion SII.
- Integraciones externas reales.
- Emails, WhatsApp y SMS.
- Portal publico para clientes o titulares.
- Multiempresa, multisucursal real o superadmin SaaS.
- Offline/PWA.
- Deploy productivo.
- Backups, monitoring, alertas productivas y runbooks operativos.
- Revision legal formal de privacidad, terminos, retencion y comunicaciones.
- Permisos finos reemplazando todos los guards actuales.
- Enforcement transversal de clientes bloqueados.
- Reportes avanzados y exploracion detallada.
- Exportaciones Excel/PDF de privacidad.
- Pasarelas de pago y procesamiento real de tarjetas.
- Storage externo para adjuntos y documentos.
- Retencion automatica de tokens, logs, adjuntos y documentos.
- Motor dinamico de entidades o presets comerciales completos.

## 6. Backlog priorizado

Hito 32.2 completo el aislamiento pendiente: `npm.cmd run test:qa` usa una base
PostgreSQL local temporal, aplica migraciones reales y la elimina en exito o
fallo sin tocar datos demo/manuales.

Hito 32.3 completo la actualizacion controlada del stack Nest a la familia 11,
con Express 5 y audit de produccion reducido de 12 vulnerabilidades a 0 sin
cambiar rutas, payloads, datos, schema Prisma ni UI.

### P0 antes de produccion

- Revision legal formal de privacidad, retencion, solicitudes, textos y
  documentos.
- Deploy productivo con HTTPS, variables seguras, dominios y configuracion por
  ambiente.
- Backups, restore probado, monitoring, logs productivos y alertas.
- Storage externo protegido para adjuntos y PDFs.
- Hardening de sesiones: refresh token o estrategia equivalente, cookies o
  almacenamiento revisado, expiracion y limpieza de tokens.
- Retencion/limpieza de `PasswordResetToken`, `AuthRevokedToken`, logs y
  auditoria tecnica.
- Procedimiento de datos demo versus datos reales.
- Runbook de soporte, incidentes y recuperacion.

### P1 demo comercial

- Separar gradualmente archivos TypeScript grandes sin mezclarlo con features.
- Automatizacion E2E de navegador versionada y ejecutable sobre entorno QA.
- Scheduler persistente para ejecutar las reglas de notificacion internas.
- Definir el contrato de una instancia por negocio frente a una futura
  multiempresa.
- Datos demo curados y guion de presentacion.
- Capturas o video corto de flujos principales.
- Exportacion o documento comercial no tecnico del producto.
- Pulido de mensajes vacios, ayuda contextual y seed demo por rubro.
- Reportes operativos mas claros para ventas, caja e inventario.
- Comprobante interno de venta no tributario, si se quiere mostrar el flujo
  comercial completo sin SII.
- Plantillas adicionales de documentos para VetLite.

### P2 crecimiento

- Permisos finos aplicados gradualmente en guards.
- Enforcement transversal de clientes bloqueados.
- Exportaciones Excel/PDF para privacidad y reportes.
- Portal publico de solicitudes o agenda.
- Integraciones email, WhatsApp o SMS con finalidad y opt-in definidos.
- Multi-sucursal, multi-caja y roles como cajero o bodega.
- Inventario avanzado: lotes, vencimientos, reservas, costo y valorizacion.
- Reportes avanzados y filtros historicos.
- Clasificacion de sensibilidad en campos personalizados.

### P3 exploratorio

- Nuevos presets verticales sobre LiteCore.
- PWA/offline parcial.
- Integraciones de pago.
- Facturacion tributaria/SII despues de diseno legal/tributario.
- Automatizaciones que mutan datos, no solo notificaciones.
- IA o analytics solo con minimizacion, permisos y base legal clara.
- Motor de presets mas dinamico si una segunda vertical real lo justifica.

## 7. Riesgos conocidos

- Vite mantiene warning conocido por bundle/chunk mayor a 500 kB.
- Prisma advierte que `package.json#prisma` esta deprecado para Prisma 7.
- El audit de produccion quedo en 0 al 2026-07-16 tras Nest 11; nuevas
  vulnerabilidades pueden aparecer y deben revisarse antes de produccion.
- Adjuntos y PDFs usan almacenamiento local en `backend/uploads/` para MVP.
- JWT en `localStorage` es una decision MVP; requiere hardening antes de
  produccion.
- La configuracion y los flujos de privacidad requieren validacion legal.
- Snapshots historicos de atenciones, cotizaciones, ventas, documentos y
  auditoria se conservan por trazabilidad y no se anonimizan profundamente en
  el MVP.
- `ADMIN/STAFF` siguen siendo el contrato de autorizacion real; permisos finos
  aun no reemplazan todos los guards.
- Clientes bloqueados todavia no tienen enforcement transversal en todos los
  flujos operativos.
- No hay backups, monitoring ni storage externo productivo configurados.
- La instancia actual es de un negocio; no existe aislamiento multiempresa.

## 8. Criterio de cierre

Para este proyecto, "MVP base cerrado" significa:

- tests y verificaciones base verdes;
- QA global documentado;
- flujos principales operables en demo local;
- LiteCore y VetLite explicados con alcance claro;
- backlog separado de lo ya incluido;
- sin bugs bloqueantes conocidos para demo local/portafolio;
- sin promesa de produccion ni cumplimiento legal automatico;
- riesgos conocidos documentados para decidir el siguiente paso.
