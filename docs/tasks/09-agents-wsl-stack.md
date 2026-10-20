# 09 · Actualizar AGENTS.md para WSL y stack documentado

- Estado: pendiente
- Fase: paralela
- Ejecutor: codex-high (cambia reglas estables para todos los agentes)
- Depende de: 06
- Rama: fix/agents-wsl-commands
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
`AGENTS.md` da instrucciones correctas para el entorno real (WSL) y evita que un agente aplique por error el stack por defecto global.

## Alcance
- `AGENTS.md`:
  - Reemplazar `npm.cmd run …` por `npm run …` (el proyecto vive en WSL, `~/projects/verificacion-litecore-20260909`).
  - Añadir `docs/PROJECT_CONTEXT.md` en "Fuentes de verdad".
  - Añadir una regla de stack: el proyecto usa NestJS + Prisma + PostgreSQL y React + Vite (ADR 0001); no aplicar `vite-void-stack` ni migrar a Vite+/Void sin un ADR nuevo aprobado.
  - Añadir en "Agentes y worktrees" que las tareas viven en `docs/tasks/` y que el ejecutor se asigna con `herdr-delegation`.
  - Recordar que los commits no llevan trailers de coautoría de IA (remitir a `git-delivery`).

## Fuera de alcance (no tocar)
- `.agents/skills/` (ajuste de skills es fase 2).
- `README.md`, `docs/PROJECT_CONTEXT.md`.
- Añadir `.node-version` o scripts nuevos (fase 3).

## Criterios de aceptación
- [ ] `grep -n "npm.cmd" AGENTS.md` sin resultados.
- [ ] `AGENTS.md` sigue por debajo de ~60 líneas y solo contiene reglas estables (no historial).
- [ ] Los comandos citados existen en `backend/package.json` y `frontend/package.json` y se ejecutan en WSL: `npm run lint` y `npm run build` en ambos paquetes, en verde.
- [ ] Verificación de enlaces sin enlaces rotos.

## Pruebas requeridas
- Ejecutar los comandos de verificación citados para confirmar que son reales.

## Recursos exclusivos
- `AGENTS.md`.

## Contexto
- `docs/adr/0001-use-nestjs-prisma-postgresql.md`.
- `~/AGENTS.md` (preferencias globales: el stack por defecto aplica "salvo que el proyecto documente otro stack").
- `~/.agents/skills/herdr-delegation/SKILL.md`.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
