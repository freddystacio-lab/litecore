# Flujo OpenSpec del proyecto

## Cuándo crear una especificación

Créala si cambia al menos uno de estos elementos:

- comportamiento observable o criterio de aceptación;
- API, modelo de datos, migración o compatibilidad;
- seguridad, privacidad, permisos o configuración productiva;
- más de una capa o más de un agente/worktree;
- alcance con incertidumbre que conviene aprobar antes de codificar.

No la uses para formato, renombres locales, correcciones evidentes o documentación sin cambio de comportamiento.

## Fuentes de verdad

1. `AGENTS.md`: reglas de ejecución breves.
2. `docs/ARQUITECTURA.md` y documentación específica: estado actual.
3. `openspec/specs/`: comportamiento vigente y verificable.
4. `openspec/changes/<id>/`: delta propuesto y tareas temporales.
5. `docs/adr/`: decisiones arquitectónicas duraderas y su motivo.
6. Git, tests y handoff con SHA: evidencia de implementación.

Si dos fuentes se contradicen, detén la implementación y registra la discrepancia; no inventes una reconciliación.

## Comandos mínimos

```bash
openspec list
openspec status --change <id>
openspec validate --change <id>
```

Usa los subcomandos disponibles en `openspec --help`; no asumas una sintaxis de otra versión. Durante el piloto, fija OpenSpec a `1.14.1` y mantén la telemetría desactivada.

## División entre agentes

- El integrador es dueño de propuesta, requisitos compartidos y aceptación final.
- Cada agente recibe tareas y archivos explícitos en un worktree aislado.
- Los agentes no editan simultáneamente los mismos artefactos OpenSpec.
- El handoff incluye ID del cambio, tareas cubiertas, SHA, pruebas, riesgos y decisiones pendientes.

