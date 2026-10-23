# 14 · Selectores sin preselección del primer registro

- Estado: integrada (`a39c4de`, fast-forward en `main`, sin push)
- Fase: paralela
- Ejecutor: free
- Depende de: 03
- Rama: fix/no-preselected-records
- SHA base: `47b846e`
- Asignada a: Claude (sesión del 2026-10-23)

## Objetivo
Los formularios no eligen por defecto el primer tutor, mascota, cita, servicio o producto. El usuario debe elegir y no se pueden guardar registros asignados al cliente equivocado por omisión.

## Alcance
- Valores por defecto `xxx[0]?.id` en formularios de creación:
  - `WorkSessionsPage.tsx`: `petId` e `appointmentId` en los diálogos de iniciar atención; `serviceId` y `productId` en los formularios de la atención;
  - `ClinicalRecordsPage.tsx` y `RemindersPage.tsx`: `petId`;
  - `PetsPage.tsx`: tutor al crear mascota;
  - `AppointmentsPage.tsx`: mascota al crear cita.
- Cada selector arranca en vacío ("Seleccionar …") y el formulario muestra un error asociado al campo si se envía sin elegir.
- Excepción: si el formulario se abre desde un registro (por ejemplo "Nueva cita" desde una mascota), se puede preseleccionar **ese** registro.

## Fuera de alcance (no tocar)
- La selección inicial de la lista de atenciones (`setSelectedId(workSessions[0].id)`): es navegación, no un dato que se guarda.
- `SalesPage.tsx`, `QuotesPage.tsx`, `CashRegisterPage.tsx` (otras tarjetas).
- Backend.

## Criterios de aceptación
- [x] En los 5 formularios, el selector abre en "Seleccionar …" y guardar sin elegir muestra un error en el campo, sin llamar a la API.
- [x] Frontend: `npm run lint` y `npm run build` en verde.
- [x] Revisión en navegador (escritorio y 375 px) de los 5 formularios; consola sin errores. (Con Playwright y API simulada con datos ficticios; ver Entrega.)

## Pruebas requeridas
- Playwright (`frontend/tests/e2e/`) para al menos un formulario (crear mascota sin tutor → error), si es viable sin datos reales; si no, verificación manual documentada.

## Recursos exclusivos
- Las 5 páginas listadas.

## Contexto
- Informe `docs/handoffs/QA_MANUAL_RECORRIDO_INICIAL_2026_10_20.md` (observaciones de R03 y R05).

## Entrega (la completa el trabajador)
- SHA final: el commit de la rama `fix/no-preselected-records` que cierra esta tarjeta.
- Archivos tocados:
  - `WorkSessionsPage.tsx`: `petId`, `appointmentId`, `serviceId` y `productId` arrancan vacíos; se quitaron los `useEffect` que reiniciaban los formularios al recargar las listas (ya no hay valor por defecto que recalcular y borrarían lo elegido). El de productos se mantiene: al cambiar la búsqueda se limpia la selección;
  - `PetsPage.tsx`, `AppointmentsPage.tsx`, `ClinicalRecordsPage.tsx`, `RemindersPage.tsx`: sin `xxx[0]?.id`; en edición se conserva el valor del registro. Ningún formulario se abre "desde otro registro", así que no aplica la excepción;
  - `frontend/tests/e2e/no-preselected-records.spec.ts` (nuevo): sesión y API simuladas con datos ficticios; crear mascota sin tutor → "Selecciona un tutor." y ninguna escritura a la API.
- Comandos ejecutados y resultado:
  - `npm run lint` y `npm run build` del frontend: verdes;
  - `npx playwright test`: 3/3 (2 existentes + 1 nueva);
  - revisión temporal con Playwright (borrada después): 6 diálogos (mascota, cita, ficha, recordatorio, atención directa y desde cita) × escritorio 1280 px y 375 px = 12/12; selector vacío, sin overflow horizontal y consola sin errores.
- Riesgos, dudas y decisiones pendientes:
  - Observación previa, fuera de alcance: en 375 px el encabezado fijo de la app tapa el título del diálogo.
  - Los formularios de servicio y producto dentro de una atención se revisaron por código y tipos, no visualmente (requieren una atención en curso).
