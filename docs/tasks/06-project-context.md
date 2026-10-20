# 06 · Crear docs/PROJECT_CONTEXT.md

- Estado: pendiente
- Fase: paralela
- Ejecutor: free
- Depende de: 03
- Rama: feat/docs-project-context
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
Un agente o persona nueva entiende en una lectura de unos 10 minutos qué es LiteCore/VetLite, cómo está construido, qué decisiones rigen y dónde está cada fuente de verdad.

## Alcance
- Crear `docs/PROJECT_CONTEXT.md` (objetivo: 120–200 líneas) con estas secciones:
  1. Qué es: LiteCore (core reusable) y VetLite (primer preset vertical), en 5–8 líneas.
  2. Estado declarado: MVP cerrado para demo local/portafolio, no producción. Indicar que es estado declarado en `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`, no verificado en runtime.
  3. Stack y mapa de carpetas: `backend/` (NestJS 11, Prisma 6, PostgreSQL 16 en Docker), `frontend/` (React 19, Vite 6, React Query), `openspec/`, `docs/`, `.agents/skills/`.
  4. Módulos del backend agrupados (plataforma, operación, comercial, privacidad), con enlace al documento de modelo de cada grupo.
  5. Decisiones vigentes: enlaces a `docs/adr/0001…0003`, `docs/LITECORE_STRATEGY.md`, `docs/ROLE_PERMISSION_MODEL.md`.
  6. Fuentes de verdad por tema (tabla tema → documento), alineada con la lista de `AGENTS.md`.
  7. Riesgos y límites conocidos: resumen con enlace a la sección 7 de `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`.
  8. Qué requiere comprobación en runtime antes de afirmarlo.

## Fuera de alcance (no tocar)
- `README.md` (tarjeta 07), `AGENTS.md` (tarjeta 09), `docs/handoffs/`, `docs/prompts/`, `docs/archive/` (tarjeta 08).
- Cualquier archivo de código, `package.json`, lockfiles, `backend/prisma/`, `.env*`.
- Reescribir o resumir dentro de los documentos enlazados.

## Criterios de aceptación
- [ ] Solo enlaza; no copia párrafos de otros documentos (máximo 2 líneas citadas por fuente).
- [ ] Cada afirmación de estado indica su fuente.
- [ ] Todos los enlaces relativos existen (verificación en `docs/tasks/README.md`).
- [ ] Diff limitado a `docs/PROJECT_CONTEXT.md`.

## Pruebas requeridas
- Verificación de enlaces Markdown.
- Revisión del coordinador: el contenido coincide con `backend/src/` (módulos) y `package.json` (versiones).

## Recursos exclusivos
- Ninguno.

## Contexto
- `~/.agents/skills/project-kickoff/references/project-documentation-contract.md` (sección `PROJECT_CONTEXT.md`).
- `README.md`, `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DOCUMENTATION_GUIDE.md`, `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
