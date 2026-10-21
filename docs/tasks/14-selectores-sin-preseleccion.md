# 14 · Selectores sin preselección del primer registro

- Estado: pendiente
- Fase: paralela
- Ejecutor: free
- Depende de: 03
- Rama: fix/no-preselected-records
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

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
- [ ] En los 5 formularios, el selector abre en "Seleccionar …" y guardar sin elegir muestra un error en el campo, sin llamar a la API.
- [ ] Frontend: `npm run lint` y `npm run build` en verde.
- [ ] Revisión en navegador (escritorio y 375 px) de los 5 formularios; consola sin errores.

## Pruebas requeridas
- Playwright (`frontend/tests/e2e/`) para al menos un formulario (crear mascota sin tutor → error), si es viable sin datos reales; si no, verificación manual documentada.

## Recursos exclusivos
- Las 5 páginas listadas.

## Contexto
- Informe `docs/handoffs/QA_MANUAL_RECORRIDO_INICIAL_2026_10_20.md` (observaciones de R03 y R05).

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
