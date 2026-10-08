# Hito 28.0 - Diseno tecnico de notificaciones y automatizaciones

## Que hizo

- Creo `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md` como documento central del
  diseno de notificaciones y automatizaciones LiteCore/VetLite.
- Documento el estado actual: `Reminder`, `Appointment`, `ActivityLog`,
  `SystemEvent`, inventario, dashboard, auth/seguridad, ventas, pagos, caja y
  `BusinessSettings` ya pueden alimentar avisos, pero no existe
  `Notification` ni centro in-app.
- Propuso taxonomia reusable de severidad: `INFO`, `ACTION_REQUIRED`,
  `WARNING` y `CRITICAL`.
- Propuso categorias: agenda, recordatorios, inventario, ventas/pagos, caja,
  documentos, seguridad y sistema.
- Definio canales separados: `IN_APP` para MVP y `EMAIL`, `WHATSAPP`, `SMS` y
  `WEBHOOK` como futuros.
- Propuso modelos sin implementarlos: `Notification`, `NotificationRule`,
  `NotificationDelivery` y `AutomationJob`, recomendando partir solo con
  `Notification` para el MVP.
- Priorizo reglas MVP: stock bajo/sin stock, recordatorio vencido, cita
  proxima no confirmada y venta pendiente antigua.
- Documento privacidad, seguridad, idempotencia, UI futura y automatizaciones
  futuras que mutan datos con auditoria.
- Actualizo referencias cortas en docs principales y registro de continuidad.

## Archivos modificados

- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `README.md`
- `docs/ROADMAP.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_28_0_DISENO_TECNICO_NOTIFICACIONES_AUTOMATIZACIONES_HANDOFF.md`

No se modifico Prisma, no se crearon migraciones, no se cambio backend
funcional, no se cambio frontend funcional, no se instalaron dependencias y no
se actualizo el Excel QA porque no se agregaron casos manuales ejecutables.

## Comandos ejecutados

```powershell
Get-Content -Raw -LiteralPath 'C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te\docs\prompts\HITO_28_0_DISENO_TECNICO_NOTIFICACIONES_AUTOMATIZACIONES.md'
Get-Location
Get-Content -Raw -LiteralPath 'README.md'
Get-Content -Raw -LiteralPath 'docs\CHAT_HANDOFF.md'
Get-Content -Raw -LiteralPath 'docs\ROADMAP.md'
Get-Content -Raw -LiteralPath 'docs\REUSABLE_SYSTEMS.md'
Get-Content -Raw -LiteralPath 'docs\OPERATIONAL_ARCHITECTURE.md'
Get-Content -Raw -LiteralPath 'docs\DOMAIN_MODEL.md'
Get-Content -Raw -LiteralPath 'docs\SECURITY_CHECKLIST.md'
Get-Content -Raw -LiteralPath 'backend\prisma\schema.prisma'
Get-ChildItem -Recurse -File -LiteralPath 'backend\src\reminders','backend\src\appointments','backend\src\work-sessions','backend\src\inventory','backend\src\sales'
Test-Path -LiteralPath 'backend\src\cash-register'
Test-Path -LiteralPath 'backend\src\cash-sessions'
Get-ChildItem -Recurse -File -LiteralPath 'backend\src\cash-sessions'
rg -n "SystemEvent|ActivityLog|inventory/summary|low|stock|cash_session|cash|payment|sale|reminder|appointment|quote|validUntil|dueAt|createdAt" backend/src/reminders backend/src/appointments backend/src/work-sessions backend/src/inventory backend/src/sales backend/src/cash-sessions backend/src/payments backend/src/quotes backend/src/system-events backend/src/activity frontend/src/pages frontend/src/api docs/REPORTING_AND_METRICS.md
Get-Content -Raw -LiteralPath 'docs\SETUP_LOG.md'
rg --files docs
git status --short
rg -n "Hito 27\.3|Hito 28|Documentacion del proyecto|docs/ROLE_PERMISSION_MODEL|Proximo foco recomendado|Hitos 27 a 29|notifications|notificaciones|Preguntas para completar despues|Capacidades reutilizables|Ventas, pagos y caja|Estado actual del proyecto|Checklist por area|SystemEventSeverity|Oportunidades|Hito 27\.0" README.md docs\ROADMAP.md docs\REUSABLE_SYSTEMS.md docs\OPERATIONAL_ARCHITECTURE.md docs\DOMAIN_MODEL.md docs\SECURITY_CHECKLIST.md docs\CHAT_HANDOFF.md docs\SETUP_LOG.md
Get-Content -Raw -LiteralPath 'docs\handoffs\HITO_27_0_DISENO_TECNICO_PERMISOS_FINOS_HANDOFF.md'
git diff -- README.md docs\ROADMAP.md docs\REUSABLE_SYSTEMS.md docs\OPERATIONAL_ARCHITECTURE.md docs\DOMAIN_MODEL.md docs\SECURITY_CHECKLIST.md docs\CHAT_HANDOFF.md docs\SETUP_LOG.md docs\NOTIFICATIONS_AUTOMATIONS_MODEL.md
rg -n "Notification|Automation|Reminder|SystemEvent|ActivityLog|stock bajo|caja abierta|venta pendiente|cotizacion" README.md docs backend/prisma backend/src frontend/src
rg --files docs
git diff --check
git status --short
```

## Resultados/pruebas

- Workspace confirmado:
  `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`.
- Se confirmo que `backend/src/cash-register` no existe y que caja esta en
  `backend/src/cash-sessions`.
- `rg --files docs` encontro `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md` y este
  handoff.
- `rg -n "Notification|Automation|Reminder|SystemEvent|ActivityLog|stock bajo|caja abierta|venta pendiente|cotizacion" ...`
  encontro referencias actuales y nuevas en docs, Prisma, backend y frontend.
- `git diff --check` paso sin errores.
- `git status --short` mostro solo cambios documentales.
- No se ejecutaron suites largas porque el hito fue documental y no hubo
  cambios funcionales.

## Problemas o dudas

- No hay bloqueos.
- Decision importante: el MVP debe evitar canales externos y empezar con in-app
  para validar valor, permisos e idempotencia sin riesgo de filtracion.
- La regla de caja abierta demasiado tiempo quedo como candidata posterior,
  porque requiere umbrales por horario y politica clara de cierre diario.

## Commit sugerido

`docs: design notifications and automations model`
