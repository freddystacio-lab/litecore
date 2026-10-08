# Herdr + Codex en Windows

## Objetivo

Reproducir el flujo del video: un cockpit persistente supervisa varios agentes, cada cambio paralelo vive en un worktree y un agente integrador revisa evidencia antes de incorporar commits.

## Plataforma verificada

- Herdr objetivo: `motionharvest/herdr`, no repositorios homonimos.
- En Windows, la ruta estable propuesta es Ubuntu 24.04 sobre WSL2. El binario estable de Herdr se documenta para Linux/macOS; Windows nativo sigue siendo beta y no garantiza paridad.
- En este equipo WSL2 y Ubuntu 24.04 existen; Git, tmux y curl estan presentes.
- Node, un Codex funcional dentro de Linux y Herdr aun no estan instalados en WSL. El shim de Codex montado desde Windows falla porque WSL no tiene `node`.

## Arquitectura operativa

1. Ejecuta Herdr, Codex y los worktrees dentro del mismo entorno WSL.
2. Mantén el repositorio en el filesystem Linux para el piloto; no hagas ediciones simultaneas desde Windows y WSL sobre el mismo worktree.
3. Usa una workspace principal para el integrador y `herdr worktree create` para cada tarea paralela.
4. Inicia un Codex por pane con nombre de agente estable.
5. El integrador puede usar `herdr agent list`, `herdr agent read`, `herdr agent prompt` y `herdr agent wait`, pero debe validar commits y pruebas en Git.
6. Instala la integracion Codex solo despues de respaldar `~/.codex/config.toml` y `hooks.json`. La integracion agrega un hook de identidad de sesion; el estado sigue dependiendo de deteccion de pantalla.

## Limites de seguridad

- No iniciar agentes con bypass de approvals o sandbox.
- No ejecutar `curl | bash`; descargar release fijada, verificar checksum y revisar el instalador antes de usarlo.
- Desactivar comprobaciones remotas de manifests/version durante el piloto si se necesita una prueba completamente cerrada.
- Herdr coordina terminales; no reemplaza OpenSpec, ADR, Git, tests ni aprobacion humana.

## Piloto minimo

- Una tarea de documentacion y una tarea de codigo sin archivos compartidos.
- Dos agentes Codex en worktrees separados y un integrador.
- Un conflicto controlado posterior, fuera del trabajo productivo.
- Medir deteccion de estados, entrega de prompts, recuperacion de sesion, tiempo, tokens, conflictos y correcciones humanas.
