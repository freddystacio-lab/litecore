# Hito 29.2 - Frontend dashboard operativo

## RAZONAMIENTO RECOMENDADO

MEDIO-ALTO.

Este hito conecta el Dashboard frontend con el endpoint agregado `GET /reports/dashboard`. Hay que cuidar exactitud visual, permisos, privacidad, estados vacios/error y que el frontend no invente metricas que el backend no entregue.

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
- `docs/REPORTING_AND_METRICS.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/handoffs/HITO_29_1_BACKEND_DASHBOARD_OPERATIVO_HANDOFF.md`
- `frontend/src/pages/DashboardPage.tsx`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/styles.css`
- `backend/src/reports/`

## Objetivo

Integrar el Dashboard principal del frontend con:

```text
GET /reports/dashboard
```

El Dashboard debe pasar de ser una vista principalmente estatica/resumen antiguo a una vista operativa real, alimentada por backend, manteniendo una UI profesional, clara y reutilizable para LiteCore.

No implementar nuevos endpoints.
No modificar Prisma.
No crear migraciones.
No implementar exportaciones.
No implementar reportes detallados todavia.

## Alcance funcional

Agregar en `frontend/src/api/vetlite-api.ts`:

- tipos para la respuesta de dashboard;
- funcion `getDashboard(date?: string)`;
- manejo coherente de errores existentes.

Actualizar `frontend/src/pages/DashboardPage.tsx` para mostrar:

### Estado del dia

- fecha consultada;
- rango mostrado si aporta claridad;
- hora de generacion;
- estado de carga;
- error con mensaje claro si falla.

### Caja

- estado `OPEN`/`CLOSED`/`NONE`;
- caja abierta si existe;
- efectivo esperado solo si backend lo entrega;
- ultima caja cerrada;
- diferencia solo si backend la entrega.

No calcular diferencias en frontend.

### Ventas y pagos

- ventas confirmadas del dia;
- total confirmado;
- ventas pendientes;
- saldo pendiente;
- pagos activos;
- total de pagos activos;
- pagos por metodo;
- pagos anulados como dato separado.

Regla: el frontend no debe presentar venta pendiente como ingreso confirmado.

### Inventario

- bajo stock;
- sin stock;
- stock negativo;
- lista corta de productos criticos;
- ajustes recientes.

No mostrar costos, margen ni datos que el endpoint no entregue.

### Operaciones

- citas por estado;
- atenciones en curso;
- atenciones cerradas del dia.

Usar labels VetLite visibles, pero mantener nombres internos compatibles con LiteCore.

### Notificaciones

- no leidas;
- accionables por severidad;
- resumen por categoria.

No mostrar metadata sensible.

## UX requerida

- Vista legible en desktop.
- Responsive real en `390x760` sin overflow horizontal global.
- Loading state.
- Empty state cuando no hay datos.
- Error state con opcion de reintentar.
- Si una seccion trae valores `null` por permisos, mostrar texto sobrio tipo `No disponible para tu rol`, no `null`.
- Mantener el estilo visual existente; no redisenar toda la app.

## Permisos y privacidad

El backend ya decide que ve `ADMIN` o `STAFF`.

El frontend debe:

- renderizar solo lo recibido;
- no inferir costos, diferencias ni datos ocultos;
- no exponer `storageKey`, snapshots, metadata sensible, contenido clinico, JWT ni `passwordHash`;
- no asumir que todos los campos opcionales vienen presentes.

## QA navegador requerida

Probar con API real:

- login admin;
- abrir `/`;
- dashboard carga sin errores;
- ventas/pagos/caja/inventario/operaciones/notificaciones se muestran si hay datos;
- estados vacios no rompen layout;
- responsive `390x760`;
- consola sin errores ni warnings relevantes.

Si puedes crear datos QA, limpialos al cierre. Si no limpias datos por reglas terminales, documentalo.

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

Actualizar `docs/VetLite_QA_Test_Cases.xlsx` solo si agregas casos manuales concretos del dashboard frontend.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_29_2_FRONTEND_DASHBOARD_OPERATIVO_HANDOFF.md
```

Formato:

```md
# Hito 29.2 - Frontend dashboard operativo

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_29_2_FRONTEND_DASHBOARD_OPERATIVO_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(frontend): add operational dashboard summary
```
