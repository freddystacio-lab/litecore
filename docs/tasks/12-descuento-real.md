# 12 · Descuento real en cotizaciones y ventas

- Estado: pendiente
- Fase: base (secuencial)
- Ejecutor: codex-xhigh (reglas de dinero)
- Depende de: 11
- Rama: feat/quote-sale-discount
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
Un ADMIN puede aplicar un descuento a una cotización o venta y el total refleja ese descuento en la pantalla, el PDF, los pagos, la caja y los reportes (D9).

## Reglas confirmadas por el usuario (2026-10-21)
- Alcance: cotizaciones y ventas; una venta creada desde una cotización hereda su descuento.
- Tipo: monto fijo en la moneda del negocio (sin porcentaje).
- Permiso: solo ADMIN aplica o cambia el descuento; STAFF lo ve.
- Tope: no puede superar el subtotal (el total nunca es negativo, coherente con `Quote_total_consistency_check` y `Sale_total_consistency_check`).

## Alcance
- Backend:
  - `quotes.service.ts` y `sales.service.ts`: hoy `discountCents` se fija en 0 al calcular totales;
  - DTOs de crear y editar cotización y venta: campo `discountCents` validado;
  - permiso ADMIN y auditoría (`activity-logs` y `system-events`) con monto anterior y nuevo;
  - solo editable en borrador o pendiente, nunca en ventas confirmadas, anuladas o canceladas.
- Frontend:
  - `QuotesPage.tsx` (hoy dice "Descuento MVP") y `SalesPage.tsx`: campo de descuento para ADMIN y totales coherentes.
- PDF:
  - `document-pdf.service.ts`: fila "Descuento" en lugar de "Descuento MVP", y se oculta cuando es 0.

## Fuera de alcance (no tocar)
- Descuento por ítem o por porcentaje, y descuentos en pagos.
- Textos de estado y unidad del PDF (tarjeta 16).

## Criterios de aceptación
- [ ] Total = subtotal − descuento en la API, la base, la interfaz, el PDF, el saldo de pagos y el Dashboard.
- [ ] Descuento mayor que el subtotal o negativo → 400; STAFF que intenta aplicarlo → 403.
- [ ] La venta desde una cotización conserva el descuento; confirmar no lo recalcula.
- [ ] `npm run test:qa` en verde.

## Pruebas requeridas
- Regresión: caso feliz en cotización y venta, tope, negativo, permiso STAFF, herencia desde cotización, saldo y sobrepago con descuento.

## Recursos exclusivos
- `regression-suite.ts`, `QuotesPage.tsx`, `SalesPage.tsx`, `document-pdf.service.ts`.

## Contexto
- `docs/QUOTATION_MODEL.md`, `docs/SALES_PAYMENTS_CASH_MODEL.md`, `docs/SAAS_ROADMAP.md` (D9).

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
