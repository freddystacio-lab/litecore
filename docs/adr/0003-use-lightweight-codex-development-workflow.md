# 0003. Use a lightweight Codex development workflow

## Status

Accepted

## Date

2026-10-08

## Context

VetLite/LiteCore necesita coordinar cambios largos y eventualmente paralelos sin convertir las instrucciones permanentes en un manual ni depender de memoria de chat. El proyecto ya cuenta con documentacion, ADRs, prompts y handoffs, pero el handoff historico dependia de una ruta absoluta y no existia un contrato comun para skills, especificaciones, worktrees o evaluacion de tooling.

Se evaluaron Agent Skills, OpenSpec, GitHub Spec Kit, Engram, Graphify, Git Worktrees y Playwright. Las promesas de los proveedores sobre ahorro de tokens o comprension del codigo no se consideran evidencia local.

## Decision

Se adopta el flujo multiagente del video usando Herdr como cockpit y capa de orquestacion. En concreto:

- mantener `AGENTS.md` corto y cargar procedimientos mediante Agent Skills;
- usar OpenSpec como unico sistema de especificaciones para cambios no triviales;
- conservar `docs/adr/` como fuente de decisiones dificiles de revertir;
- usar Git y handoffs con SHA como autoridad para trabajo paralelo;
- ejecutar Herdr y los agentes Codex dentro de WSL2, con una workspace integradora y un worktree por tarea independiente;
- incorporar Playwright local al proyecto para aceptacion UI;
- medir herramientas antes de conservarlas;
- posponer Engram y Graphify hasta que un benchmark demuestre utilidad;
- no instalar GitHub Spec Kit mientras OpenSpec cubra el mismo flujo.

La fundacion Git, Herdr `0.14.0`, su integracion Codex, OpenSpec `1.14.1`, Playwright `1.64.0` y los worktrees del piloto estan instalados. El piloto del 2026-10-09 completo dos tareas Codex en paralelo, reviso sus handoffs, integro ambos commits y recupero la sesion tras reiniciar el servidor Herdr.

## Evidencia de aceptacion

- `docs-pilot`: commit original `03c86e6d38c6902ca5443f1449121d397de77926`; handoff integrado en `aad5177`.
- `verify-pilot`: commit original `d9c42172cad8790f92d24462e0ad3a68261f1537`; handoff integrado en `13eae0a`.
- Playwright en el worktree de verificacion: `2/2` pruebas Chromium y lint TypeScript en PASS.
- Reinicio de `codex-pilot`: servidor compatible, tres workspaces, tres worktrees y dos sesiones de agentes recuperadas.
- Limitacion observada: tras el reinicio, un estado visual de agente quedo transitoriamente como `working` aunque el commit y el handoff estaban completos. Git, SHA, pruebas y handoff siguen siendo la autoridad.

## Alternativas consideradas

| Opcion | Decision | Motivo |
| --- | --- | --- |
| Instrucciones extensas en AGENTS.md | Rechazada | Aumenta contexto permanente y duplica documentacion. |
| OpenSpec y Spec Kit juntos | Rechazada | Solapamiento de artefactos, skills y mantenimiento. |
| Engram como fuente de verdad | Rechazada | La memoria recuperada puede quedar obsoleta; Git y docs deben prevalecer. |
| Graphify como MCP permanente | Rechazada | Coste de herramientas/contexto sin beneficio medido. |
| Solo orquestacion nativa de Codex | Rechazada como objetivo final | No reproduce el cockpit persistente y visible del video. Se conserva como fallback. |
| Mensajes de chat como coordinacion canonica | Rechazada | No garantizan estado, diff ni SHA reproducible. |

## Consecuencias

- Skills acotadas aportan procedimientos bajo demanda; solo sus metadatos se cargan al descubrirlas.
- Los cambios no triviales suman artefactos de especificacion, pero se evita duplicar ADRs.
- El trabajo paralelo requiere primero un repositorio Git real y recursos aislados.
- El piloto añade una frontera Windows/WSL que debe mantenerse explicita: Herdr, Codex y worktrees corren juntos dentro de Linux.
- Toda herramienta experimental necesita linea base, version fijada, seguridad revisada y rollback.

## Referencias

- OpenAI Agent Skills: https://developers.openai.com/api/docs/guides/tools-skills
- OpenSpec: https://github.com/Fission-AI/OpenSpec
- Git worktree: https://git-scm.com/docs/git-worktree
- Playwright: https://playwright.dev/docs/intro
- Herdr: https://github.com/motionharvest/herdr
