# Linea base del entorno de agentes — 2026-10-08

## Hechos verificados

- Codex CLI: `0.144.6`.
- Windows con Node `22.17.0`, npm `10.9.2`, Python `3.13.5` y Git `2.54.0.windows.1`.
- El proyecto ya es un repositorio Git en `main`; la linea base inicial es `b2182cc`.
- Backend y frontend tienen paquetes y lockfiles separados.
- OpenSpec `1.14.1` y Playwright `1.64.0` estan configurados; Engram y Graphify no estan instalados.
- El proyecto ya mantiene arquitectura, ADRs, prompts y handoffs; ese conocimiento se reutiliza en vez de duplicarlo.
- OpenSpec `1.14.1` fue inspeccionado desde el tarball npm. Requiere Node `>=20.19`, no declara scripts de instalacion y contiene telemetria anonima desactivable.
- Herdr objetivo fue identificado como `motionharvest/herdr`. Documenta Codex, worktrees, agentes persistentes y control por CLI/socket.
- WSL2 con Ubuntu 24.04 esta disponible. Dentro de WSL se instalaron Node `22.23.3`, npm `10.9.9`, Codex CLI `0.144.6` y Herdr `0.14.0` en el espacio del usuario.
- La descarga Linux x86_64 de Herdr se fijo a `v0.14.0` y se verifico contra SHA-256 `c1ac054a585149baeec2d51740efdded8c66e0ea02c6558804ff53a8766701dc`.
- La integracion Codex de Herdr esta instalada en revision `v5`; `hooks = true` y la skill oficial fijada a `v0.14.0` paso validacion local.
- El repositorio fue clonado al filesystem Linux en `/home/freddy/projects/verificacion-litecore-20260909`. Herdr mantiene una sesion `codex-pilot`, una workspace integradora y dos worktrees aislados.

## Estado de decisiones

| Herramienta | Estado | Siguiente evidencia requerida |
| --- | --- | --- |
| Agent Skills | Implementada para piloto | precision de activacion y utilidad en cambios reales |
| OpenSpec | Implementada en perfil ligero | piloto completo de un cambio no trivial |
| Spec Kit | Pospuesta | necesidad de gobernanza no cubierta por OpenSpec |
| Playwright | Implementada para smoke UI | ampliar a flujo feliz autenticado y error API |
| Git Worktrees | Implementada para piloto | dos tareas independientes y un conflicto controlado |
| Herdr | Adoptado tras piloto aceptado | repetir en un cambio productivo y medir frente a una tarea sin Herdr |
| Engram | Pospuesta | evidencia de redescubrimiento frecuente entre sesiones |
| Graphify | Pospuesta | comparacion de preguntas de dependencias contra `rg` |

## Linea base de medicion

Registrar las corridas en `scorecard.csv`. Cuando Codex exponga uso estructurado, medir con `codex exec --json`. No inspeccionar bases internas privadas para reconstruir tokens.

Calidad es condicion necesaria. Una herramienta permanece solo si no empeora calidad/privacidad y mejora al menos 15% tiempo o tokens, o reduce 20% correcciones humanas, en dos clases de tareas.

## Riesgos actuales

- El commit inicial convierte el estado auditado en linea base, pero no aporta historial anterior a `b2182cc`.
- Codex Linux esta instalado y autenticado de forma separada. El acceso por codigo de dispositivo requiere habilitacion explicita en la configuracion de seguridad de ChatGPT.
- `npm audit --omit=dev` detecta una vulnerabilidad alta y una moderada en la cadena `react-router`; son preexistentes y no se aplico `npm audit fix` automatico.
- El handoff historico contenia una ruta absoluta obsoleta; fue reemplazada por descubrimiento de raiz Git.
- Configuraciones globales potencialmente obsoletas (`js_repl` y sandbox Windows) se documentaron, pero no se eliminaron.
- El portfolio requiere Node `>=22.19`; queda fuera del piloto hasta resolver esa incompatibilidad.

## Verificacion de esta implementacion

| Comprobacion | Resultado |
| --- | --- |
| Validacion `tool-adoption-audit` | PASS |
| Validacion `verify-change` | PASS |
| Validacion `worktree-handoff` | PASS |
| Validacion skill oficial `herdr` en WSL | PASS |
| Integracion Herdr/Codex | PASS, revision `v5` |
| Servidor persistente `codex-pilot` | PASS, protocolo `12` |
| Workspace integradora y dos worktrees | PASS |
| Dos agentes Codex paralelos | PASS, commits `03c86e6` y `d9c4217` |
| Integracion de handoffs | PASS, commits `aad5177` y `13eae0a` |
| Recuperacion de sesion Herdr | PASS, workspaces, worktrees y agentes recuperados tras reinicio |
| OpenSpec `1.14.1`, telemetria | PASS, instalada y desactivada |
| Skill `spec-change` | PASS |
| Playwright Windows | PASS, `2/2` en `6.4 s` |
| Playwright WSL | PASS, `2/2` en `3.8 s`; dependencias dry-run completo |
| Backend `npm.cmd run lint` | PASS |
| Backend `npm.cmd run build` | PASS |
| Frontend `npm.cmd run lint` | PASS |
| Frontend `npm.cmd run build` | PASS, con advertencia preexistente de chunk JS superior a 500 kB |

No se ejecuto QA con base de datos porque los cambios son documentales y de configuracion de agentes. Las unicas instalaciones del piloto quedaron en el espacio de usuario de WSL; no se agregaron dependencias de aplicacion.

## Actualizacion del piloto — 2026-10-09

El piloto multiagente quedo aceptado. Herdr coordino dos Codex reales en worktrees separados; ambos produjeron commits acotados, handoffs revisables y arboles limpios. La recuperacion del servidor conservo la topologia y las sesiones. Los estados detectados en pantalla pueden quedar transitoriamente obsoletos, por lo que nunca sustituyen el commit, las pruebas ni el handoff.
