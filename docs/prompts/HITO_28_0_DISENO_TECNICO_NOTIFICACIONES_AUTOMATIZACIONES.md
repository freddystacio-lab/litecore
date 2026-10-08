# Hito 28.0 - Diseno tecnico de notificaciones y automatizaciones

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito toca flujos automaticos, privacidad, trazabilidad, recordatorios y posibles integraciones externas. No implementes codigo todavia. Primero debe quedar claro que automatizar, cuando, con que datos y con que limites.

## Workspace obligatorio

Usa este workspace:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No trabajes en:

```text
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Antes de editar, confirma que estas en el repo correcto leyendo:

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `backend/src/reminders/`
- `backend/src/appointments/`
- `backend/src/work-sessions/`
- `backend/src/inventory/`
- `backend/src/sales/`
- `backend/src/cash-register/` si existe

## Objetivo

Disenar el sistema reusable de notificaciones y automatizaciones de LiteCore, con VetLite como preset inicial.

El sistema debe servir para:

- recordatorios internos;
- alertas operativas;
- tareas automaticas futuras;
- notificaciones por canal externo en fases posteriores;
- eventos de negocio que alimenten dashboard y actividad.

No se debe depender de email, WhatsApp, SMS ni servicios externos para el MVP.

## Pregunta central

Que cosas debe avisar o automatizar LiteCore sin molestar al usuario y sin generar riesgos de privacidad?

Ejemplos:

- cita proxima;
- cita no confirmada;
- recordatorio vencido;
- stock bajo o sin stock;
- venta pendiente antigua;
- pago pendiente;
- caja abierta demasiado tiempo;
- cotizacion por vencer;
- atencion iniciada hace mucho sin cerrar;
- documento generado;
- actividad administrativa sensible.

## Alcance

Este hito es documental y de arquitectura.

No modifiques Prisma.
No crees migraciones.
No cambies backend funcional.
No cambies frontend funcional.
No instales dependencias.

Puedes actualizar documentacion y Excel QA.

## Analisis requerido

### 1. Estado actual

Identifica que existe hoy:

- `Reminder`;
- `Appointment`;
- `ActivityLog`;
- `SystemEvent`;
- alertas de inventario;
- dashboard actual;
- auditoria de auth/seguridad;
- ventas/pagos/caja;
- configuracion del negocio con flags.

Indica que ya puede alimentar notificaciones y que falta.

### 2. Tipos de notificaciones

Proponer una taxonomia reusable:

- `INFO`
- `ACTION_REQUIRED`
- `WARNING`
- `CRITICAL`

O alternativa equivalente.

Tambien proponer categorias:

- agenda;
- recordatorios;
- inventario;
- ventas/pagos;
- caja;
- documentos;
- seguridad;
- sistema;

### 3. Canales

Separar canales:

- interno/in-app;
- email futuro;
- WhatsApp futuro;
- SMS futuro;
- webhook futuro;

MVP recomendado: in-app primero.

No almacenar contenido sensible completo en notificaciones.

### 4. Modelos propuestos

Proponer modelos sin implementarlos aun, por ejemplo:

- `Notification`
- `NotificationRule`
- `NotificationDelivery`
- `AutomationJob`

Indicar si todos son necesarios o si MVP puede partir con menos.

Debe contemplar:

- usuario destinatario opcional;
- rol destinatario opcional;
- entidad relacionada;
- severidad;
- estado leido/no leido;
- fecha de vencimiento;
- metadata segura;
- trazabilidad de envio;
- idempotencia para evitar duplicados.

### 5. Reglas MVP

Definir que reglas deberian implementarse primero:

- stock bajo/sin stock;
- recordatorio vencido;
- cita proxima;
- venta pendiente antigua;
- caja abierta sin cerrar;
- cotizacion por vencer.

Priorizar 3 a 5 reglas maximo para MVP.

### 6. Privacidad y seguridad

Definir reglas:

- no guardar datos clinicos sensibles completos;
- no guardar notas privadas completas;
- no enviar datos personales a canales externos sin configuracion y base adecuada;
- permitir desactivar canales externos por negocio;
- auditar cambios de reglas;
- evitar spam/duplicados;
- no exponer notificaciones de otros usuarios si el rol no corresponde.

### 7. UI futura

Proponer pantallas/componentes:

- campana o centro de notificaciones;
- listado de notificaciones;
- marcar como leida;
- filtros por severidad/categoria;
- configuracion de reglas para ADMIN;
- resumen en dashboard.

### 8. Automatizaciones futuras

Separar notificaciones de automatizaciones.

Ejemplos de automatizaciones futuras:

- generar recordatorio posterior a atencion;
- marcar cotizacion como vencida;
- recalcular alertas;
- enviar correo/WhatsApp;
- crear tarea interna;
- programar seguimiento.

Indicar que automatizaciones que mutan datos deben tener auditoria y reglas claras.

### 9. Plan incremental

Proponer hitos:

- Hito 28.1: backend MVP de notificaciones internas.
- Hito 28.2: frontend centro de notificaciones.
- Hito 28.3: reglas automaticas iniciales.
- Hito 28.4: QA integral.

Si recomiendas otro orden, justificarlo.

## Documentos a crear o actualizar

Crea:

- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`

Actualiza:

- `README.md`
- `docs/ROADMAP.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`

Actualizar Excel QA solo si agregas casos manuales utiles.

## Verificaciones

Ejecutar al menos:

```powershell
rg --files docs
rg -n "Notification|Automation|Reminder|SystemEvent|ActivityLog|stock bajo|caja abierta|venta pendiente|cotizacion" README.md docs backend/prisma backend/src frontend/src
git diff --check
git status --short
```

No ejecutes suites largas porque no debe haber cambios funcionales.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_28_0_DISENO_TECNICO_NOTIFICACIONES_AUTOMATIZACIONES_HANDOFF.md
```

Formato:

```md
# Hito 28.0 - Diseno tecnico de notificaciones y automatizaciones

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_28_0_DISENO_TECNICO_NOTIFICACIONES_AUTOMATIZACIONES_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
docs: design notifications and automations model
```
