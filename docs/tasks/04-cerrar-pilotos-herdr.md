# 04 · Cerrar ramas y worktrees piloto de Herdr

- Estado: integrada (borrado autorizado por el usuario el 2026-10-20; `07861dc` descartado)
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
- [x] Para cada rama, comparar su versión de `docs/handoffs/HERDR_PILOT_DOCS.md` / `HERDR_PILOT_VERIFY.md` con la de `main` (`git diff main <rama> -- <archivo>`). Si difiere, decidir si se integra la diferencia (cherry-pick) o se descarta, y anotarlo aquí.
- [x] Cada worktree está limpio (`git -C <wt> status --porcelain` vacío) antes de quitarlo.
- [x] Solo con autorización del usuario: `git worktree remove` y `git branch -d` (nunca `-D` sin confirmar que el contenido está en `main` o se descarta expresamente).
- [x] `git worktree list` muestra solo el checkout principal.

## Pruebas requeridas
- No aplica (sin cambios de código).

## Recursos exclusivos
- Las dos ramas y worktrees piloto.

## Contexto
- `.agents/skills/worktree-handoff/SKILL.md` (paso 6: no eliminar sin integrar o descartar expresamente).
- `docs/agent-evals/2026-10-08-environment-baseline.md`.

## Entrega (la completa el trabajador)
- SHA final: no aplica (análisis; sin cambios en ramas todavía).
- Archivos tocados: solo esta tarjeta.
- Comandos ejecutados y resultado (2026-10-20, `main` = `f902ebc`, todo de solo lectura):
  - `agent/herdr-docs-pilot` (`03c86e6`): `git cherry -v main` marca el commit como equivalente (`-`) a `aad5177` de `main`; `git diff main <rama> -- docs/handoffs/HERDR_PILOT_DOCS.md` vacío. **Todo su contenido ya está en `main`.**
  - `agent/herdr-verification-pilot` (`d9c4217`, `07861dc`): `d9c4217` equivale a `13eae0a` de `main`. `07861dc` no está en `main`: es una segunda ejecución del mismo piloto que solo cambia el SHA base y los tiempos (p. ej. lint 17.1 s → 9.7 s); los resultados PASS/FAIL son idénticos y no aporta hallazgos nuevos.
  - Worktrees: ambos limpios (`git status --porcelain` vacío). Tamaño: docs 6.3 MB; verification 169 MB (incluye `frontend/node_modules`).
  - Uso activo: ningún proceso tiene su directorio dentro de los worktrees; la única sesión Herdr en ejecución (`codex-pilot`) trabaja en `~/projects/mesas`, no en este repositorio.
- Ejecución (2026-10-20, autorizada: opción 1 + 2, descartar `07861dc`):
  - Precondiciones repetidas justo antes: puntas `03c86e6` y `07861dc` sin cambios, worktrees limpios, ningún proceso dentro.
  - `git worktree remove` en ambos (sin `--force`) → OK.
  - `git branch -D agent/herdr-docs-pilot` (era `03c86e6`) y `git branch -D agent/herdr-verification-pilot` (era `07861dc`) → OK.
  - `git worktree prune`; la carpeta `.herdr/` quedó vacía y se eliminó. La línea `.herdr/worktrees` de `.git/info/exclude` se conserva para futuros worktrees de Herdr.
  - `git worktree list` → solo el checkout principal; `git branch` → solo `main`.
- Propuesta original:
  1. `git worktree remove .herdr/worktrees/agent-herdr-docs-pilot` y `git branch -D agent/herdr-docs-pilot` (`-D` porque Git no lo ve como ancestro, aunque el contenido es idéntico).
  2. Descartar `07861dc` por no aportar evidencia nueva; `git worktree remove .herdr/worktrees/agent-herdr-verification-pilot` y `git branch -D agent/herdr-verification-pilot`.
  3. Alternativa a 2 si se quiere conservar la evidencia de reproducibilidad: cherry-pick de `07861dc` en `main` antes de borrar.
  4. Los SHA quedan en el reflog unos 90 días por si hiciera falta recuperarlos.
- Riesgos, dudas y decisiones pendientes: ninguno. `03c86e6` y `07861dc` siguen recuperables desde el reflog (~90 días).
