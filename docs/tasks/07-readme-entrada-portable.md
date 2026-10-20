# 07 · Reducir README a entrada portable

- Estado: pendiente
- Fase: paralela
- Ejecutor: free
- Depende de: 06
- Rama: fix/docs-readme-entry
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
`README.md` vuelve a ser una entrada de 150–250 líneas (hoy 1.757) sin perder información: el detalle técnico pasa a documentos en `docs/`.

## Alcance
- `README.md`: dejar propósito y alcance, stack y mapa de carpetas, requisitos, primer entorno local, comandos reales de desarrollo y verificación, configuración sin secretos, limitaciones con enlaces, y una sección final "Para continuar con una IA" que apunte a `AGENTS.md`, `docs/PROJECT_CONTEXT.md` y `docs/SESSION_HANDOFF.md`.
- Crear `docs/DEVELOPER_GUIDE.md` con las secciones actuales del README sobre la API y los CRUD: "Backend API", "Base segura reutilizable de la API", "CRUD de …", "Configuracion del negocio", "Ventas backend/frontend", "Caja diaria frontend", "Plantillas y documentos PDF", "Frontend web".
- Crear `docs/QA_INTEGRAL.md` con la sección "Revision QA integral" (líneas ~429–993 del README actual).
- Mover "Que estamos aprendiendo" a `docs/DEVELOPER_GUIDE.md` o a `docs/PROJECT_BRIEF.md` (el trabajador elige y lo anota).

## Fuera de alcance (no tocar)
- `docs/handoffs/`, `docs/prompts/`, `docs/archive/` (tarjeta 08), `AGENTS.md` (tarjeta 09), `docs/PROJECT_CONTEXT.md` (tarjeta 06; solo enlazarlo).
- Editar el contenido técnico movido: se mueve tal cual, salvo ajustar rutas relativas de enlaces.
- Código, `package.json`, lockfiles, `.env*`.

## Criterios de aceptación
- [ ] `wc -l README.md` entre 150 y 250.
- [ ] Ningún contenido se pierde: cada sección retirada aparece en un documento nuevo y está enlazada desde el README. Anotar en la entrega la tabla sección → destino.
- [ ] Las tres líneas de cabecera sobre la estabilización 2026-10-05 se conservan o pasan a "Limitaciones conocidas".
- [ ] Verificación de enlaces sin enlaces rotos.
- [ ] `docs/DOCUMENTATION_GUIDE.md` lista los dos documentos nuevos (única edición permitida en ese archivo).

## Pruebas requeridas
- Verificación de enlaces Markdown.
- Comprobación de conservación: `git diff --stat` debe mostrar en los documentos nuevos aproximadamente las líneas retiradas del README.

## Recursos exclusivos
- `README.md`, `docs/DEVELOPER_GUIDE.md`, `docs/QA_INTEGRAL.md`, `docs/DOCUMENTATION_GUIDE.md`.

## Contexto
- `~/.agents/skills/project-kickoff/references/project-documentation-contract.md` (sección `README.md`).
- Encabezados actuales del README: `grep -n "^## " README.md`.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
