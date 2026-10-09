---
name: git-delivery
description: "Revisar y entregar cambios con Git o GitHub: preparar commits, verificar autoria, hacer push o crear/revisar PRs. Usar cuando el usuario pida commit, push, PR, GitHub, release o code review. No publicar ni cambiar autoria sin autorizacion explicita."
---

# Git delivery

## Autoría

- Usa la identidad Git ya configurada para la persona responsable del repositorio. En este entorno se verifico `Freddy <rukai@live.cl>`.
- Nunca suplantes a Fazt, Claude, OpenAI ni otra persona/herramienta.
- No agregues trailers de coautoría de una IA (`Co-Authored-By`) salvo solicitud explicita del usuario y politica del proyecto.
- No cambies `user.name` o `user.email` globalmente para resolver un commit; detente si la identidad falta o no coincide con la esperada.

## Preparar un commit

1. Lee `AGENTS.md`, revisa rama, `git status`, diff completo y archivos no rastreados relevantes.
2. No incluyas cambios ajenos ni artefactos generados/secretos. Añade rutas explicitas en vez de `git add .` cuando el arbol tenga trabajo mixto.
3. Ejecuta verificaciones proporcionales mediante `verify-change` y confirma `git diff --cached --check`.
4. Resume el cambio en un mensaje breve, imperativo y coherente con el historial. Usa Conventional Commits solo si el proyecto ya lo usa.
5. No incrementes versiones en cada commit. Cambia version unicamente por una release o politica documentada.
6. No uses `--amend`, rebase, force-push ni alteres historia sin solicitud explicita.

## Push y PR

- Commit no implica push. Push, creacion de PR, comentarios y publicaciones requieren que el usuario los haya pedido.
- Antes de push confirma remoto, rama y upstream; nunca publiques secretos ni ramas equivocadas.
- Para un PR, explica objetivo, alcance, pruebas, riesgos, migraciones y rollback. No atribuyas el trabajo a una IA en titulo, cuerpo o commits salvo que el usuario lo pida.
- Si la tarea es revisar un diff, rama o PR, lee [references/review-checklist.md](references/review-checklist.md) y reporta hallazgos antes del resumen.
