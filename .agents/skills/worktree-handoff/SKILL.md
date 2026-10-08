---
name: worktree-handoff
description: Orquesta y documenta handoffs entre agentes Codex en Herdr, ramas y Git worktrees de VetLite/LiteCore. Usar al delegar, paralelizar, integrar o retomar una tarea; no usar para trabajo secuencial de un solo agente.
---

# Handoff entre worktrees

Antes de delegar, confirma que existe un repositorio Git y que la tarea es independiente. Lee [references/worktree-protocol.md](references/worktree-protocol.md) para asignar rama, archivos, recursos y condiciones de integracion.

Si el flujo usa Herdr, lee [references/herdr-codex-wsl.md](references/herdr-codex-wsl.md). Controla Herdr solo cuando `HERDR_ENV=1` o cuando el usuario haya pedido operar una sesion Herdr accesible. No confundas mensajes enviados a otro pane con evidencia de finalizacion.

Cada agente modifica solo su rama y su propio handoff. Los mensajes no sustituyen el SHA, los commits ni las pruebas. No permitas dos propietarios de una migracion, lockfile, puerto, base de datos o archivo de especificacion.

Al finalizar, crea o actualiza un handoff desde [assets/handoff-template.md](assets/handoff-template.md). El integrador debe comprobar SHA base, diff, pruebas, riesgos y conflictos antes de incorporar cambios.
