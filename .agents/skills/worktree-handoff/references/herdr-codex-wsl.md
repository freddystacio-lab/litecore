# Herdr + Codex en Windows

## Objetivo

Reproducir el flujo del video: un cockpit persistente supervisa varios agentes, cada cambio paralelo vive en un worktree y un agente integrador revisa evidencia antes de incorporar commits.

## Plataforma verificada

- Herdr objetivo: `motionharvest/herdr`, no repositorios homonimos.
- En Windows, la ruta estable propuesta es Ubuntu 24.04 sobre WSL2. El binario estable de Herdr se documenta para Linux/macOS; Windows nativo sigue siendo beta y no garantiza paridad.
- En este equipo WSL2 y Ubuntu 24.04 existen; Git, tmux y curl estan presentes.
- En WSL estan fijados Node `22.23.3`, Codex CLI `0.144.6` y Herdr `0.14.0` bajo `/home/freddy/.local`.
- La copia Linux del repositorio vive en `/home/freddy/projects/verificacion-litecore-20260909`; esa copia es la raiz canonica del cockpit Herdr.
- La integracion oficial Codex esta instalada en revision `v5`, con hook de identidad y `features.hooks = true`.

## Arquitectura operativa

1. Ejecuta Herdr, Codex y los worktrees dentro del mismo entorno WSL.
2. Mantén el repositorio en el filesystem Linux para el piloto; no hagas ediciones simultaneas desde Windows y WSL sobre el mismo worktree.
3. Usa una workspace principal para el integrador y `herdr worktree create` para cada tarea paralela.
4. Inicia un Codex por pane con nombre de agente estable.
5. El integrador puede usar `herdr agent list`, `herdr agent read`, `herdr agent prompt` y `herdr agent wait`, pero debe validar commits y pruebas en Git.
6. La integracion agrega un hook de identidad de sesion; el estado sigue dependiendo de deteccion de pantalla. Comprueba con `herdr integration status` tras cada actualizacion.
7. Usa `herdr --session codex-pilot ...` para todo el piloto; el nombre de sesion evita mezclar sockets y estado con otros proyectos.

## Limites de seguridad

- No iniciar agentes con bypass de approvals o sandbox.
- No ejecutar `curl | bash`; descargar release fijada, verificar checksum y revisar el instalador antes de usarlo.
- No ejecutar `herdr update` durante el piloto; cualquier actualizacion vuelve a pasar la auditoria de adopcion.
- Herdr coordina terminales; no reemplaza OpenSpec, ADR, Git, tests ni aprobacion humana.

## Piloto minimo

- Una tarea de documentacion y una tarea de codigo sin archivos compartidos.
- Dos agentes Codex en worktrees separados y un integrador.
- Un conflicto controlado posterior, fuera del trabajo productivo.
- Medir deteccion de estados, entrega de prompts, recuperacion de sesion, tiempo, tokens, conflictos y correcciones humanas.

## Operacion diaria

Ejecuta estos comandos dentro de Ubuntu WSL:

```bash
cd /home/freddy/projects/verificacion-litecore-20260909
herdr --session codex-pilot status server
herdr session attach codex-pilot
```

Desde otro terminal puedes observar y dirigir agentes sin tomar control de su pane:

```bash
herdr --session codex-pilot agent list
herdr --session codex-pilot agent read <agente> --source recent --lines 80
herdr --session codex-pilot agent prompt <agente> "<instruccion>"
herdr --session codex-pilot agent wait <agente> --status idle --timeout 120000
```

Antes de integrar, revisa en el worktree del agente:

```bash
git status --short
git diff --check
git log -1 --oneline
```

Detener el servidor no elimina commits ni worktrees:

```bash
herdr --session codex-pilot server stop
```

No uses `worktree land` ni elimines un worktree hasta que el integrador haya registrado SHA, pruebas y riesgos en el handoff.
