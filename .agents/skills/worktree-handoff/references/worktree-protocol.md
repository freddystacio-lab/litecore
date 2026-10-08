# Protocolo de ramas y worktrees

## Preparar

1. Asigna un `task_id` estable y rama `agent/<task_id>-<slug>`.
2. Registra SHA base, objetivo, exclusiones, archivos esperados y criterios de aceptacion.
3. Declara recursos exclusivos: migraciones, lockfiles, puertos, contenedores y datos.
4. Crea un worktree por rama. Una rama no se comparte entre worktrees.

## Trabajar

- Mantén commits pequenos y coherentes.
- Usa puertos y `.env.local` distintos por worktree; nunca compartas una base mutable.
- Si aparece trabajo fuera de alcance, registralo como riesgo o nueva tarea.
- Guarda el handoff en `docs/handoffs/<task_id>.md`; ningun agente edita el handoff de otro.

## Integrar

1. Actualiza la rama desde la integracion y resuelve conflictos en el worktree propietario.
2. Ejecuta verificaciones focalizadas y luego las de integracion.
3. Confirma que spec, ADR, documentacion y lockfiles siguen consistentes.
4. Integra solo commits revisados; registra el SHA resultante.
5. Elimina el worktree con `git worktree remove` cuando este limpio y ejecuta `git worktree prune` solo para referencias obsoletas.

## Detener

Deten la integracion ante cambios sin propietario, datos compartidos, secretos, pruebas rojas o discrepancias entre el handoff y el diff.
