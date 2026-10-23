# 13 · Fecha de la ficha clínica en la zona del negocio

- Estado: integrada (`47b846e`, fast-forward en `main`, sin push; sin migración)
- Fase: base (secuencial, por compartir la suite de regresión)
- Ejecutor: free
- Depende de: 12
- Rama: fix/clinical-title-business-date
- SHA base: `02cdee4`
- Asignada a: Claude (sesión del 2026-10-23)

## Objetivo
El título automático de la ficha creada al completar una atención ("Atencion <mascota> AAAA-MM-DD") usa la fecha del negocio, no la UTC.

## Alcance
- `backend/src/work-sessions/work-sessions.service.ts`, `buildCompletionClinicalTitle`: reemplazar `closedAt.toISOString().slice(0, 10)` por `businessDateOf(closedAt, timeZone)` de `src/common/time/business-day.ts`, leyendo `BusinessSettings.timeZone` con `resolveBusinessTimeZone`, igual que `generateSaleNumber`.
- `backend/scripts/regression-suite.ts`: una prueba nueva.

## Fuera de alcance (no tocar)
- Otras fechas, fichas existentes (no se reescriben títulos históricos) y el esquema.

## Criterios de aceptación
- [x] Una atención completada genera un título con la fecha del negocio en el momento del cierre (aceptar la fecha de justo antes o justo después, como `INT-007`).
- [x] `npm run test:business-day` y `npm run test:qa` en verde.

## Pruebas requeridas
- Regresión: completar una atención y comprobar la fecha del título.

## Recursos exclusivos
- `regression-suite.ts` y `work-sessions.service.ts`.

## Contexto
- Commit `13e754b` (mismo arreglo para números de venta y cotización) y la prueba `INT-007`.

## Entrega (la completa el trabajador)
- SHA final: el commit de la rama `fix/clinical-title-business-date` que cierra esta tarjeta.
- Archivos tocados:
  - `backend/src/work-sessions/work-sessions.service.ts`: el título usa `businessDateOf(closedAt, timeZone)` con `BusinessSettings.timeZone` leído en la misma transacción;
  - `backend/scripts/regression-suite.ts`: nueva `INT-008` (compara el título con la fecha del negocio de `closedAt`; determinista, no depende de la medianoche).
- Comandos ejecutados y resultado:
  - `npm run lint`: verde;
  - `npm run test:qa` (incluye `test:business-day` y build): regresión 233/233, configuración segura 7/7, aislamiento OK.
- Riesgos, dudas y decisiones pendientes:
  - Las fichas existentes conservan su título histórico (fuera de alcance).
