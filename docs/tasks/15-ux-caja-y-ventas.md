# 15 · UX de caja y ventas (observaciones de la QA)

- Estado: integrada (`9d72208`, fast-forward en `main`, sin push; prueba manual con datos `QA-MANUAL-*` pendiente)
- Fase: paralela
- Ejecutor: free
- Depende de: 12
- Rama: fix/cash-sales-ux
- SHA base: `a39c4de`
- Asignada a: Claude (sesión del 2026-10-23)

## Objetivo
La caja y las ventas muestran información correcta y comprensible, y piden confirmación antes de acciones que mueven stock o dinero.

## Alcance
- `CashRegisterPage.tsx`:
  - "Abierta por" y "Apertura por" muestran el nombre del usuario, no `openedById`. Si la API no lo entrega, pedir al coordinador el cambio de contrato antes de tocar el backend;
  - la tarjeta superior de una caja abierta muestra el efectivo esperado calculado (hoy "$0", porque `expectedCashCents` es nulo mientras está abierta);
  - los montos de arqueo usan los decimales de la moneda (CLP sin decimales: no proponer "617.25").
- `SalesPage.tsx`:
  - diálogo de confirmación antes de "Confirmar" una venta, que muestre si moverá stock;
  - quitar el texto obsoleto "Caja diaria se implementará en un hito posterior" del diálogo de pago;
  - los errores muestran el mensaje en lenguaje claro sin el código técnico (`CASH_SESSION_REQUIRED`) como texto visible.

## Fuera de alcance (no tocar)
- Cálculos de caja o pagos en el backend (solo presentación).
- El campo de descuento (tarjeta 12).

## Criterios de aceptación
- [x] Ningún ID interno visible en la caja.
- [x] La tarjeta superior y el detalle de una caja abierta muestran el mismo efectivo esperado.
- [x] El arqueo en CLP propone y acepta enteros.
- [x] Confirmar una venta pide confirmación; cancelar el diálogo no confirma.
- [x] Frontend: `npm run lint` y `npm run build` en verde; revisión en navegador en escritorio y 375 px. (Con Playwright y API simulada; la verificación manual con datos `QA-MANUAL-*` queda pendiente del inicio de sesión del usuario.)

## Pruebas requeridas
- Verificación manual con datos `QA-MANUAL-*` en local (abrir caja, abono, confirmar venta, cerrar caja) y capturas sin secretos.

## Recursos exclusivos
- `CashRegisterPage.tsx` y `SalesPage.tsx`.

## Contexto
- Informe de la QA manual (observaciones de R10 y R11).

## Entrega (la completa el trabajador)
- SHA final: el commit de la rama `fix/cash-sales-ux` que cierra esta tarjeta.
- Archivos tocados:
  - `CashRegisterPage.tsx`: nombres desde `GET /users/professionals` (sin cambio de contrato; usuario actual por la sesión; si no está activo se muestra "Usuario inactivo"); la tarjeta superior usa `currentExpectedCashCents` del reporte de la caja abierta; el arqueo usa los decimales de la moneda (`Intl` → CLP 0) para proponer, validar y el `step` del campo;
  - `SalesPage.tsx`: diálogo "Confirmar venta" con total, ítems y aviso de stock (qué productos descuenta o "no mueve stock"); "Volver" no confirma; se quitó el texto obsoleto de "Caja diaria…";
  - `resource-utils.tsx`: `FormAlert` y `ErrorState` ya no muestran el código técnico; queda en `data-error-code` para soporte (afecta a toda la app, de forma consistente);
  - e2e: `tests/e2e/support/mock-api.ts` y `support/cash-sales-fixtures.ts` (API simulada, datos ficticios), `cash-sales-ux.spec.ts` (nuevo) y `no-preselected-records.spec.ts` (usa el helper).
- Comandos ejecutados y resultado:
  - `npm run lint` y `npm run build` del frontend: verdes;
  - `npx playwright test`: 5/5;
  - revisión temporal con Playwright (borrada después): caja y diálogo de confirmación en 1280 px y 375 px, sin overflow horizontal ni errores de consola.
- Riesgos, dudas y decisiones pendientes:
  - Un cajero desactivado aparece como "Usuario inactivo". Si se quiere su nombre, la opción es que la API de caja entregue `openedByName`/`closedByName` (cambio de contrato, requiere decisión).
  - Si el efectivo esperado de una caja tiene centavos (datos antiguos en CLP), el arqueo propone el monto redondeado y la diferencia exige nota.
  - Observación previa: en 375 px el encabezado fijo tapa el título de los diálogos.
