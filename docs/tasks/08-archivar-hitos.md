# 08 · Archivar handoffs y prompts de hitos cerrados

- Estado: pendiente
- Fase: paralela
- Ejecutor: free
- Depende de: 03
- Rama: fix/docs-archive-milestones
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
`docs/handoffs/` y `docs/prompts/` muestran solo material vigente; el historial de hitos cerrados queda en `docs/archive/hitos/` sin romper referencias.

## Alcance
- Mover con `git mv`:
  - `docs/handoffs/HITO_*.md` → `docs/archive/hitos/handoffs/`
  - `docs/prompts/HITO_*.md` → `docs/archive/hitos/prompts/`
  - `docs/CORELITE_PROJECT_CONTEXT_FOR_QWEN.md` → `docs/archive/`
- Actualizar las rutas escritas como texto (`docs/handoffs/HITO_…`, `docs/prompts/HITO_…`, `CORELITE_PROJECT_CONTEXT_FOR_QWEN`) en los archivos movidos, en `docs/handoffs/README.md`, `docs/prompts/README.md`, `docs/CHAT_HANDOFF.md`, `docs/SETUP_LOG.md`, `docs/ROADMAP.md` y cualquier otro archivo de `docs/` que las contenga (`grep -rn`).
- Crear `docs/archive/README.md`: qué se archivó, cuándo (fecha) y por qué, sin borrar nada.

## Fuera de alcance (no tocar)
- Se quedan en su lugar: `docs/handoffs/ESTABILIZACION_SEGURIDAD_QA_2026_10_05_HANDOFF.md`, `docs/handoffs/HERDR_PILOT_*.md`, `docs/handoffs/README.md`, `docs/prompts/README.md`.
- `README.md` y los archivos de la tarjeta 07 (`docs/DEVELOPER_GUIDE.md`, `docs/QA_INTEGRAL.md`). Si contienen rutas a archivos movidos, avisar al coordinador en vez de editarlos.
- `.agents/skills/` (su ruta `docs/handoffs/<task_id>.md` es genérica y sigue válida).
- Contenido de los handoffs y prompts: solo rutas.

## Criterios de aceptación
- [ ] `ls docs/handoffs` muestra solo los 4 archivos que se quedan; `ls docs/prompts` muestra solo `README.md`.
- [ ] `git log --follow` conserva la historia de un archivo movido de muestra (usar `git mv`).
- [ ] `grep -rn "docs/handoffs/HITO_\|docs/prompts/HITO_" --include=*.md .` (excluyendo `node_modules` y `.herdr`) no devuelve resultados fuera de `README.md` y de los archivos de la tarjeta 07.
- [ ] Verificación de enlaces sin enlaces rotos.

## Pruebas requeridas
- Verificación de enlaces Markdown.
- `grep` de rutas antiguas (arriba).

## Recursos exclusivos
- `docs/handoffs/`, `docs/prompts/`, `docs/archive/`, `docs/SETUP_LOG.md`, `docs/ROADMAP.md`, `docs/CHAT_HANDOFF.md`.

## Contexto
- Al 2026-10-20: 58 archivos en `docs/handoffs/`, prompts pareados en `docs/prompts/` (cada prompt cita su handoff por ruta textual, no como enlace Markdown).
- `.agents/skills/worktree-handoff/SKILL.md`.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
