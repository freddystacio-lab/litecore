# 04 · Cerrar ramas y worktrees piloto de Herdr

- Estado: pendiente
- Fase: base (secuencial)
- Ejecutor: codex-high
- Depende de: 03
- Rama: no aplica (operación de limpieza)
- SHA base: (SHA de `main` tras la tarjeta 03)
- Asignada a: coordinador

## Objetivo
No quedan ramas ni worktrees piloto ambiguos: lo útil está en `main` y lo demás se descarta con constancia.

## Alcance
- Ramas `agent/herdr-docs-pilot` (1 commit sobre main: `03c86e6`) y `agent/herdr-verification-pilot` (2 commits: `d9c4217`, `07861dc`).
- Worktrees `.herdr/worktrees/agent-herdr-docs-pilot` y `.herdr/worktrees/agent-herdr-verification-pilot`.

## Fuera de alcance (no tocar)
- Cualquier otra rama o worktree.
- Configuración global de Herdr.

## Criterios de aceptación
- [ ] Para cada rama, comparar su versión de `docs/handoffs/HERDR_PILOT_DOCS.md` / `HERDR_PILOT_VERIFY.md` con la de `main` (`git diff main <rama> -- <archivo>`). Si difiere, decidir si se integra la diferencia (cherry-pick) o se descarta, y anotarlo aquí.
- [ ] Cada worktree está limpio (`git -C <wt> status --porcelain` vacío) antes de quitarlo.
- [ ] Solo con autorización del usuario: `git worktree remove` y `git branch -d` (nunca `-D` sin confirmar que el contenido está en `main` o se descarta expresamente).
- [ ] `git worktree list` muestra solo el checkout principal.

## Pruebas requeridas
- No aplica (sin cambios de código).

## Recursos exclusivos
- Las dos ramas y worktrees piloto.

## Contexto
- `.agents/skills/worktree-handoff/SKILL.md` (paso 6: no eliminar sin integrar o descartar expresamente).
- `docs/agent-evals/2026-10-08-environment-baseline.md`.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
