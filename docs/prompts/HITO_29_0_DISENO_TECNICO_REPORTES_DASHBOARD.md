# Hito 29.0 - Diseno tecnico de reportes y dashboard operativo

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito cruza datos comerciales, operativos, inventario, caja, atenciones, notificaciones y privacidad. No implementes codigo todavia. Primero debe quedar definido que reportar, para quien, con que permisos y con que limites.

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
- `docs/REPORTING_AND_METRICS.md`
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/INVENTORY_MODEL.md`
- `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `frontend/src/pages/DashboardPage.tsx`
- `backend/src/sales/`
- `backend/src/payments/`
- `backend/src/cash-sessions/`
- `backend/src/inventory/`
- `backend/src/work-sessions/`

## Objetivo

Disenar el sistema de reportes y dashboard operativo de LiteCore/VetLite:

- metricas MVP;
- permisos por rol;
- fuentes de datos;
- endpoints futuros;
- UI esperada;
- privacidad y exportaciones;
- QA y criterios de exactitud.

No implementar backend/frontend todavia.

## Preguntas a responder

- Que debe ver un administrador al entrar al dashboard?
- Que indicadores son utiles para operar un negocio pequeno?
- Que datos no debe ver `STAFF`?
- Que reportes conviene exportar?
- Que reportes pueden esperar?
- Que metricas se derivan de datos ya confiables?
- Que metricas requieren cuidado por anulaciones, caja cerrada, pagos pendientes o stock?

## Alcance documental

Crear un contrato tecnico para:

- dashboard operativo;
- reportes comerciales;
- reportes de inventario;
- reportes de caja/pagos;
- reportes de atenciones/agenda;
- reportes de notificaciones/alertas;
- exportaciones futuras.

No crear Prisma.
No crear migraciones.
No modificar backend funcional.
No modificar frontend funcional.
No instalar dependencias.

## Estado actual a contrastar

Identificar que existe:

- `DashboardPage` actual;
- ventas y estados;
- pagos y saldos;
- caja diaria y reportes;
- inventario summary;
- productos y movimientos;
- cotizaciones;
- atenciones;
- notificaciones;
- ActivityLog/SystemEvent;
- permisos `ADMIN/STAFF` y registry de permisos.

## Reportes MVP recomendados

Proponer una lista corta, priorizada.

Sugerencia:

1. Dashboard operativo del dia:
   - ventas del dia;
   - pagos del dia;
   - caja abierta/cerrada;
   - citas/atenciones de hoy;
   - notificaciones no leidas;
   - stock bajo/sin stock.

2. Reporte comercial:
   - ventas por rango;
   - total confirmado;
   - pendiente de pago;
   - pagos por metodo;
   - anulaciones.

3. Reporte de caja:
   - cajas cerradas;
   - diferencia de cierre;
   - movimientos administrativos;
   - pagos por metodo.

4. Reporte de inventario:
   - stock bajo/sin stock;
   - movimientos por producto;
   - ajustes recientes;
   - productos mas vendidos o usados.

5. Reporte operativo:
   - atenciones completadas/canceladas;
   - servicios realizados;
   - productos usados en atenciones.

Si recomiendas otro orden, justificar.

## Permisos y privacidad

Definir:

- que reportes ve `ADMIN`;
- que reportes puede ver `STAFF`;
- que datos financieros/costos ocultar a `STAFF`;
- si reportes/exportaciones requieren permiso futuro `reports.view` o `exports.personal_data`;
- que acciones deben auditarse.

No exponer:

- datos clinicos sensibles completos;
- notas internas completas;
- referencias completas de pago;
- costos a roles no autorizados;
- `storageKey`;
- tokens;
- hashes;
- snapshots completos innecesarios.

## Endpoints futuros

Proponer endpoints, sin implementarlos:

```text
GET /reports/dashboard
GET /reports/sales
GET /reports/cash
GET /reports/inventory
GET /reports/operations
```

Indicar filtros:

- `from`;
- `to`;
- `status`;
- `method`;
- `productId`;
- `serviceId`;
- `professionalId`;

Indicar respuestas esperadas de forma resumida.

## Frontend futuro

Proponer:

- evolucion de Dashboard actual;
- pagina `Reportes`;
- cards KPI;
- tablas compactas;
- filtros por rango;
- estados vacio/carga/error;
- exportacion futura CSV/Excel/PDF;
- responsive.

No usar landing ni UI marketing. Es software operativo.

## QA y exactitud

Definir criterios:

- totales deben cuadrar con ventas confirmadas;
- venta pendiente no cuenta como ingreso confirmado;
- pagos anulados no cuentan como ingreso activo;
- caja cerrada no se muta;
- inventario usa movimientos, no edicion directa de stock;
- productos usados en atencion no se descuentan doble en venta;
- rangos de fecha deben ser claros.

## Documentos a crear o actualizar

Crea:

- `docs/REPORTS_DASHBOARD_MODEL.md`

Actualiza:

- `README.md`
- `docs/ROADMAP.md`
- `docs/REPORTING_AND_METRICS.md`
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`

Actualizar Excel QA solo si agregas casos manuales utiles.

## Verificaciones

Ejecutar al menos:

```powershell
rg --files docs
rg -n "Report|Dashboard|reports.view|exports.personal_data|Sale|Payment|CashSession|InventoryMovement|WorkSession|Notification" README.md docs backend/prisma backend/src frontend/src
git diff --check
git status --short
```

No ejecutes suites largas porque no debe haber cambios funcionales.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_29_0_DISENO_TECNICO_REPORTES_DASHBOARD_HANDOFF.md
```

Formato:

```md
# Hito 29.0 - Diseno tecnico de reportes y dashboard operativo

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_29_0_DISENO_TECNICO_REPORTES_DASHBOARD_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
docs: design reports and operational dashboard
```
