# Linea base del entorno de agentes — 2026-10-08

## Hechos verificados

- Codex CLI: `0.144.6`.
- Windows con Node `22.17.0`, npm `10.9.2`, Python `3.13.5` y Git `2.54.0.windows.1`.
- El proyecto no es actualmente un repositorio Git; worktrees y medicion por SHA no estan disponibles.
- Backend y frontend tienen paquetes y lockfiles separados.
- No hay Playwright, OpenSpec, Engram ni Graphify configurados en el proyecto.
- El proyecto ya mantiene arquitectura, ADRs, prompts y handoffs; ese conocimiento se reutiliza en vez de duplicarlo.
- OpenSpec `1.14.1` fue inspeccionado desde el tarball npm. Requiere Node `>=20.19`, no declara scripts de instalacion y contiene telemetria anonima desactivable.
- Herdr objetivo fue identificado como `motionharvest/herdr`. Documenta Codex, worktrees, agentes persistentes y control por CLI/socket.
- WSL2 con Ubuntu 24.04 esta disponible. Dentro de WSL existen Git `2.43.0`, tmux y curl; faltan Herdr, Node y un Codex Linux funcional.

## Estado de decisiones

| Herramienta | Estado | Siguiente evidencia requerida |
| --- | --- | --- |
| Agent Skills | Implementada para piloto | precision de activacion y utilidad en cambios reales |
| OpenSpec | Bloqueada por aprobacion de instalacion | piloto completo de un cambio no trivial |
| Spec Kit | Pospuesta | necesidad de gobernanza no cubierta por OpenSpec |
| Playwright | Pendiente de aprobacion e instalacion | prueba estable de un flujo feliz y uno de error |
| Git Worktrees | Bloqueada por ausencia de repo Git | dos tareas independientes y un conflicto controlado |
| Herdr | Objetivo del piloto; pendiente de instalacion | dos Codex paralelos, integrador, estados y restauracion de sesion en WSL |
| Engram | Pospuesta | evidencia de redescubrimiento frecuente entre sesiones |
| Graphify | Pospuesta | comparacion de preguntas de dependencias contra `rg` |

## Linea base de medicion

Registrar las corridas en `scorecard.csv`. Cuando Codex exponga uso estructurado, medir con `codex exec --json`. No inspeccionar bases internas privadas para reconstruir tokens.

Calidad es condicion necesaria. Una herramienta permanece solo si no empeora calidad/privacidad y mejora al menos 15% tiempo o tokens, o reduce 20% correcciones humanas, en dos clases de tareas.

## Riesgos actuales

- La ausencia de historial Git impide distinguir con certeza archivos originales y cambios de agentes.
- El Codex visible desde WSL es actualmente el shim de Windows y falla con `node: not found`; el piloto necesita una instalacion Linux separada y autenticada.
- El handoff historico contenia una ruta absoluta obsoleta; fue reemplazada por descubrimiento de raiz Git.
- Configuraciones globales potencialmente obsoletas (`js_repl` y sandbox Windows) se documentaron, pero no se eliminaron.
- El portfolio requiere Node `>=22.19`; queda fuera del piloto hasta resolver esa incompatibilidad.

## Verificacion de esta implementacion

| Comprobacion | Resultado |
| --- | --- |
| Validacion `tool-adoption-audit` | PASS |
| Validacion `verify-change` | PASS |
| Validacion `worktree-handoff` | PASS |
| Backend `npm.cmd run lint` | PASS |
| Backend `npm.cmd run build` | PASS |
| Frontend `npm.cmd run lint` | PASS |
| Frontend `npm.cmd run build` | PASS, con advertencia preexistente de chunk JS superior a 500 kB |

No se ejecuto QA con base de datos porque los cambios son documentales y de configuracion de agentes. No se instalaron dependencias.
