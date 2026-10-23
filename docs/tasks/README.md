# Tareas — F0 (orden) y F1 (foco, deuda y base multi-rubro)

Las fases vienen de [docs/SAAS_ROADMAP.md](../SAAS_ROADMAP.md): 01–09 son la F0 y 10–18 la F1. La columna "Fase" de la tabla indica si la tarjeta es secuencial (base) o paralelizable.

Tarjetas según `worktree-handoff/references/task-card.md`. El ejecutor de cada una sigue `herdr-delegation`: `codex-xhigh` (crítico), `codex-high` (coordinador) o `free` (OpenCode con contrato cerrado).

Una tarjeta está lista cuando todas sus dependencias están en estado `integrada` en `main`.

## Estado

| NN | Tarea | Fase | Ejecutor | Depende de | Estado |
| --- | --- | --- | --- | --- | --- |
| 01 | [Quitar trailer de coautoría IA del commit del fix](01-quitar-trailer-coautoria.md) | base | codex-high | ninguna | integrada (`e30fa6c`) |
| 02 | [Integrar fix 2FA/CAPTCHA en main](02-integrar-fix-2fa-captcha.md) | base | codex-high | 01 | integrada (`main` = `e30fa6c`, sin push) |
| 03 | [Confirmar documentación pendiente y estas tarjetas](03-commit-docs-pendientes.md) | base | codex-high | 02 | integrada (`76ed312`, sin push) |
| 04 | [Cerrar ramas y worktrees piloto de Herdr](04-cerrar-pilotos-herdr.md) | base | codex-high | 03 | integrada (ramas y worktrees piloto eliminados) |
| 05 | [Retirar la copia original en Documents\Codex](05-retirar-copia-original.md) | base | codex-high | 02 | integrada (etiqueta `archive/original-master-2026-07-16`, Excel versionado, nota de retiro; borrado a decisión del usuario) |
| 06 | [Crear docs/PROJECT_CONTEXT.md](06-project-context.md) | paralela | free | 03 | pendiente |
| 07 | [Reducir README a entrada portable](07-readme-entrada-portable.md) | paralela | free | 06 | pendiente |
| 08 | [Archivar handoffs y prompts de hitos cerrados](08-archivar-hitos.md) | paralela | free | 03 | pendiente |
| 09 | [Actualizar AGENTS.md para WSL y stack documentado](09-agents-wsl-stack.md) | paralela | codex-high | 06 | pendiente |
| 10 | [Enums LiteCore únicos: retirar valores legacy](10-enums-litecore-unicos.md) | base | codex-xhigh | 03 | integrada (`8730a4a`, fast-forward; base demo migrada; sin push) |
| 11 | [Retirar banderas sin efecto de Configuración](11-retirar-banderas-sin-efecto.md) | base | codex-xhigh | 10 | integrada (`b57b4f1`, fast-forward; base demo migrada con respaldo; sin push) |
| 12 | [Descuento real en cotizaciones y ventas](12-descuento-real.md) | base | codex-xhigh | 11 | integrada (`02cdee4`, fast-forward; sin migración; revisión visual pendiente; sin push) |
| 13 | [Fecha de la ficha clínica en la zona del negocio](13-fecha-ficha-zona-negocio.md) | base | free | 12 | integrada (`47b846e`, fast-forward; sin push) |
| 14 | [Selectores sin preselección del primer registro](14-selectores-sin-preseleccion.md) | paralela | free | 03 | integrada (`a39c4de`, fast-forward; sin push) |
| 15 | [UX de caja y ventas](15-ux-caja-y-ventas.md) | paralela | free | 12 | integrada (`9d72208`, fast-forward; prueba manual con datos QA pendiente; sin push) |
| 16 | [PDF con estado y unidad legibles](16-pdf-textos-legibles.md) | paralela | free | 12 | integrada (`d3feb53`, fast-forward; revisión visual del PDF pendiente; sin push) |
| 17 | [Auditoría de textos de rubro escritos a mano](17-auditoria-textos-rubro.md) | paralela | free | 03 | integrada (`12f456d`, fast-forward; sin push) |
| 18 | [Spec multi-rubro: preset por organización y modelo LiteCore](18-spec-multirubro.md) | paralela (diseño) | codex-xhigh | 10, 17 | lista para revisión (`feat/spec-multi-vertical-presets`; falta aprobar módulos y etiquetas) |
| 19 | [Almacenamiento de adjuntos y PDFs en Cloudflare R2](19-almacenamiento-r2.md) | demo | codex-high | 10 | pendiente |
| 20 | [Configuración por ambiente para la demo](20-configuracion-por-ambiente.md) | demo | codex-high | 19 | pendiente |
| 21 | [Seed de demo con datos ficticios](21-seed-demo-ficticio.md) | demo (paralela) | free | 11 | pendiente |
| 22 | [Despliegue de la demo pública](22-despliegue-demo.md) | demo (cierre) | codex-high | 19, 20, 21 | pendiente (requiere autorización y acciones del usuario) |

Orden sugerido F0: 01 → 02 → 03 → (04, 05, 06, 08 en paralelo) → (07, 09 en paralelo).

Orden sugerido F1: 10 → 11 → 12 → 13 (base: comparten el esquema, las migraciones o `regression-suite.ts`). En paralelo desde el inicio: 14 y 17. Después de la 12: 15 y 16. Después de la 10 y la 17: 18. La F2 (multiempresa) no empieza hasta que la 18 esté aprobada.

Orden sugerido Demo: 19 → 20 (comparten `app.config.ts` y `.env.example`). La 21 en paralelo cuando la 11 esté integrada. La 22 al final, con las cuentas creadas por el usuario y autorización para cada despliegue.

## Reglas comunes

- Una rama y un worktree por tarjeta; nunca dos agentes en el mismo directorio.
- Archivos compartidos que solo toca el coordinador: `package.json`, lockfiles, `backend/prisma/`, `.env*`, `docker-compose.yml`, `.agents/skills/`, `openspec/`.
- Merge a `main`, push, borrado de ramas y cambios fuera del repositorio requieren autorización explícita del usuario.
- `done`/`idle` en Herdr no es evidencia: solo cuentan SHA, diff y verificaciones.
- Sin datos reales, secretos ni datos personales en tarjetas `free`.
- Commits sin trailers de coautoría de IA (`.agents/skills/git-delivery`).

## Verificación documental (fase 1)

Comprobar enlaces relativos de Markdown desde la raíz del repositorio. Línea base 2026-10-20: 0 enlaces rotos.

```bash
find . -name '*.md' -not -path '*/node_modules/*' -not -path './.herdr/*' -not -path './.git/*' -not -path './frontend/playwright-report/*' | while read -r f; do
  awk '/^```/{c=!c; next} !c' "$f" | grep -oE '\]\([^)#[:space:]]+' | sed 's/^](//' | grep -vE '^(https?:|mailto:)' | while read -r l; do
    [ -e "$(dirname "$f")/$l" ] || echo "ROTO: $f -> $l"
  done
done
```

Resultado esperado: ninguna línea `ROTO:`.
