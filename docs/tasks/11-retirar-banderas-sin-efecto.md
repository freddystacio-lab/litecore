# 11 · Retirar banderas sin efecto de Configuración

- Estado: integrada (`b57b4f1`, fast-forward en `main`, sin push; base demo migrada el 2026-10-21 con respaldo `vetlite-demo-before-card11-20261021-201201.dump`, sin drift)
- Fase: base (secuencial)
- Ejecutor: codex-xhigh (esquema y contrato de API)
- Depende de: 10
- Rama: fix/remove-dead-settings-flags
- SHA base: `facfdd4`
- Asignada a: Claude (sesión del 2026-10-21)

## Objetivo
Configuración solo muestra opciones que tienen efecto. Pagos y caja quedan explícitamente bajo el módulo Ventas (D2).

## Alcance
- Retirar `paymentsModuleEnabled` (no existe `@RequiresBusinessModule('payments')`) y `passwordResetEnabled` (no controla los endpoints de Auth) de:
  - `schema.prisma` y una migración nueva;
  - `business-settings.service.ts` y sus DTOs (`business-settings-response.dto.ts`, `update-business-settings.dto.ts`);
  - `frontend/src/api/vetlite-api.ts` y `frontend/src/pages/SettingsPage.tsx`;
  - el seed y `regression-suite.ts`.
- En Configuración, el módulo Ventas indica que incluye pagos y caja.

## Fuera de alcance (no tocar)
- Columnas y campos de 2FA y CAPTCHA: se mantienen como "No disponible" (D8).
- Otras banderas de módulo.

## Criterios de aceptación
- [x] La API de configuración ya no expone ni acepta `modules.payments` ni `security.passwordResetEnabled`; un PATCH que los envíe recibe 400 (`forbidNonWhitelisted`), documentado como cambio de contrato.
- [x] Desactivar Ventas sigue bloqueando ventas, pagos y caja (prueba existente o nueva).
- [x] Respaldo previo de la base demo y `prisma migrate diff` sin drift.
- [x] `npm run test:qa` en verde.

## Pruebas requeridas
- Regresión de Configuración (lectura y PATCH) y del bloqueo por módulo Ventas.

## Recursos exclusivos
- `schema.prisma`, `migrations/`, `regression-suite.ts`, archivos de `business-settings`.

## Contexto
- `docs/SAAS_ROADMAP.md` (D2, D8). Hallazgo de la QA manual R11: "Registrar pago" disponible con "Pagos" apagado.

## Entrega (la completa el trabajador)
- SHA final: el commit de la rama `fix/remove-dead-settings-flags` que cierra esta tarjeta.
- Archivos tocados:
  - `backend/prisma/schema.prisma`, migración `20261021180000_remove_dead_settings_flags`, `backend/prisma/seed.ts`;
  - `business-settings.service.ts` y sus dos DTOs;
  - `frontend/src/api/vetlite-api.ts`, `frontend/src/pages/SettingsPage.tsx` (se quita el interruptor "Pagos"; "Ventas (incluye pagos y caja)");
  - `backend/scripts/regression-suite.ts`: `SET-005` amplía el bloqueo de Ventas a `/cash-sessions`, `/payments/:id/void` y `/cash-movements/:id/void`; nueva `SET-009` (GET no expone las banderas, PATCH con ellas → 400 `VALIDATION_ERROR` sin cambios parciales);
  - `README.md`, `docs/SECURITY_CHECKLIST.md`.
- Comandos ejecutados y resultado:
  - lint y build de backend y frontend: verdes;
  - `npm run test:qa` (Node 22.23.4): regresión 227/227, configuración segura 7/7, aislamiento OK.
- Riesgos, dudas y decisiones pendientes:
  - Cambio de contrato: clientes que envíen `modules.payments` o `security.passwordResetEnabled` reciben 400. El frontend ya no los envía.
  - `INT-005` (reservas simultáneas) falló 2 veces justo después de reiniciar Docker con 22 contenedores arrancando; luego pasó 7 veces seguidas. Instrumentado: el guardia de exclusión convierte los choques en 409. Hipótesis no confirmada: la carga del arranque provocó otro error (por ejemplo, tiempo de espera de conexiones). Si se repite, capturar el error del filtro global.
  - Falta aplicar la migración a la base demo (respaldo + preflight + `migrate deploy`) y revisar la pantalla de Configuración en el navegador.
