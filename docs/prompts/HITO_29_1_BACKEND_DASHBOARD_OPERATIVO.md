# Hito 29.1 - Backend dashboard operativo

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito agrega un endpoint agregado de reporteria. Debe cuidar exactitud de metricas, permisos, privacidad y no mezclar ventas pendientes con ingresos confirmados.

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
- `docs/REPORTS_DASHBOARD_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `backend/src/sales/`
- `backend/src/payments/`
- `backend/src/cash-sessions/`
- `backend/src/inventory/`
- `backend/src/work-sessions/`
- `backend/src/notifications/`
- `backend/scripts/regression-suite.ts`

## Objetivo

Implementar backend MVP read-only:

```text
GET /reports/dashboard
```

Debe devolver un resumen operativo del dia para alimentar el Dashboard frontend en un hito posterior.

No implementar frontend en este hito.
No implementar exportaciones.
No implementar `/reports/sales`, `/reports/cash`, `/reports/inventory` ni `/reports/operations` todavia.

## Permisos

Opcion recomendada para MVP:

- `ADMIN`: respuesta completa del dashboard operativo.
- `STAFF`: respuesta acotada o `403`, segun lo definido en `docs/REPORTS_DASHBOARD_MODEL.md`.

Decision esperada:

- Si implementas variante acotada para `STAFF`, debe ocultar costos, margen, diferencias historicas amplias y reportes financieros sensibles.
- Si devuelves `403` para `STAFF`, documenta que la variante operativa queda para hito posterior.

No agregues roles nuevos.

## Filtros

Soportar query opcional:

- `date` en formato `YYYY-MM-DD`.

Si no viene `date`, usar el dia actual local del servidor o UTC de forma documentada.

Para MVP, usar rangos claros:

- inicio del dia inclusive;
- fin del dia exclusive.

Documentar el criterio.

## Respuesta esperada

La respuesta debe incluir secciones compactas, por ejemplo:

### `cash`

- caja abierta actual;
- estado `OPEN`/`CLOSED`/`NONE`;
- openedAt;
- expectedCashCents si es seguro para rol;
- ultima caja cerrada opcional;
- diferencia ultima caja cerrada solo para `ADMIN`.

### `sales`

- ventas confirmadas del dia;
- total confirmado del dia;
- ventas pendientes;
- saldo pendiente.

Reglas:

- `DRAFT` no cuenta como venta confirmada.
- `PENDING` no cuenta como ingreso confirmado.
- `CANCELLED`/`VOIDED` no cuentan como venta activa.

### `payments`

- pagos activos del dia;
- total pagos activos;
- pagos por metodo;
- pagos anulados del dia como conteo/monto separado.

Reglas:

- pago anulado no cuenta como ingreso activo.

### `inventory`

- bajo stock;
- sin stock;
- stock negativo;
- opcional: top ajustes recientes.

Reutilizar o alinear con `GET /inventory/summary` si conviene.

### `operations`

- citas de hoy por estado;
- atenciones en curso;
- atenciones completadas/canceladas del dia.

### `notifications`

- no leidas;
- `ACTION_REQUIRED`, `WARNING`, `CRITICAL`;
- no incluir metadata ni detalle sensible.

## Privacidad

No exponer:

- referencias completas de pago;
- costos o margen a roles no autorizados;
- notas clinicas;
- diagnostico/tratamiento;
- snapshots completos;
- tokens;
- `passwordHash`;
- `storageKey`;
- metadata tecnica innecesaria.

## Implementacion sugerida

Crear modulo:

```text
backend/src/reports/
```

Archivos esperados:

- `reports.module.ts`
- `reports.controller.ts`
- `reports.service.ts`
- DTOs de query/respuesta

Agregar a `AppModule`.

Usar Prisma con agregaciones claras. Mantener consultas simples y legibles.

No crear tablas nuevas.
No crear migraciones.

## Auditoria

Para MVP, lectura de dashboard no necesita `SystemEvent` por cada consulta, salvo que decidas que reportes financieros lo ameritan.

Si registras auditoria, debe ser acotada y no ruidosa.

## Regresion

Agregar casos a `backend/scripts/regression-suite.ts`:

- `RPT-001`: ADMIN consulta dashboard y obtiene estructura completa.
- `RPT-002`: ventas confirmadas cuentan; pendientes no cuentan como ingreso confirmado.
- `RPT-003`: pagos anulados no cuentan como ingreso activo.
- `RPT-004`: caja abierta/cerrada aparece correctamente.
- `RPT-005`: inventario refleja bajo/sin stock sin exponer costos a STAFF si STAFF recibe respuesta.
- `RPT-006`: notificaciones se agregan por severidad/status sin metadata sensible.
- `RPT-007`: permisos STAFF segun decision implementada.

## Verificaciones obligatorias

Backend:

```powershell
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

Cierre:

```powershell
git diff --check
git status --short
```

## Documentacion

Actualizar:

- `README.md`
- `docs/REPORTS_DASHBOARD_MODEL.md`
- `docs/REPORTING_AND_METRICS.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

Actualizar Excel QA solo si agregas casos manuales concretos.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_29_1_BACKEND_DASHBOARD_OPERATIVO_HANDOFF.md
```

Formato:

```md
# Hito 29.1 - Backend dashboard operativo

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_29_1_BACKEND_DASHBOARD_OPERATIVO_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(reports): add operational dashboard endpoint
```
