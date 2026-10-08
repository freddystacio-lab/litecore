# Hito 26.12 - Frontend de Caja diaria

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa la pantalla frontend de caja diaria
usando el backend del Hito 26.11.

No implementes pasarelas, SII, documentos tributarios, multi-caja, rol
`CASHIER` ni cambios Prisma/backend salvo ajustes menores de tipos si fueran
estrictamente necesarios.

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
Test-Path docs/handoffs/HITO_26_11_BACKEND_CAJA_DIARIA_HANDOFF.md
Test-Path frontend/src/pages/SalesPage.tsx
Test-Path frontend/src/api/vetlite-api.ts
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa
ruta. No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_11_BACKEND_CAJA_DIARIA_HANDOFF.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/ROADMAP.md`
- `backend/src/cash-sessions/cash-sessions.controller.ts`
- `backend/src/cash-sessions/cash-movements.controller.ts`
- `backend/src/cash-sessions/dto/cash-session-response.dto.ts`
- `backend/src/cash-sessions/dto/cash-session-request.dto.ts`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/SalesPage.tsx`
- `frontend/src/config/navigation-registry.ts`
- `frontend/src/styles.css`

## Contexto actual

Backend ya existe:

- `GET /cash-sessions/current`
- `GET /cash-sessions`
- `GET /cash-sessions/:id`
- `POST /cash-sessions/open`
- `POST /cash-sessions/:id/close`
- `POST /cash-sessions/:id/movements`
- `POST /cash-movements/:id/void`
- `GET /cash-sessions/:id/report`

Reglas backend:

- una sola caja `OPEN`;
- pagos requieren caja abierta;
- `CASH` suma efectivo esperado;
- `CARD`, `BANK_TRANSFER`, `OTHER` se reportan pero no suman efectivo fisico;
- caja cerrada es terminal;
- `ADMIN` abre/cierra/mueve/anula movimientos;
- `STAFF` puede consultar.

## Objetivo

Crear pantalla `/cash-register` o `/cash-sessions` para:

- ver caja actual;
- abrir caja;
- registrar movimiento administrativo;
- anular movimiento administrativo;
- cerrar caja;
- ver reporte/resumen;
- listar historial corto de cajas.

Preferencia de ruta visible: `/cash-register`.

## Cliente API frontend

Agregar tipos y funciones en `frontend/src/api/vetlite-api.ts`:

- `CashSessionStatus`
- `CashMovementType`
- `CashSessionSummary`
- `CashSessionDetail`
- `CashMovement`
- `CashSessionReport`
- `getCurrentCashSession`
- `listCashSessions`
- `getCashSession`
- `getCashSessionReport`
- `openCashSession`
- `closeCashSession`
- `createCashMovement`
- `voidCashMovement`

Mantener nombres internos claros y sin mezclar con ventas/pagos.

## Navegacion

Agregar item de menu:

- label visible: `Caja`
- modulo: `sales` por ahora, ya que caja depende de ventas/pagos.
- icono adecuado de lucide si existe.
- ruta `/cash-register`.

No cambiar labels VetLite ni presets.

## Pantalla

Crear `frontend/src/pages/CashRegisterPage.tsx`.

### Estado sin caja abierta

Mostrar:

- mensaje claro: "No hay caja abierta".
- boton `Abrir caja` solo si `ADMIN`.
- para `STAFF`, explicar que un administrador debe abrir caja para poder cobrar.

Formulario abrir caja:

- fondo inicial;
- observacion opcional;
- validacion monto no negativo.

### Caja abierta

Mostrar:

- estado `OPEN`;
- fecha/hora de apertura;
- usuario/ID si viene disponible;
- fondo inicial;
- efectivo esperado actual;
- pagos por metodo;
- movimientos administrativos;
- botones:
  - `Registrar movimiento` solo ADMIN;
  - `Cerrar caja` solo ADMIN;
  - `Refrescar`.

### Movimientos administrativos

Formulario:

- tipo:
  - ingreso administrativo;
  - retiro administrativo;
  - gasto menor;
  - correccion ingreso;
  - correccion egreso;
- monto;
- motivo obligatorio;
- nota opcional.

Anulacion:

- solo ADMIN;
- motivo obligatorio;
- no permitir visualmente si caja cerrada o movimiento ya anulado.

### Cierre

Formulario:

- efectivo contado;
- diferencia previsualizada si se puede calcular desde reporte;
- nota obligatoria si diferencia distinta de cero;
- confirmar cierre.

Despues de cerrar:

- mostrar reporte cerrado;
- bloquear acciones;
- indicar que pagos/movimientos posteriores requieren nueva caja.

### Historial

Mostrar lista simple de ultimas cajas:

- apertura;
- cierre;
- estado;
- esperado;
- contado;
- diferencia.

Permitir seleccionar una caja para ver detalle/reporte.

## Mensajes de error

Agregar mensajes claros en `resource-utils` si aplica:

- `CASH_SESSION_ALREADY_OPEN`: "Ya existe una caja abierta."
- `CASH_SESSION_REQUIRED`: "Debes abrir caja antes de registrar pagos."
- `CASH_SESSION_CLOSED`: "La caja ya esta cerrada."
- `CASH_SESSION_CLOSING_NOTE_REQUIRED`: "Agrega una nota para explicar la diferencia de caja."
- `CASH_MOVEMENT_ALREADY_VOIDED`: "El movimiento ya fue anulado."
- `PAYMENT_CASH_SESSION_CLOSED`: "No se puede anular un pago asociado a una caja cerrada."

## Seguridad y privacidad

- No mostrar notas completas en tablas si son largas; detalle puede mostrarlas
  de forma acotada.
- No mostrar referencias completas de pago en el reporte si el backend las
  devuelve en algun momento.
- No exponer tokens, passwordHash, storageKey ni metadata tecnica.
- Mantener textos claros: caja interna, no documento tributario.

## QA Excel

Actualizar:

- `docs/VetLite_QA_Test_Cases.xlsx`

Agregar casos H26.12:

- abrir caja desde UI;
- ver caja actual;
- crear ingreso administrativo;
- crear egreso/gasto menor;
- anular movimiento;
- cerrar caja sin diferencia;
- cerrar caja con diferencia y nota;
- STAFF sin permisos de mutacion;
- responsive;
- mensaje si no hay caja para cobrar.

## Documentacion a actualizar

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/CASH_REGISTER_MODEL.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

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

- levantar backend temporal en puerto libre con `AUTH_ENABLED=1`;
- levantar frontend temporal;
- login ADMIN;
- abrir `/cash-register`;
- abrir caja;
- registrar movimiento que suma;
- registrar movimiento que resta;
- cerrar caja;
- verificar reporte visual;
- probar responsive `390x760`;
- consola sin errores.

QA permisos:

- probar STAFF por UI o API para mutaciones bloqueadas.

Final:

```powershell
git diff --check
git status --short
```

## Reglas estrictas

- No modificar Prisma.
- No crear migraciones.
- No implementar pasarela.
- No guardar datos de tarjeta.
- No implementar SII.
- No emitir boleta/factura.
- No implementar multi-caja.
- No crear rol `CASHIER`.
- No tocar `.env`.
- No hacer commit.
- No hacer busquedas amplias fuera del workspace obligatorio.

## Criterios de exito

- Pantalla de caja existe y es usable.
- ADMIN abre/cierra caja y crea/anula movimientos.
- STAFF no muta caja.
- Reporte visual muestra pagos por metodo y efectivo esperado.
- Tests obligatorios pasan.
- QA Excel actualizado.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_12_FRONTEND_CAJA_DIARIA_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.12 - Frontend de Caja diaria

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
`feat(frontend): add cash register screen`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_12_FRONTEND_CAJA_DIARIA_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
