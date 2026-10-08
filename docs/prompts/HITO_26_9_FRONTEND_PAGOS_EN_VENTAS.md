# Hito 26.9 - Frontend de Pagos en Ventas

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo e implementa la UI de pagos/abonos dentro de la
pantalla `/sales`, usando el backend de pagos del Hito 26.8.

No implementes caja diaria, pasarelas de pago, tarjetas reales, boletas,
facturas, SII ni comprobantes tributarios.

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
Test-Path backend/src/payments/payments.controller.ts
Test-Path frontend/src/pages/SalesPage.tsx
Test-Path frontend/src/api/vetlite-api.ts
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa
ruta. No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_8_BACKEND_BASE_PAGOS_HANDOFF.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/ROADMAP.md`
- `backend/src/payments/dto/create-payment.dto.ts`
- `backend/src/payments/dto/payment-response.dto.ts`
- `backend/src/sales/dto/sale-response.dto.ts`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/SalesPage.tsx`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/styles.css`

## Contexto actual

Backend ya existe:

- `GET /sales/:id/payments`
- `POST /sales/:id/payments`
- `POST /payments/:id/void`

Ventas ya exponen:

- `paidCents`
- `balanceCents`
- `paymentCount`
- `hasVoidedPayments`

Reglas backend:

- pagos permitidos en `PENDING` y `CONFIRMED`;
- pagos bloqueados en `DRAFT`, `CANCELLED` y `VOIDED`;
- sobrepago bloqueado;
- anulacion de pago solo `ADMIN`;
- pagos no mueven inventario;
- pago `CARD` no procesa tarjetas ni debe guardar numero completo.

## Objetivo

Hacer que `/sales` permita:

- ver saldo pagado y pendiente;
- listar pagos de una venta;
- registrar pago total o abono;
- anular pago como ADMIN;
- mostrar errores claros de sobrepago, estado no permitido, permisos y datos de
  tarjeta prohibidos;
- mantener textos claros de MVP interno: "No procesa tarjetas ni emite documento
  tributario".

## Alcance UI

### Cliente API frontend

Agregar tipos y funciones en `frontend/src/api/vetlite-api.ts`:

- `PaymentMethod`
- `Payment`
- `PaymentInput`
- `listSalePayments`
- `createSalePayment`
- `voidPayment`

Mantener el cliente tipado y alineado con DTO backend.

### Detalle de venta

En `SalesPage.tsx`, dentro del detalle:

- mostrar `paidCents`, `balanceCents`, `paymentCount` y si hay pagos anulados;
- mostrar chip o estado visual:
  - "Sin pago";
  - "Pago parcial";
  - "Pagada";
  - "Con pagos anulados" cuando aplique.
- mostrar tabla/lista de pagos:
  - fecha;
  - metodo;
  - monto;
  - referencia opcional, idealmente resumida;
  - estado activo/anulado;
  - accion anular si corresponde.

### Registrar pago

Agregar boton "Registrar pago" o "Registrar abono" cuando:

- venta esta `PENDING` o `CONFIRMED`;
- `balanceCents > 0`.

Formulario:

- monto en pesos/moneda visible, convertido a cents;
- metodo: Efectivo, Tarjeta, Transferencia, Otro;
- fecha opcional;
- referencia opcional;
- notas opcionales;
- boton rapido "Pagar saldo" que precargue el saldo pendiente.

Mensajes:

- para tarjeta: "Registro interno. No ingreses numeros completos de tarjeta.";
- para caja: "Caja diaria se implementara en un hito posterior.";

### Anular pago

Permitir `ADMIN` anular pagos activos:

- modal con motivo obligatorio;
- al anular, refrescar venta y pagos;
- mostrar que el saldo se recalcula.

Para `STAFF`:

- ocultar o deshabilitar accion de anulacion;
- si backend devuelve 403, mostrar mensaje claro.

## Reglas de seguridad y privacidad

- No guardar datos de tarjeta en frontend.
- No sugerir ingresar numeros de tarjeta.
- No exponer tokens, passwordHash, storageKey ni metadata tecnica.
- No guardar referencia/notas en ActivityLog manualmente; backend ya audita con
  flags.
- Si muestras referencia, mostrarla como texto acotado. No hacer mascaras
  complejas en este hito salvo que sea trivial.

## Reglas de negocio UI

- No calcular saldo como fuente de verdad; usar `sale.paidCents` y
  `sale.balanceCents` desde backend.
- La UI puede previsualizar, pero backend decide.
- Si backend responde `PAYMENT_OVERPAYMENT`, mostrar:
  "El pago supera el saldo pendiente."
- Si responde `PAYMENT_SALE_STATUS_NOT_ALLOWED`, mostrar:
  "Esta venta no permite registrar pagos en su estado actual."
- Si responde `PAYMENT_CARD_DATA_FORBIDDEN`, mostrar:
  "No ingreses numeros completos de tarjeta."
- No tocar stock.
- No cambiar estado de venta automaticamente desde el frontend.

## Documentacion y QA Excel

Actualizar:

- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

Agregar casos H26.9:

- ver saldo en detalle de venta;
- registrar abono;
- pagar saldo completo;
- bloquear sobrepago;
- bloquear numero completo de tarjeta;
- anular pago como ADMIN;
- bloquear anulacion STAFF;
- responsive y mensajes claros.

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
- abrir `/sales`;
- crear o reutilizar venta pagable;
- registrar abono;
- registrar pago de saldo;
- verificar saldo visual;
- intentar sobrepago si es razonable;
- anular pago como ADMIN;
- probar responsive `390x760`;
- consola sin errores.

QA permisos:

- probar anulacion como STAFF por UI o API si es viable;
- si no se prueba en navegador, documentar cobertura por regression/backend.

Final:

```powershell
git diff --check
git status --short
```

## Reglas estrictas

- No crear migraciones.
- No modificar Prisma.
- No implementar caja diaria.
- No implementar pasarela.
- No guardar ni pedir tarjeta real.
- No implementar SII.
- No emitir boleta/factura.
- No tocar `.env`.
- No hacer commit.
- No hacer busquedas amplias fuera del workspace obligatorio.

## Criterios de exito

- `/sales` muestra pagos/saldo.
- Se registran pagos desde UI.
- Se anulan pagos desde UI como ADMIN.
- Errores principales tienen mensajes claros.
- Tests obligatorios pasan.
- QA Excel actualizado.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_9_FRONTEND_PAGOS_EN_VENTAS_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.9 - Frontend de Pagos en Ventas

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
`feat(frontend): add sale payments UI`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_9_FRONTEND_PAGOS_EN_VENTAS_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
