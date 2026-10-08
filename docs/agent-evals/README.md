# Evaluacion de herramientas para agentes

Este directorio conserva resultados resumidos y revisables. Las trazas completas, prompts sensibles, capturas y bases locales se guardan en `artifacts/agent-evals/`, que no se versiona.

## Metodo

- Comparar una herramienta a la vez contra una linea base con el mismo snapshot, modelo, esfuerzo y politica.
- Usar entre 6 y 10 tareas representativas y, cuando el coste lo permita, tres repeticiones.
- Separar hechos observados, inferencias y recomendaciones.
- No aceptar afirmaciones del proveedor como resultados del proyecto.

## Criterio de permanencia

La calidad no puede empeorar. Ademas, la herramienta debe mejorar de forma reproducible al menos 15% el tiempo o los tokens, o reducir 20% las correcciones humanas, en dos clases de tareas. Privacidad o seguridad regresivas implican rechazo aunque mejore velocidad.

## Archivos

- `scorecard.csv`: resultados comparables por corrida.
- Un Markdown fechado por evaluacion: contexto, version, observaciones, decision y rollback.
- Datos crudos: solo en `artifacts/agent-evals/`.
