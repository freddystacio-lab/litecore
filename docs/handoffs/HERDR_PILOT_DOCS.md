# Handoff — HERDR_PILOT_DOCS: revisión documental del piloto Herdr

- Estado: `ready-for-review`
- Rama: `agent/herdr-docs-pilot`
- Worktree: `.herdr/worktrees/agent-herdr-docs-pilot`
- SHA base: `c3ffc63774eff546993682ea35fd502e63292026`
- SHA final: commit que contiene este handoff; obtener con `git log -1 --format=%H`
- Propietario: agente `docs-pilot`

## Objetivo y alcance

- Incluido: revisar la coherencia entre `AGENTS.md`, el ADR 0003, la línea base del entorno y la referencia operativa Herdr/Codex/WSL; registrar hechos verificados, riesgos y comandos reproducibles.
- Excluido: cambiar el ADR, la línea base, skills, código, configuración, dependencias, sesiones, otros worktrees o el estado de otros agentes.
- Archivos o recursos exclusivos: `docs/handoffs/HERDR_PILOT_DOCS.md`; no se tomaron como propios puertos, contenedores, bases de datos, migraciones ni lockfiles.

## Cambios y decisiones

- Cambios: se añadió únicamente este handoff documental. No hay cambios de producto, comportamiento, arquitectura ni seguridad.
- Spec / ADR relacionados: `docs/adr/0003-use-lightweight-codex-development-workflow.md` (`Proposed`); no corresponde crear un OpenSpec ni un ADR nuevo para esta revisión documental.

### Hallazgos de coherencia

- **Hecho verificado:** `AGENTS.md`, el ADR 0003 y la referencia Herdr/WSL asignan a Git, los SHA y los handoffs versionados la autoridad de integración; Herdr queda como cockpit/orquestador y no reemplaza las pruebas ni la aprobación humana.
- **Hecho verificado:** el ADR y la referencia operativa coinciden en mantener Herdr, Codex y los worktrees dentro de WSL/Linux, con una workspace integradora y un worktree por tarea independiente.
- **Hecho verificado:** las versiones ejecutadas localmente coinciden con la línea base: Herdr `0.14.0`, Codex CLI `0.144.6`, Node `22.23.3` y npm `10.9.9`.
- **Hecho verificado:** Herdr reportó la sesión `codex-pilot` activa, protocolo `12` compatible e integración Codex `current (v5)`; `git worktree list --porcelain` mostró la workspace principal y dos worktrees del piloto en el mismo SHA base.
- **Hecho verificado:** Herdr observó los agentes `docs-pilot` y `verify-pilot` en worktrees distintos. El estado observado es evidencia puntual de detección, no evidencia de que una tarea haya finalizado ni de que un commit esté listo para integrar.
- **Inferencia:** la estructura actual satisface la topología mínima documentada para ejecutar dos tareas aisladas, pero por sí sola no satisface el criterio de aceptación completo del ADR.
- **Hecho verificado:** el ADR permanece en estado `Proposed` y exige, antes de pasar a `Accepted`, completar dos tareas Codex en paralelo, revisar sus handoffs y recuperar la sesión de Herdr.
- **Recomendación:** el integrador debe reunir la evidencia de ambos commits/handoffs y una prueba explícita de recuperación de sesión antes de cambiar el estado del ADR.

## Verificación

| Comando o escenario | Resultado | Evidencia |
| --- | --- | --- |
| `git rev-parse HEAD` | PASS | SHA base `c3ffc63774eff546993682ea35fd502e63292026` antes de crear este handoff. |
| `git branch --show-current` | PASS | Rama `agent/herdr-docs-pilot`. |
| `git worktree list --porcelain` | PASS | Workspace principal y worktrees `agent-herdr-docs-pilot` y `agent-herdr-verification-pilot`, todos desde el mismo SHA base. |
| `herdr --version`; `codex --version`; `node --version`; `npm --version` | PASS | `0.14.0`; `0.144.6`; `22.23.3`; `10.9.9`, respectivamente. Codex emitió una advertencia de solo lectura al intentar crear alias de `PATH`, sin impedir informar la versión. |
| `herdr --session codex-pilot status server` | PASS | Servidor activo, Herdr `0.14.0`, protocolo `12`, compatible. |
| `herdr --session codex-pilot integration status` | PASS | Integración Codex `current (v5)`. |
| `herdr --session codex-pilot agent list` | PASS | Dos agentes Codex observados en worktrees separados; estados puntuales `blocked` para `docs-pilot` durante la aprobación del socket y `working` para `verify-pilot`. |
| `git diff --check` | PASS | Sin errores de espacios en blanco antes del commit. |

### Comandos de comprobación para integración

```bash
git status --short
git diff --check
git diff -- docs/handoffs/HERDR_PILOT_DOCS.md
git log -1 --oneline
git show --stat --oneline HEAD
git worktree list --porcelain
herdr --session codex-pilot status server
herdr --session codex-pilot integration status
herdr --session codex-pilot agent list
```

## Riesgos y siguiente acción

- Riesgos:
  - El ADR no debe promoverse a `Accepted` usando solo este handoff: aún requiere evidencia conjunta de las dos tareas, revisión de ambos handoffs y recuperación de sesión.
  - Los estados de agentes informados por Herdr son transitorios y dependen de detección de terminal; no sustituyen SHA, diff ni verificaciones.
  - La consulta al socket local de Herdr puede requerir permisos fuera del sandbox del agente, aunque es de solo lectura.
  - El campo `SHA final` no puede contener literalmente el SHA del mismo commit sin alterar ese commit; la autoridad reproducible es `git log -1 --format=%H` en la rama entregada y el SHA comunicado al integrador.
  - La advertencia de Codex sobre alias de `PATH` no contradice la versión instalada, pero conviene separarla de una prueba de ejecución funcional de agentes.
- Integrador debe:
  - confirmar que el commit solo contiene `docs/handoffs/HERDR_PILOT_DOCS.md`;
  - ejecutar los comandos de comprobación y comparar el SHA recibido con `git log -1 --format=%H`;
  - revisar el handoff y commit de `verify-pilot` antes de integrar cualquiera de las ramas;
  - registrar por separado la prueba de recuperación de la sesión `codex-pilot` antes de proponer el cambio de estado del ADR.
