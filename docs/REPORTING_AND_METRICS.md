# Reporting and Metrics

## Estado Hito 29.2

El contrato tecnico actualizado de reportes y dashboard operativo vive en
`docs/REPORTS_DASHBOARD_MODEL.md`. Desde Hito 29.1 existe el backend
read-only `GET /reports/dashboard` para el resumen operativo diario. Desde
Hito 29.2 el Dashboard frontend consume ese endpoint en `/`, con caja,
ventas/pagos, inventario, operaciones y notificaciones agregadas. Este archivo
queda como guia conceptual de metricas y preguntas de negocio.

## Para que sirve este documento

Este documento define que preguntas debe responder VetLite con datos. Ayuda a construir dashboards utiles, priorizar reportes y mostrar pensamiento de producto mas alla del CRUD.

## Principios

- Una metrica debe responder una pregunta concreta.
- Los reportes deben ayudar a operar mejor, no solo verse bonitos.
- Las metricas deben tener fuente, definicion y periodicidad.
- Los datos sensibles deben tratarse con cuidado, especialmente fichas clinicas y notas.

## Preguntas de negocio

- Cuantas citas hay hoy, esta semana y este mes?
- Que porcentaje de citas se completa, cancela o queda como no asistencia?
- Que servicios son mas usados?
- Cuantos recordatorios estan vencidos o pendientes?
- Que mascotas no tienen seguimiento reciente?
- Que carga operativa tiene el equipo?

## Metricas iniciales

| Metrica | Pregunta | Fuente |
| --- | --- | --- |
| Citas por estado | Como esta funcionando la agenda? | `Appointment.status` |
| Citas por periodo | Cuanta demanda existe? | `Appointment.startAt` |
| Duracion agendada | Cuanto tiempo se ocupa? | `Appointment.startAt`, `Appointment.endAt` |
| Servicios mas usados | Que ofrece mas valor o demanda? | `Service`, `Appointment` |
| Recordatorios pendientes | Que seguimiento falta? | `Reminder.status`, `Reminder.dueAt` |
| Fichas por mascota | Que tan completo es el historial? | `ClinicalRecord.petId` |
| Mascotas por tutor | Que relacion tiene cada cliente? | `Tutor`, `Pet` |
| Eventos por severidad | Que tan sano esta el backend? | `SystemEvent.severity`, `SystemEvent.createdAt` |
| Eventos por categoria | Que tipo de actividad tecnica ocurre? | `SystemEvent.category` |
| Logins exitosos/fallidos | Hay problemas de acceso o fuerza bruta inicial? | `SystemEvent.action` |
| Accesos denegados | Que rutas reciben intentos sin token o con token invalido? | `SystemEvent.action`, `SystemEvent.metadata` |
| Permisos denegados | Que roles intentan acciones no permitidas? | `SystemEvent.action`, `SystemEvent.metadata` |
| Reset de password | Cuantas solicitudes, confirmaciones y fallos ocurren? | `SystemEvent.action`, `PasswordResetToken` |

## Dashboard operativo MVP

El primer dashboard original mostraba:

- Citas de hoy.
- Proximas citas.
- Recordatorios vencidos.
- Recordatorios de los proximos 7 dias.
- Conteo de tutores y mascotas.
- Citas completadas del mes.

Desde Hito 29.0, el dashboard operativo MVP debe ampliarse hacia el resumen
del dia con caja, ventas, pagos, agenda/atenciones, notificaciones no leidas y
alertas de inventario. La definicion exacta esta en
`docs/REPORTS_DASHBOARD_MODEL.md`.

Desde Hito 29.1 el backend ya calcula ese resumen con rango UTC de servidor:
inicio del dia inclusivo y fin del dia exclusivo. `ADMIN` recibe la vista
completa; `STAFF` recibe una respuesta operativa acotada y sin costos,
diferencias de caja ni metadata sensible. Desde Hito 29.2 el frontend muestra
esos campos sin recalcular diferencias ni mezclar ventas pendientes con ingreso
confirmado; los campos `null` por permisos se muestran como no disponibles
para el rol.

## Reportes futuros

| Reporte | Valor |
| --- | --- |
| Agenda semanal | Planificacion del equipo. |
| Seguimiento de recordatorios | Evitar perdida de controles, vacunas o grooming. |
| Actividad por servicio | Entender demanda y precio. |
| Historial por mascota | Preparar una atencion rapidamente. |
| No asistencia | Detectar patrones de cancelacion o ausencia. |

Reportes MVP priorizados desde Hito 29.0:

1. Dashboard operativo del dia.
2. Reporte comercial.
3. Reporte de caja.
4. Reporte de inventario.
5. Reporte operativo de atenciones/agenda.

## Modelo de eventos

VetLite ya tiene `SystemEvent` como base tecnica para eventos `SYSTEM`, `AUDIT` y `SECURITY`. Con CRUD y Auth, se pueden sumar eventos de dominio como:

- `tutor.created`
- `tutor.updated`
- `tutor.deleted`
- `pet.created`
- `pet.updated`
- `pet.deleted`
- `appointment.created`
- `appointment.updated`
- `appointment.deleted`
- `auth.login_success`
- `auth.login_failed`
- `auth.access_denied`
- `auth.role_denied`
- `auth.password_reset_requested`
- `auth.password_reset_completed`
- `auth.password_reset_failed`
- `clinical_record.created`
- `reminder.created`
- `reminder.completed`

Esto permitiria auditoria, metricas mas confiables y futuras integraciones sin mezclar todo con las tablas operativas.

No conviene guardar datos clinicos completos en la metadata de eventos. Para auditoria, suele bastar con accion, entidad, usuario, request id y contexto minimo.

## Criterios para una buena metrica

Cada metrica nueva deberia tener:

- Nombre.
- Pregunta que responde.
- Fuente de datos.
- Filtro de periodo.
- Dueno o usuario interesado.
- Riesgo de interpretacion incorrecta.
- Accion esperada si cambia.

## Privacidad y seguridad en reportes

- Evitar mostrar notas clinicas completas en dashboards generales.
- Separar metricas agregadas de datos personales.
- No exportar datos sensibles sin permiso claro.
- Registrar descargas o exportaciones si se agregan en el futuro.
- Usar datos demo anonimos para portafolio.

## Preguntas para completar despues

- [x] Que metricas debe ver un administrador?
- [x] Que metricas debe ver staff operativo?
- [ ] Que reporte seria mas convincente para una demo comercial?
- [ ] Que datos no deben aparecer en capturas publicas?
- [x] Que definicion exacta tendra "cita completada"?
