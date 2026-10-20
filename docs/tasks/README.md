# Tareas — ordenamiento del proyecto (fases 0 y 1)

Tarjetas según `worktree-handoff/references/task-card.md`. El ejecutor de cada una sigue `herdr-delegation`: `codex-xhigh` (crítico), `codex-high` (coordinador) o `free` (OpenCode con contrato cerrado).

Una tarjeta está lista cuando todas sus dependencias están en estado `integrada` en `main`.

## Estado

| NN | Tarea | Fase | Ejecutor | Depende de | Estado |
| --- | --- | --- | --- | --- | --- |
| 01 | [Quitar trailer de coautoría IA del commit del fix](01-quitar-trailer-coautoria.md) | base | codex-high | ninguna | integrada (`e30fa6c`) |
| 02 | [Integrar fix 2FA/CAPTCHA en main](02-integrar-fix-2fa-captcha.md) | base | codex-high | 01 | integrada (`main` = `e30fa6c`, sin push) |
| 03 | [Confirmar documentación pendiente y estas tarjetas](03-commit-docs-pendientes.md) | base | codex-high | 02 | integrada (`76ed312`, sin push) |
| 04 | [Cerrar ramas y worktrees piloto de Herdr](04-cerrar-pilotos-herdr.md) | base | codex-high | 03 | integrada (ramas y worktrees piloto eliminados) |
| 05 | [Retirar la copia original en Documents\Codex](05-retirar-copia-original.md) | base | codex-high | 02 | pendiente (requiere autorización) |
| 06 | [Crear docs/PROJECT_CONTEXT.md](06-project-context.md) | paralela | free | 03 | pendiente |
| 07 | [Reducir README a entrada portable](07-readme-entrada-portable.md) | paralela | free | 06 | pendiente |
| 08 | [Archivar handoffs y prompts de hitos cerrados](08-archivar-hitos.md) | paralela | free | 03 | pendiente |
| 09 | [Actualizar AGENTS.md para WSL y stack documentado](09-agents-wsl-stack.md) | paralela | codex-high | 06 | pendiente |

Orden sugerido: 01 → 02 → 03 → (04, 05, 06, 08 en paralelo) → (07, 09 en paralelo).

## Reglas comunes

- Una rama y un worktree por tarjeta; nunca dos agentes en el mismo directorio.
- Archivos compartidos que solo toca el coordinador: `package.json`, lockfiles, `backend/prisma/`, `.env*`, `docker-compose.yml`, `.agents/skills/`, `openspec/`.
- Merge a `main`, push, borrado de ramas y cambios fuera del repositorio requieren autorización explícita del usuario.
- `done`/`idle` en Herdr no es evidencia: solo cuentan SHA, diff y verificaciones.
- Sin datos reales, secretos ni datos personales en tarjetas `free`.
- Commits sin trailers de coautoría de IA (`.agents/skills/git-delivery`).

## Verificación documental (fase 1)

Comprobar enlaces relativos de Markdown desde la raíz del repositorio. Línea base 2026-10-20: 0 enlaces rotos.

```bash
find . -name '*.md' -not -path '*/node_modules/*' -not -path './.herdr/*' -not -path './.git/*' -not -path './frontend/playwright-report/*' | while read -r f; do
  awk '/^```/{c=!c; next} !c' "$f" | grep -oE '\]\([^)#[:space:]]+' | sed 's/^](//' | grep -vE '^(https?:|mailto:)' | while read -r l; do
    [ -e "$(dirname "$f")/$l" ] || echo "ROTO: $f -> $l"
  done
done
```

Resultado esperado: ninguna línea `ROTO:`.
