# Hito 26.7 - Frontend MVP de Ventas

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa la primera pantalla frontend de Ventas
usando el backend `/sales` ya existente. El alcance es venta interna MVP sin
pagos, sin caja, sin comprobante tributario y sin SII.

La regla central: una venta `DRAFT` o `PENDING` no mueve stock. El stock se
mueve solo cuando se confirma la venta y el backend crea movimientos
`SALE_OUT`. Una venta confirmada anulada por ADMIN debe revertir stock con
`SALE_VOID`.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Ni:

`C:\Users\jorge\OneDrive\Documentos\LitePage Flutter`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/CHAT_HANDOFF.md
Test-Path backend/src/sales/sales.controller.ts
Test-Path frontend/src/api/vetlite-api.ts
Test-Path frontend/src/App.tsx
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa
ruta. No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/OPERATIONAL_LINKS_MODEL.md`
- `docs/INVENTORY_MODEL.md`
- `docs/ROADMAP.md`
- `backend/src/sales/sales.controller.ts`
- `backend/src/sales/dto/create-sale.dto.ts`
- `backend/src/sales/dto/sale-response.dto.ts`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/QuotesPage.tsx`
- `frontend/src/pages/ProductsInventoryPage.tsx`
- `frontend/src/pages/WorkSessionsPage.tsx`
- `frontend/src/config/navigation-registry.ts`

## Contexto actual

Backend de ventas ya existe desde Hito 26.1:

- `GET /sales`
- `GET /sales/:id`
- `POST /sales`
- `POST /sales/from-quote/:quoteId`
- `POST /sales/from-work-session/:workSessionId`
- `POST /sales/:id/confirm`
- `POST /sales/:id/cancel`
- `POST /sales/:id/void`

El backend ya valida permisos, estados, stock, snapshots, auditoria segura y
business flag `salesModuleEnabled`.

Frontend todavia no tiene pantalla operativa de Ventas.

## Objetivo

Crear una pantalla `/sales` funcional para:

- listar ventas;
- ver detalle;
- crear venta directa con items `PRODUCT`, `SERVICE` y `MANUAL`;
- crear venta desde cotizacion aceptada si el flujo UI lo permite de forma
  simple;
- crear venta desde atencion completada si el flujo UI lo permite de forma
  simple;
- confirmar venta;
- cancelar venta `DRAFT`/`PENDING`;
- anular venta confirmada como ADMIN;
- mostrar claramente que pagos/caja vienen despues.

## Alcance funcional MVP

### Navegacion

- Agregar item de menu Ventas si el modulo `sales` esta habilitado.
- Ruta sugerida: `/sales`.
- Mantener labels visibles VetLite/preset.
- No renombrar internamente todo el proyecto.

### Cliente API frontend

Agregar funciones tipadas en `frontend/src/api/vetlite-api.ts` para:

- listar ventas;
- obtener detalle;
- crear venta directa;
- crear desde cotizacion;
- crear desde atencion;
- confirmar;
- cancelar;
- anular.

Usar los tipos del backend como referencia, pero mantenerlos simples y seguros.

### Pantalla principal

Crear `frontend/src/pages/SalesPage.tsx`.

Debe incluir:

- resumen visual simple de ventas por estado;
- tabla/listado de ventas;
- filtros por estado, busqueda y rango de fechas si el backend lo soporta;
- boton "Nueva venta";
- boton "Ver detalle";
- estados visibles: `DRAFT`, `PENDING`, `CONFIRMED`, `CANCELLED`, `VOIDED`;
- total, moneda, numero, fecha, cliente/sujeto si existen, origen y cantidad
  de items.

### Crear venta directa

Formulario MVP:

- cliente opcional;
- sujeto/mascota opcional;
- fecha de venta opcional si backend lo soporta;
- items:
  - producto desde catalogo;
  - servicio desde catalogo;
  - item manual con descripcion y precio;
- cantidad positiva;
- precio no negativo donde corresponda;
- total calculado visualmente, pero backend manda el total real;
- estado inicial `DRAFT` o `PENDING` segun DTO backend.

Para productos:

- permitir buscar por nombre, codigo interno o barcode;
- mostrar stock actual, unidad y si controla stock;
- aclarar: "El stock se descuenta al confirmar la venta".

### Detalle de venta

Debe mostrar:

- numero;
- estado;
- cliente/sujeto;
- origen: directa, cotizacion o atencion;
- items con snapshots;
- subtotal/total;
- si los productos movieron stock;
- fechas de creacion/confirmacion/anulacion;
- usuario/responsable si viene en respuesta;
- mensajes claros.

Acciones:

- `Confirmar` si la venta puede confirmarse;
- `Cancelar` si esta `DRAFT`/`PENDING`;
- `Anular` si esta `CONFIRMED` y el usuario es `ADMIN`;
- acciones bloqueadas en `CANCELLED`/`VOIDED`.

### Integraciones simples

Si es razonable y no infla el hito:

- en `/quotes`, agregar accion "Crear venta" para cotizaciones `ACCEPTED`;
- en `/work-sessions`, agregar accion "Crear venta" para atenciones
  `COMPLETED`.

Si se vuelve grande, deja estas dos integraciones documentadas como siguiente
hito y enfocate en `/sales`.

## Reglas de seguridad y privacidad

- No mostrar `passwordHash`, tokens, `storageKey`, snapshots completos
  innecesarios ni metadata tecnica.
- No guardar datos sensibles en frontend.
- No implementar pagos ni datos de tarjetas.
- No inventar boleta/factura.
- Textos visibles deben indicar "venta interna" o equivalente cuando sea
  necesario.
- STAFF debe respetar permisos backend; si recibe 403, mostrar mensaje claro.

## Reglas de stock

- La UI no debe modificar stock directamente.
- Confirmar venta debe delegar todo al backend.
- Si backend responde `STOCK_NOT_ENOUGH`, mostrar mensaje simple:
  "Stock insuficiente para confirmar esta venta. Revisa cantidades o ajusta inventario."
- Si venta viene desde atencion, no duplicar descuento de productos ya usados
  en `WorkSessionProduct`.

## Documentacion y QA Excel

Actualizar:

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/OPERATIONAL_LINKS_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`

Actualizar tambien:

- `docs/VetLite_QA_Test_Cases.xlsx`

Agregar casos de prueba del hito 26.7, idealmente en la hoja existente de
Ventas/Pagos/Caja o una hoja nueva si queda mas ordenado. Debe incluir:

- crear venta directa con producto;
- crear venta directa con servicio;
- crear venta con item manual;
- confirmar venta con stock suficiente;
- confirmar venta con stock insuficiente;
- cancelar borrador/pendiente;
- anular venta confirmada como ADMIN;
- bloqueo de anulacion para STAFF;
- verificar que `DRAFT/PENDING` no mueven stock;
- verificar `SALE_OUT` al confirmar;
- verificar `SALE_VOID` al anular;
- responsive y mensajes de error.

Si no puedes editar visualmente el Excel, actualizalo estructuralmente y deja
documentado como lo verificaste.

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

QA navegador:

- levantar backend temporal en puerto libre;
- levantar frontend temporal en puerto libre;
- login ADMIN;
- navegar a `/sales`;
- crear venta directa;
- confirmar venta;
- comprobar cambio visual de estado;
- probar error de stock insuficiente si es razonable;
- probar responsive `390x760`;
- consola sin errores.

QA permisos:

- probar al menos una accion restringida con STAFF o confirmar que regression
  ya cubre el caso.

Final:

```powershell
git diff --check
git status --short
```

## Reglas estrictas

- No crear migraciones.
- No modificar Prisma.
- No implementar pagos.
- No implementar caja.
- No implementar documentos tributarios.
- No integrar SII.
- No integrar pasarelas de pago.
- No tocar `.env`.
- No hacer commit.
- No hacer busquedas amplias fuera del workspace obligatorio.

## Criterios de exito

- `/sales` existe y es usable.
- Ventas directas se crean desde UI.
- Confirmar/cancelar/anular funcionan segun estado y rol.
- Stock solo cambia por backend al confirmar/anular.
- UI muestra mensajes claros.
- Tests obligatorios pasan.
- QA Excel actualizado.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_7_FRONTEND_VENTAS_MVP_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.7 - Frontend MVP de Ventas

## Que hizo
- ...

## Archivos modificados
- ...

## Comandos ejecutados
- ...

## Resultados/pruebas
- ...

## Problemas o dudas
- ...

## Commit sugerido
`feat(frontend): add sales MVP screen`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_7_FRONTEND_VENTAS_MVP_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
