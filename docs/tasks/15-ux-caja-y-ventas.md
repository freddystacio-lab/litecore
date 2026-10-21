# 15 · UX de caja y ventas (observaciones de la QA)

- Estado: pendiente
- Fase: paralela
- Ejecutor: free
- Depende de: 12
- Rama: fix/cash-sales-ux
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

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
- [ ] Ningún ID interno visible en la caja.
- [ ] La tarjeta superior y el detalle de una caja abierta muestran el mismo efectivo esperado.
- [ ] El arqueo en CLP propone y acepta enteros.
- [ ] Confirmar una venta pide confirmación; cancelar el diálogo no confirma.
- [ ] Frontend: `npm run lint` y `npm run build` en verde; revisión en navegador en escritorio y 375 px.

## Pruebas requeridas
- Verificación manual con datos `QA-MANUAL-*` en local (abrir caja, abono, confirmar venta, cerrar caja) y capturas sin secretos.

## Recursos exclusivos
- `CashRegisterPage.tsx` y `SalesPage.tsx`.

## Contexto
- Informe de la QA manual (observaciones de R10 y R11).

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
