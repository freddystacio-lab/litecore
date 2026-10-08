# Hito 26.13 - QA global del flujo comercial

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito cruza varios modulos ya implementados: productos, inventario, cotizaciones, ventas, pagos, caja diaria, atenciones, auditoria y frontend. No es un hito para codear rapido; es para validar reglas de negocio, detectar inconsistencias y corregir solo bugs bloqueantes o claramente acotados.

## Workspace obligatorio

Usa este workspace:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No trabajes en:

```text
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Antes de hacer cualquier cambio, confirma que estas en el repo correcto leyendo:

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/INVENTORY_MODEL.md`
- `docs/OPERATIONAL_LINKS_MODEL.md`
- `docs/handoffs/HITO_26_11_BACKEND_CAJA_DIARIA_HANDOFF.md`
- `docs/handoffs/HITO_26_12_FRONTEND_CAJA_DIARIA_HANDOFF.md`

## Objetivo

Validar de punta a punta que el flujo comercial MVP de LiteCore/VetLite funcione coherentemente:

- Productos e inventario.
- Cotizaciones.
- Atenciones con servicios/productos.
- Ventas.
- Pagos.
- Caja diaria.
- Dashboard/resumenes relacionados.
- Auditoria y privacidad.
- Frontend responsive.

La prioridad es encontrar errores reales de integracion, no agregar funcionalidades nuevas.

## Alcance

Este hito es principalmente QA e integracion.

Puedes hacer cambios de codigo solo si encuentras un bug bloqueante, una inconsistencia clara o un mensaje de error que impida validar el flujo. Si corriges algo, mantenlo muy pequeno y documentalo.

No agregues nuevos modelos Prisma salvo que encuentres una imposibilidad real y antes documentes claramente el motivo en el handoff.

No cambies reglas de negocio grandes. Si detectas una mejora importante pero no bloqueante, dejala como pendiente documentado.

## Flujo minimo a validar

### 1. Preparacion

- Levantar Docker/PostgreSQL si hace falta.
- Ejecutar seed demo con password temporal local, sin escribir secretos en `.env`.
- Verificar que no queden procesos viejos en puertos usados por QA.

### 2. Verificaciones base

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

En frontend:

```powershell
npm.cmd run lint
npm.cmd run build
```

### 3. Flujo de inventario

Validar por API y, si es posible, por UI:

- Crear producto con control de stock.
- Ingresar stock.
- Ajustar stock.
- Confirmar que stock nunca se edita directo desde producto.
- Confirmar movimientos con `stockBefore`, `quantityDelta`, `stockAfter`, usuario y fecha.
- Confirmar alertas de bajo/sin stock si corresponde.

### 4. Flujo de cotizacion

Validar:

- Crear cotizacion con item `PRODUCT`.
- Crear cotizacion mixta con `PRODUCT`, `SERVICE` y `MANUAL`.
- Confirmar que cotizacion no mueve stock.
- Generar PDF no tributario.
- Confirmar que PDF/listado no expone `storageKey`, snapshot completo ni secretos.

### 5. Flujo de venta directa

Validar:

- Crear venta directa con producto stock-controlado.
- Confirmar venta.
- Confirmar que se genera movimiento `SALE_OUT`.
- Confirmar que stock baja solo al confirmar venta, no antes.
- Registrar pago.
- Confirmar saldo derivado.

### 6. Flujo de caja diaria

Validar:

- Abrir caja diaria como ADMIN.
- Registrar pago en venta mientras caja esta abierta.
- Confirmar que el pago queda asociado a la caja abierta.
- Crear movimiento administrativo de entrada/salida.
- Ver reporte de caja.
- Cerrar caja.
- Confirmar que no se pueden agregar pagos/movimientos a caja cerrada.
- Confirmar que el cierre exige nota si hay diferencia.

### 7. Flujo desde atencion

Validar:

- Crear o iniciar una atencion.
- Agregar producto usado en atencion.
- Confirmar movimiento de inventario por uso en atencion.
- Crear venta desde atencion si el backend/frontend ya lo soporta.
- Confirmar que no se descuenta dos veces el producto ya consumido en la atencion.
- Completar o cancelar la atencion y validar bloqueos terminales.

### 8. Permisos

Validar al menos:

- ADMIN puede ejecutar acciones criticas.
- STAFF puede leer lo permitido.
- STAFF no puede abrir/cerrar caja ni ejecutar acciones administrativas no permitidas.
- STAFF no asignado no puede modificar atenciones ajenas.

### 9. Auditoria y privacidad

Revisar que `SystemEvent` y `ActivityLog` no guarden:

- JWT plano.
- `passwordHash`.
- `storageKey`.
- Base64 o contenido de archivos.
- Datos completos de medicamentos, indicaciones, notas clinicas, diagnostico o tratamiento.
- Numeros completos de tarjeta.
- Snapshots completos cuando solo corresponde metadata segura.

### 10. Frontend

Validar en navegador:

- Login admin.
- `/products`
- `/quotes`
- `/sales`
- `/cash-register`
- `/work-sessions`
- Dashboard si muestra resumen relacionado.
- Responsive aproximado `390x760`.
- Consola sin errores ni warnings relevantes.

## Excel QA

Actualizar `docs/VetLite_QA_Test_Cases.xlsx` si agregas o ajustas casos.

Como minimo, revisar que existan casos para:

- Inventario.
- Cotizaciones.
- Ventas.
- Pagos.
- Caja diaria.
- Flujo integrado comercial.

Si agregas casos nuevos para este hito, usa ids tipo:

```text
H26.13-001
H26.13-002
...
```

Incluye columnas utiles para que Jorge pueda probar manualmente despues:

- Modulo.
- Caso de uso.
- Precondiciones.
- Pasos.
- Resultado esperado.
- Resultado obtenido.
- Estado.
- Comentarios.

## Documentacion a actualizar

Si todo pasa sin cambios funcionales, actualiza solo documentacion de cierre:

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`

Si corriges bugs, documenta exactamente que cambiaste y por que.

## Entrega obligatoria

No pegues un resumen gigante en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_26_13_QA_GLOBAL_FLUJO_COMERCIAL_HANDOFF.md
```

Ese handoff debe seguir este formato:

```md
# Hito 26.13 - QA global del flujo comercial

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_26_13_QA_GLOBAL_FLUJO_COMERCIAL_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

Si no hubo cambios funcionales:

```text
test: validate commercial flow end to end
```

Si hubo correcciones funcionales pequenas:

```text
fix: stabilize commercial flow integration
```
