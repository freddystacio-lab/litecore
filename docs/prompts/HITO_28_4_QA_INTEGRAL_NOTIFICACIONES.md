# Hito 28.4 - QA integral de notificaciones

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito valida un flujo transversal: backend de notificaciones, centro frontend, reglas automaticas, idempotencia, permisos y privacidad. No debe agregar funcionalidades nuevas salvo fixes acotados.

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
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/handoffs/HITO_28_1_BACKEND_NOTIFICACIONES_INTERNAS_HANDOFF.md`
- `docs/handoffs/HITO_28_2_FRONTEND_CENTRO_NOTIFICACIONES_HANDOFF.md`
- `docs/handoffs/HITO_28_3_REGLAS_AUTOMATICAS_NOTIFICACIONES_HANDOFF.md`
- `backend/src/notifications/`
- `frontend/src/components/NotificationCenter.tsx`
- `backend/scripts/regression-suite.ts`

## Objetivo

Validar integralmente que notificaciones funciona de forma segura:

- API protegida.
- Visibilidad correcta por usuario/rol/global ADMIN.
- Acciones read/dismiss.
- Centro frontend.
- Reglas automaticas iniciales.
- Idempotencia por `dedupeKey`.
- Metadata segura.
- Sin canales externos ni scheduler complejo.

## Alcance

Este hito es QA.

No agregues email, WhatsApp, SMS, webhooks, preferencias, cron real ni UI de configuracion.

Puedes corregir bugs acotados si una prueba demuestra una inconsistencia real.

## Verificaciones base

Ejecutar:

```powershell
npx.cmd prisma validate
npx.cmd prisma migrate status
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

Frontend:

```powershell
npm.cmd run lint
npm.cmd run build
```

## QA API

Validar por HTTP/API:

- sin token: `401`;
- `ADMIN` lista notificaciones visibles;
- `STAFF` lista solo propias o de rol `STAFF`;
- `STAFF` no ve notificacion exclusiva de otro usuario ni global admin;
- marcar como leida;
- descartar;
- `DISMISSED` no vuelve a `UNREAD`;
- filtros por `status`, `category`, `severity`;
- limite invalido devuelve validacion;
- respuesta no expone secretos.

## QA reglas automaticas

Validar:

- producto bajo stock genera notificacion;
- producto sin stock genera notificacion;
- producto sin control de stock no genera notificacion;
- recordatorio vencido pendiente genera notificacion;
- cita `SCHEDULED` dentro de 24 horas genera notificacion;
- venta `PENDING` antigua genera notificacion;
- ejecutar reglas dos veces no duplica;
- metadata no contiene costos sensibles, proveedores, notas, snapshots, tokens, storageKey, referencias de pago completas ni contenido clinico.

## QA frontend

Validar navegador:

- login ADMIN;
- campana visible;
- contador de no leidas;
- panel abre/cierra;
- filtros funcionan;
- marcar como leida actualiza contador;
- descartar actualiza estado;
- estado vacio;
- responsive `390x760`;
- consola sin errores.

Si es viable:

- login STAFF;
- confirmar que ve solo notificaciones permitidas.

## Auditoria

Revisar `SystemEvent`:

- `notification.created`;
- `notification.read`;
- `notification.dismissed`;
- `notification_rules.synced`.

Confirmar metadata segura:

- sin JWT;
- sin passwordHash;
- sin tokens;
- sin storageKey;
- sin snapshots completos;
- sin referencias completas de pago;
- sin notas clinicas, diagnostico o tratamiento.

## Excel QA

Actualizar `docs/VetLite_QA_Test_Cases.xlsx` con casos manuales si faltan.

Ids sugeridos:

- `H28.4-001`: centro vacio.
- `H28.4-002`: notificacion no leida visible.
- `H28.4-003`: marcar como leida.
- `H28.4-004`: descartar.
- `H28.4-005`: regla de inventario genera notificacion.
- `H28.4-006`: STAFF no ve notificacion ajena.

Si la herramienta de Excel no esta disponible, documenta el bloqueo y no fuerces edicion insegura.

## Documentacion

Actualizar:

- `README.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

## Cierre

Ejecutar:

```powershell
git diff --check
git status --short
```

Apagar servidores QA y verificar puertos usados.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_28_4_QA_INTEGRAL_NOTIFICACIONES_HANDOFF.md
```

Formato:

```md
# Hito 28.4 - QA integral de notificaciones

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_28_4_QA_INTEGRAL_NOTIFICACIONES_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

Si solo hubo QA/documentacion:

```text
test: validate notifications flow
```

Si hubo fix acotado:

```text
fix(notifications): stabilize notification flow
```
