# 11 · Retirar banderas sin efecto de Configuración

- Estado: pendiente
- Fase: base (secuencial)
- Ejecutor: codex-xhigh (esquema y contrato de API)
- Depende de: 10
- Rama: fix/remove-dead-settings-flags
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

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
- [ ] La API de configuración ya no expone ni acepta `modules.payments` ni `security.passwordResetEnabled`; un PATCH que los envíe recibe 400 (`forbidNonWhitelisted`), documentado como cambio de contrato.
- [ ] Desactivar Ventas sigue bloqueando ventas, pagos y caja (prueba existente o nueva).
- [ ] Respaldo previo de la base demo y `prisma migrate diff` sin drift.
- [ ] `npm run test:qa` en verde.

## Pruebas requeridas
- Regresión de Configuración (lectura y PATCH) y del bloqueo por módulo Ventas.

## Recursos exclusivos
- `schema.prisma`, `migrations/`, `regression-suite.ts`, archivos de `business-settings`.

## Contexto
- `docs/SAAS_ROADMAP.md` (D2, D8). Hallazgo de la QA manual R11: "Registrar pago" disponible con "Pagos" apagado.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
