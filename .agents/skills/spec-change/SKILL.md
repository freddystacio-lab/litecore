---
name: spec-change
description: Preparar, revisar o aplicar una especificacion OpenSpec para cambios no triviales de VetLite/LiteCore. Usar cuando una tarea modifica comportamiento, contratos, datos, seguridad o varias capas; tambien ante "crear spec", "proponer cambio" u "OpenSpec". No usar para correcciones mecanicas pequenas ni solo documentacion.
---

# Spec change

Usa OpenSpec como contrato del cambio, no como sustituto de Git, ADR, pruebas o fuentes de verdad existentes.

1. Lee `references/workflow.md` y solo los documentos del proyecto que ese flujo haga pertinentes.
2. Comprueba `openspec list` antes de crear un identificador para evitar duplicados.
3. Mantén propuesta, requisitos, diseño y tareas breves; enlaza documentación existente en vez de copiarla.
4. Crea un ADR únicamente para decisiones costosas de revertir o que afecten varios cambios.
5. No implementes hasta que los artefactos sean coherentes y la aprobación requerida esté registrada.
6. Al aplicar, limita el trabajo a las tareas acordadas y usa la skill `verify-change` para la evidencia.
7. Archiva solo después de integrar el commit aceptado y sincronizar las especificaciones vigentes.

