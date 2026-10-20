# 03 · Confirmar documentación pendiente y estas tarjetas

- Estado: en revisión (commit en la rama; falta integrar en `main`, requiere autorización)
- Fase: base (secuencial)
- Ejecutor: codex-high
- Depende de: 02
- Rama: fix/docs-session-handoff-and-tasks
- SHA base: e30fa6c (SHA de `main` tras la tarjeta 02)
- Asignada a: coordinador

## Objetivo
Los cambios documentales que estaban sin commit en WSL y el tablero `docs/tasks/` quedan versionados, de modo que las tarjetas paralelas partan de un `main` limpio.

## Alcance
- `AGENTS.md`: referencia a `docs/SESSION_HANDOFF.md` como estado vigente.
- `README.md`: línea que lista `docs/SESSION_HANDOFF.md` en la sección de documentación.
- `docs/ARCHITECTURE.md`: corrección del resumen obsoleto (frontend de inventario, reportes y pagos sí existen).
- `docs/DOCUMENTATION_GUIDE.md`: orden de lectura y regla de reemplazo del handoff.
- `docs/SESSION_HANDOFF.md` (nuevo): actualizarlo con el estado del 2026-10-20 (fix integrado, tarjetas creadas, verificaciones reales).
- `docs/tasks/` (nuevo): este tablero y las tarjetas 01–09, con estados actualizados de 01 y 02.

## Fuera de alcance (no tocar)
- Código de backend o frontend.
- Reorganizar el README (tarjeta 07) o mover handoffs (tarjeta 08).

## Criterios de aceptación
- [x] Revisar el diff de cada archivo antes de añadirlo; añadir rutas explícitas, no `git add .`.
- [x] `git status` limpio tras el commit (salvo artefactos ignorados).
- [x] La verificación de enlaces de `docs/tasks/README.md` no reporta enlaces rotos.
- [x] `git diff --cached --check` sin errores de espacios.

## Pruebas requeridas
- Verificación de enlaces Markdown.
- No aplica lint/build (solo documentación).

## Recursos exclusivos
- Ninguno además de la rama.

## Contexto
- `.agents/skills/git-delivery/SKILL.md`.
- Contrato de handoff: `~/.agents/skills/project-kickoff/references/project-documentation-contract.md`.

## Entrega (la completa el trabajador)
- SHA final: el commit `docs: record session handoff and ordering task board` en `fix/docs-session-handoff-and-tasks` (un commit no puede contener su propio SHA; consultarlo con `git log -1 fix/docs-session-handoff-and-tasks`).
- Archivos tocados: `AGENTS.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/DOCUMENTATION_GUIDE.md`, `docs/SESSION_HANDOFF.md`, `docs/tasks/` (README y tarjetas 01–09).
- Comandos ejecutados y resultado (2026-10-20):
  - Revisión de `git diff` por archivo → cambios coherentes con la sesión del 2026-10-14 y el tablero.
  - `git add` con rutas explícitas; `git diff --cached --check` → sin errores.
  - Verificación de enlaces Markdown → 0 rotos.
  - `git status -s` tras el commit → limpio.
  - Lint/build: no aplica (solo documentación).
- Riesgos, dudas y decisiones pendientes: integrar en `main` requiere autorización; hasta entonces las tarjetas 04, 06 y 08 no están listas.
