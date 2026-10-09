---
name: development-loop
description: Implementar o corregir una funcionalidad de VetLite/LiteCore de principio a fin, coordinando especificacion, codigo, verificacion y entrega. Usar cuando el usuario pida desarrollar, implementar, corregir o terminar un cambio; no usar para consultas, auditorias de solo lectura ni cambios exclusivamente documentales.
---

# Ciclo de desarrollo

Conduce la tarea hasta un resultado verificable sin pedir al usuario que invoque cada etapa. Reutiliza las skills especializadas; no copies sus procedimientos.

1. Define el resultado observable, el alcance y las condiciones de aceptacion a partir de la solicitud y las fuentes de verdad pertinentes. Infiere detalles reversibles; pregunta solo si una decision material cambia producto, seguridad, datos o coste.
2. Clasifica el cambio:
   - Para una correccion pequena o mecanica, implementa directamente.
   - Para comportamiento, contratos, datos, seguridad o varias capas, aplica `spec-change` antes de implementar.
   - Para tareas independientes que realmente ganen tiempo en paralelo, aplica `worktree-handoff`; no paralelices archivos o recursos compartidos.
3. Implementa el alcance completo respetando los patrones actuales. Si afecta UI, autenticacion o Docker, aplica `web-app-standards` y carga solo la referencia necesaria.
4. Aplica `verify-change`, corrige fallos causados por el cambio y vuelve a ejecutar la comprobacion afectada. No declares PASS para pruebas omitidas o entornos no disponibles.
5. Revisa el diff final por alcance, regresiones, seguridad, datos y artefactos accidentales. Usa `git-delivery` si el usuario pidio revision, commit, push o PR.
6. Entrega un resumen compacto: resultado, evidencia, decisiones, omisiones y riesgos residuales. Un commit local no autoriza push, merge, publicacion ni despliegue.

Continua de forma autonoma mientras el siguiente paso sea local, reversible y parte normal del cambio. Detente antes de acciones externas, destructivas o irreversibles, instalaciones no aprobadas, migraciones sobre datos compartidos o una eleccion de producto que requiera al usuario.
