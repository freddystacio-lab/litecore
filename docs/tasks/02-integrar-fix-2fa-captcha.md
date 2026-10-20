# 02 · Integrar fix 2FA/CAPTCHA en main

- Estado: integrada (autorizada por el usuario el 2026-10-20; sin push)
- Fase: base (secuencial)
- Ejecutor: codex-high
- Depende de: 01
- Rama: fix/disable-unimplemented-2fa-captcha → main
- SHA base: e30fa6c (SHA final de la tarjeta 01)
- Asignada a: coordinador

## Objetivo
`main` declara 2FA y CAPTCHA como no disponibles en runtime, API y UI, igual que la estabilización del 2026-10-05.

## Alcance
- Merge local de `fix/disable-unimplemented-2fa-captcha` en `main` (fast-forward si es posible).
- Borrar la rama local integrada solo tras confirmar que `main` la contiene.

## Fuera de alcance (no tocar)
- Push a `origin`.
- Cambios sin commit del árbol de trabajo: deben seguir intactos después del merge.

## Criterios de aceptación
- [x] `git merge-base --is-ancestor <SHA 01> main` devuelve 0.
- [x] Backend: `npm run lint` y `npm run build` en verde sobre `main`.
- [x] Frontend: `npm run lint` y `npm run build` en verde sobre `main`.
- [x] `git status` muestra los mismos cambios sin commit que antes del merge.

## Pruebas requeridas
- Lint y build de ambos paquetes (arriba).
- Recomendado si Docker/PostgreSQL están disponibles: `npm run test:qa` en `backend/`. Si no se ejecuta, dejarlo registrado como omitido, no como aprobado.

## Recursos exclusivos
- Rama `main`.
- Base temporal de `test:qa`, si se ejecuta.

## Contexto
- `docs/handoffs/ESTABILIZACION_SEGURIDAD_QA_2026_10_05_HANDOFF.md`.
- `docs/QA_MANUAL_ESTABILIZACION.md`.
- Verificación del 2026-10-20 en la rama: lint/build OK en ambos paquetes; `config-safety-check` falló al levantar la API sin DB (4 controles previos OK).

## Entrega (la completa el trabajador)
- SHA final: `main` = `e30fa6c` (fast-forward desde `28ee736`, sin commit de merge).
- Archivos tocados: ninguno además de los del commit `e30fa6c`.
- Comandos ejecutados y resultado (2026-10-20):
  - `git merge-base --is-ancestor main fix/…` → OK (fast-forward posible).
  - `git fetch . fix/disable-unimplemented-2fa-captcha:main` y `git switch main` → `main` en `e30fa6c`; cambios sin commit idénticos antes y después.
  - Backend: `npx prisma generate`, `npm run lint`, `npm run build` → OK.
  - Frontend: `npm run lint`, `npm run build` → OK (aviso conocido de chunk > 500 kB).
  - `scripts/config-safety-check.ts` → 4 controles PASS; falla al levantar la API en modo demo (sin PostgreSQL). Igual que en la rama.
  - `npm run test:qa` → OMITIDO: el daemon de Docker no responde en WSL (Docker Desktop detenido). No cuenta como aprobado.
  - `git branch -d fix/disable-unimplemented-2fa-captcha` → borrada (estaba en `e30fa6c`).
- Riesgos, dudas y decisiones pendientes: falta ejecutar `test:qa` con Docker para validar en runtime el rechazo de 2FA/CAPTCHA (`docs/QA_MANUAL_ESTABILIZACION.md`). Push a `origin` no autorizado.
