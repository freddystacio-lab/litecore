# Documentation Guide

## Para que sirve este documento

Esta guia ordena como leer, mantener y convertir la documentacion de VetLite en una presentacion profesional. La fuente viva sigue siendo Markdown en `docs/`; cualquier PDF o Word futuro debe ser una exportacion puntual, no una copia que se mantenga a mano.

## Orden recomendado de lectura

1. `docs/PROJECT_BRIEF.md`: entiende la idea, el MVP y el alcance.
2. `docs/PRODUCT_VISION.md`: entiende el producto y como contarlo.
3. `docs/DOMAIN_MODEL.md`: aprende el vocabulario y las entidades.
4. `docs/ARCHITECTURE.md`: entiende como se organiza tecnicamente.
5. `docs/SECURITY_CHECKLIST.md`: revisa criterios de seguridad pendientes y completados.
6. `docs/REUSABLE_SYSTEMS.md`: ve que partes pueden servir en otros proyectos.
7. `docs/REPORTING_AND_METRICS.md`: entiende que preguntas responder con datos.
8. `docs/adr/`: revisa decisiones tecnicas importantes.
9. `docs/SETUP_LOG.md`: consulta el historial operativo del proyecto.
10. `docs/SESSION_HANDOFF.md`: recupera el estado de la última sesión y su siguiente paso.
11. `docs/CHAT_HANDOFF.md`: usa el protocolo de coordinación entre chats.
12. `docs/agent-evals/`: revisa evidencia antes de adoptar tooling para agentes.

## Criterios de mantenimiento

- Actualizar `README.md` cuando cambie la forma de ejecutar, entender o presentar el proyecto.
- Actualizar `docs/SETUP_LOG.md` cuando se complete un hito o avance relevante.
- Reemplazar `docs/SESSION_HANDOFF.md` al cerrar cada sesión material; no convertirlo en un changelog paralelo.
- Crear un ADR cuando se tome una decision tecnica dificil de revertir.
- Enlazar el identificador OpenSpec desde el ADR cuando ambos documenten el mismo cambio.
- Mantener documentos cortos, con secciones editables y lenguaje claro.
- Evitar duplicar demasiado contenido entre archivos; enlazar mentalmente por tema.

## Futuro PDF o Word

Una version PDF/Word puede servir para portafolio, entrevistas, entrega academica o respaldo profesional. Desde el cierre de Hito 4.5 ya se puede preparar un borrador tecnico con API, CRUD, Auth, roles y reset de password; la version mas presentable deberia esperar al frontend inicial o a la demo vendible.

Estructura sugerida para exportar:

1. Portada: VetLite, fecha, autor y stack principal.
2. Resumen ejecutivo: problema, usuarios y promesa de valor.
3. Vision de producto: extraido de `PRODUCT_VISION.md`.
4. Modelo de dominio: extraido de `DOMAIN_MODEL.md`.
5. Arquitectura: extraido de `ARCHITECTURE.md`.
6. Seguridad: resumen de `SECURITY_CHECKLIST.md`.
7. Reutilizacion: resumen de `REUSABLE_SYSTEMS.md`.
8. Reportes y metricas: resumen de `REPORTING_AND_METRICS.md`.
9. Decisiones tecnicas: ADRs principales.
10. Anexos: setup, comandos, capturas y roadmap.

## Regla importante

No mantener el PDF o Word como fuente principal. Si algo cambia, primero se actualiza Markdown y despues se vuelve a exportar.
