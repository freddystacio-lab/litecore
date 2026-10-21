# 13 · Fecha de la ficha clínica en la zona del negocio

- Estado: pendiente
- Fase: base (secuencial, por compartir la suite de regresión)
- Ejecutor: free
- Depende de: 12
- Rama: fix/clinical-title-business-date
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
El título automático de la ficha creada al completar una atención ("Atencion <mascota> AAAA-MM-DD") usa la fecha del negocio, no la UTC.

## Alcance
- `backend/src/work-sessions/work-sessions.service.ts`, `buildCompletionClinicalTitle`: reemplazar `closedAt.toISOString().slice(0, 10)` por `businessDateOf(closedAt, timeZone)` de `src/common/time/business-day.ts`, leyendo `BusinessSettings.timeZone` con `resolveBusinessTimeZone`, igual que `generateSaleNumber`.
- `backend/scripts/regression-suite.ts`: una prueba nueva.

## Fuera de alcance (no tocar)
- Otras fechas, fichas existentes (no se reescriben títulos históricos) y el esquema.

## Criterios de aceptación
- [ ] Una atención completada genera un título con la fecha del negocio en el momento del cierre (aceptar la fecha de justo antes o justo después, como `INT-007`).
- [ ] `npm run test:business-day` y `npm run test:qa` en verde.

## Pruebas requeridas
- Regresión: completar una atención y comprobar la fecha del título.

## Recursos exclusivos
- `regression-suite.ts` y `work-sessions.service.ts`.

## Contexto
- Commit `13e754b` (mismo arreglo para números de venta y cotización) y la prueba `INT-007`.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
