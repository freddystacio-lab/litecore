# QA manual — recorrido inicial (2026-10-20)

Ejecución del recorrido inicial R01–R12 de `docs/QA_MANUAL_ESTABILIZACION.md`. La guía se mantiene como plantilla con todo en PENDIENTE; este documento registra solo esta ejecución.

## Entorno

- `main` = `f0493c3`, con la migración `20261020120000_add_money_integrity_and_agenda_guards` aplicada a la base demo `vetlite` (Docker `vetlite-postgres`, puerto 5433).
- Backend `node dist/main.js` en `127.0.0.1:3000` con `AUTH_ENABLED=1` (solo en el `backend/.env` local). Frontend Vite en `127.0.0.1:5173`. Navegador integrado de Claude Code, 1280×720.
- Usuarios de prueba creados para esta ejecución: `qa-manual-20261020-admin@example.test` (ADMIN) y `qa-manual-20261020-staff@example.test` (STAFF). Sus claves solo están en `backend/.env` (ignorado por Git). La clave de `admin@vetlite.local` no se tocó.
- Prefijo de datos: `QA-MANUAL-20261020`. Ejecutó: Claude Code (agente), con el ADMIN de prueba.

## Resultados

| ID | Estado | Evidencia y comentarios |
| --- | --- | --- |
| R01 | APROBADO | Inicio, Configuración y Equipo cargan completos. Usuario mostrado correcto. Equipo lista 36 usuarios, sin `passwordHash`. Consola sin errores. |
| R02 | APROBADO | 2FA y CAPTCHA "No disponible": interruptores apagados y deshabilitados. Sin aviso de preferencias antiguas (no hay valores heredados activos). |
| R03 | APROBADO | Tutor `QA-MANUAL-20261020 Tutor Prueba` y mascota `QA-MANUAL-20261020 Mascota` creados; tras recargar aparecen una sola vez y relacionados. Observación UX: el selector de tutor del formulario de mascota viene preseleccionado con el primer tutor de la lista en vez de "Seleccionar tutor". |
| R04 | APROBADO | Campo `qa_manual_20261020_microchip` (Mascota, Texto). Valor `QA-CHIP-0001` persiste solo en la mascota correcta. El historial registra "Se actualizaron campos personalizados" con conteos, sin el valor. Observación: el selector de entidad ofrece también "Tutor/Mascota/Cita/Ficha clínica (legacy)", que permite crear campos con los valores de enum antiguos. |
| R05 | APROBADO | Cita de hoy 22:00–22:30 creada; atención iniciada "Desde cita", con mascota, tutor y profesional (`QA-MANUAL-20261020 Admin`) correctos; servicio "Consulta general" ×1, snapshot $18.000. Observación UX: los selectores de mascota (crear cita) y de cita (iniciar desde cita) también vienen preseleccionados con el primer registro. |
| R06 | APROBADO | Producto `QA-MANUAL-20261020 Antiparasitario` (código `QA-MANUAL-20261020-AP`, controla stock). Ingreso de 10 → stock 10; movimiento `STOCK_IN` 0→10 con actor. El formulario de producto no permite editar stock. |
| R07 | APROBADO | 2 unidades en la atención → stock 8; un único movimiento `WORK_SESSION_USE` 10→8. |
| R08 | APROBADO | Atención Completada con ficha clínica vinculada; la cita pasa a `COMPLETED`; desaparecen las acciones de editar servicios y productos (solo queda "Crear venta"). |
| R09 | APROBADO con observaciones | Cotización `Q-20261021-KY04VL`: servicio $18.000 + producto $5.000 = $23.000 (total recalculado por el servidor). Leyenda no tributaria presente. Stock sigue en 8. PDF (3,4 KB) de 1 página, legible, sin cortes. Observaciones: (1) el número usa la fecha UTC (21) mientras la fecha de emisión dice 20-10-2026; (2) el estado se imprime como `DRAFT` en inglés; (3) "Unidad UNIT" muestra el enum crudo; (4) el recuadro de la leyenda deja mucho espacio vacío. |
| R10 | APROBADO | Venta directa `S-20261021-6TX3D8` (1 unidad, $5.000) guardada como borrador y confirmada → stock 7; un único movimiento `SALE_OUT` 8→7; recargar no vuelve a descontar. Observaciones: el número también usa la fecha UTC; "Confirmar" se aplica sin diálogo de confirmación aunque mueve stock. |
| R11 | APROBADO con observaciones | Con autorización del usuario: (1) la caja residual de QA del Hito 31 (abierta el 05-07-2026, 5 pagos en efectivo) se cerró con arqueo: esperado = contado = $617,25, diferencia $0, con nota del motivo. (2) Sin caja abierta, un pago fue rechazado con `409 CASH_SESSION_REQUIRED` ("Debes abrir caja antes de registrar pagos") y no se creó ningún pago (cubre parte de C10). (3) Se abrió la caja `QA-MANUAL-20261020` con fondo de $10.000. (4) Sobre la venta `S-20261021-6TX3D8` ($5.000): abono de $2.000 en efectivo → saldo $3.000; el sobrepago de $4.000 fue rechazado por el formulario ("El pago supera el saldo pendiente") sin llegar al servidor, y el mismo sobrepago enviado directo a la API devolvió `409 PAYMENT_OVERPAYMENT` sin crear el pago; el saldo de $3.000 con tarjeta deja la venta en $0 y oculta el botón de pago. (5) La caja separa efectivo $2.000 y tarjeta $3.000; efectivo esperado $12.000 (fondo + efectivo); ambos pagos quedan vinculados a la caja de prueba. (6) La caja de prueba se cerró con esperado = contado = $12.000, diferencia $0. Observaciones: "Abierta por" muestra el ID interno del usuario en vez del nombre; la tarjeta superior de una caja abierta indica "Efectivo esperado $0" mientras el detalle indica el valor real; el cierre propone montos con decimales (617,25) aunque la moneda es CLP; el diálogo de pago dice "Caja diaria se implementará en un hito posterior", texto desactualizado; el error muestra también el código técnico `CASH_SESSION_REQUIRED`; "Registrar pago" está disponible aunque el módulo "Pagos" figura desactivado en Configuración (revisar en A05). |
| R12 | APROBADO | Inicio refleja la actividad de prueba: 1 venta confirmada $5.000 en el día local aunque fue a las 22:03 de Chile (01:03 UTC del 21), lo que valida el día de negocio en zona del negocio; 1 atención completada; sin productos críticos. La notificación pendiente ("Recordatorio vencido pendiente") no expone datos sensibles. "Salir" lleva a `/login` y limpia el almacenamiento; `/sales` directo redirige a `/login`; Atrás no muestra datos privados. |

## Registros creados (base demo)

- Usuarios: `qa-manual-20261020-admin@example.test`, `qa-manual-20261020-staff@example.test`.
- Tutor `QA-MANUAL-20261020 Tutor Prueba`; mascota `QA-MANUAL-20261020 Mascota`; campo personalizado `qa_manual_20261020_microchip`.
- Cita 20-10-2026 22:00 y su atención (completada, con ficha clínica de texto ficticio).
- Producto `QA-MANUAL-20261020 Antiparasitario` (stock final 7: +10, −2 atención, −1 venta).
- Cotización `Q-20261021-KY04VL` (borrador, con PDF) y venta `S-20261021-6TX3D8` (confirmada y pagada: efectivo $2.000 + tarjeta $3.000).
- Caja `QA-MANUAL-20261020` (abierta y cerrada sin diferencia). Además se cerró la caja residual de QA del 05-07-2026. Al terminar no queda ninguna caja abierta.

## Resultado global

12/12 ejecutados: 10 APROBADO y 2 APROBADO con observaciones (R09, R11). Ningún FALLO bloqueante; stock, saldos y caja quedaron coherentes.

## Siguiente paso

1. Corregir la fecha UTC en los números de venta y cotización (`datePart` en `sales.service.ts` y `quotes.service.ts`).
2. Revisar las observaciones de UX: selectores preseleccionados, opciones "legacy", ID crudo y "Efectivo esperado $0" en la caja, decimales en el arqueo, textos desactualizados o en inglés, y confirmación de venta sin diálogo.
3. Aclarar si el módulo "Pagos" debe bloquear los pagos de ventas (A05).
4. Continuar con la matriz A–D en sesiones cortas.
