# Hito 29.3 - QA integral dashboard operativo

## RAZONAMIENTO RECOMENDADO

MEDIO-ALTO.

Este hito es QA de metricas agregadas, permisos y UI. No debe agregar funcionalidades nuevas salvo fixes acotados si encuentra bugs reales.

## Workspace obligatorio

Usa este workspace:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No trabajes en:

```text
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Antes de editar o probar, confirma que estas en el repo correcto leyendo:

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/REPORTS_DASHBOARD_MODEL.md`
- `docs/REPORTING_AND_METRICS.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/handoffs/HITO_29_1_BACKEND_DASHBOARD_OPERATIVO_HANDOFF.md`
- `docs/handoffs/HITO_29_2_FRONTEND_DASHBOARD_OPERATIVO_HANDOFF.md`
- `backend/src/reports/`
- `frontend/src/pages/DashboardPage.tsx`
- `frontend/src/api/vetlite-api.ts`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Objetivo

Validar integralmente el dashboard operativo:

- backend `GET /reports/dashboard`;
- frontend `/`;
- permisos `ADMIN`/`STAFF`;
- datos agregados de caja, ventas, pagos, inventario, operaciones y notificaciones;
- privacidad de respuesta y render;
- responsive basico.

No implementar nuevas funcionalidades.
No crear migraciones.
No cambiar Prisma salvo bug critico comprobado.
No redisenar la UI.

## QA backend requerida

Ejecutar suite completa y, si hace falta, pruebas HTTP dirigidas para confirmar:

- `ADMIN` obtiene dashboard completo.
- `STAFF` obtiene variante acotada.
- Sin token recibe `401`.
- Ventas confirmadas cuentan como venta confirmada.
- Ventas pendientes no cuentan como ingreso confirmado.
- Pagos anulados no cuentan como pago activo.
- Caja abierta muestra efectivo esperado solo si el backend lo entrega para el rol.
- Diferencia de caja cerrada no aparece para rol sin permiso.
- Inventario no expone costos ni margenes.
- Notificaciones se agregan sin metadata sensible.
- `date=YYYY-MM-DD` funciona.
- Fecha invalida responde error controlado.

## QA frontend requerida

Con API real y login real:

- Login `ADMIN`.
- Dashboard carga en `/`.
- Filtro de fecha funciona.
- Boton refrescar funciona.
- Caja, ventas/pagos, inventario, operaciones y notificaciones renderizan sin romper.
- Campos no disponibles por rol muestran texto claro, no `null`.
- Error de dashboard permite reintentar.
- Responsive `390x760` sin overflow horizontal global.
- Consola del navegador sin errores ni warnings relevantes.

Si puedes crear un usuario `STAFF` temporal para validar UI acotada, hazlo y limpialo al cierre. Si no lo haces, documenta por que.

## Privacidad

Revisar que ni API ni UI expongan:

- `passwordHash`;
- JWT plano;
- `storageKey`;
- snapshots completos;
- metadata sensible;
- notas clinicas;
- diagnostico;
- tratamiento;
- referencias completas de pago;
- costos/margen a roles no autorizados.

## Excel QA

Actualizar `docs/VetLite_QA_Test_Cases.xlsx` con una hoja o bloque para:

```text
Hito 29 Dashboard
```

Agregar casos manuales concretos para:

- carga admin;
- carga staff;
- fecha invalida;
- ventas/pagos;
- caja;
- inventario;
- notificaciones;
- responsive;
- privacidad.

La hoja debe incluir al menos:

- ID;
- Modulo;
- Caso;
- Pasos;
- Resultado esperado;
- Resultado obtenido;
- Comentarios.

No necesitas llenar resultados manuales finales del usuario; deja campos editables para que Jorge pueda probar despues.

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

Actualizar solo si corresponde:

- `README.md`
- `docs/REPORTS_DASHBOARD_MODEL.md`
- `docs/REPORTING_AND_METRICS.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_29_3_QA_DASHBOARD_OPERATIVO_HANDOFF.md
```

Formato:

```md
# Hito 29.3 - QA integral dashboard operativo

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_29_3_QA_DASHBOARD_OPERATIVO_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

Si solo hay documentacion/Excel:

```text
test: validate operational dashboard
```

Si hay fix funcional acotado:

```text
fix(reports): correct dashboard qa findings
```
