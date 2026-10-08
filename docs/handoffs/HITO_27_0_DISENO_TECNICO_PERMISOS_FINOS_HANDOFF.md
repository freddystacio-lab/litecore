# Hito 27.0 - Diseno tecnico de usuarios, roles y permisos finos

## Que hizo

- Creo `docs/ROLE_PERMISSION_MODEL.md` como documento central del diseno.
- Documento el estado actual de roles `ADMIN/STAFF`, `JwtAuthGuard`,
  `RolesGuard`, `@Roles(...)`, rutas `ADMIN`, rutas `ADMIN/STAFF`, reglas por
  asignacion/autoria y auditoria existente.
- Propuso una evolucion incremental de permisos por accion sin cambiar el MVP:
  `users.manage`, `inventory.adjust`, `cash.close`, `payments.void`,
  `reports.view`, `exports.personal_data`, entre otros.
- Definio roles base futuros (`OWNER`, `MANAGER`, `PROFESSIONAL`, `SALES`,
  `CASHIER`, `WAREHOUSE`, `ACCOUNTANT`, `READ_ONLY`) y recomendo no agregarlos
  aun a Prisma.
- Propuso presets por rubro (`VET`, `RETAIL`, `SERVICES`, `BEAUTY`, `DENTAL`,
  `TATTOO`) con labels visibles adaptados y backend generico.
- Agrego matriz documental de permisos por modulo y plan incremental 27.1,
  27.2 y 27.3.
- Actualizo referencias cortas en docs principales para apuntar al nuevo
  contrato documental.

## Archivos modificados

- `docs/ROLE_PERMISSION_MODEL.md`
- `README.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/DOMAIN_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_27_0_DISENO_TECNICO_PERMISOS_FINOS_HANDOFF.md`

No se modifico Prisma, no se crearon migraciones, no se cambio backend
funcional, no se cambio frontend funcional y no se actualizo el Excel QA.

## Comandos ejecutados

```powershell
Get-Content -Raw -LiteralPath 'C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te\docs\prompts\HITO_27_0_DISENO_TECNICO_PERMISOS_FINOS.md'
Get-Location
Get-Content -Raw -LiteralPath 'README.md'
Get-Content -Raw -LiteralPath 'docs\CHAT_HANDOFF.md'
Get-Content -Raw -LiteralPath 'docs\ROADMAP.md'
Get-Content -Raw -LiteralPath 'docs\LITECORE_STRATEGY.md'
Get-Content -Raw -LiteralPath 'docs\LITECORE_MIGRATION_PLAN.md'
Get-Content -Raw -LiteralPath 'docs\SECURITY_CHECKLIST.md'
Get-Content -Raw -LiteralPath 'docs\REUSABLE_SYSTEMS.md'
Get-Content -Raw -LiteralPath 'docs\OPERATIONAL_ARCHITECTURE.md'
Get-Content -Raw -LiteralPath 'docs\DOMAIN_MODEL.md'
Get-Content -Raw -LiteralPath 'backend\prisma\schema.prisma'
Get-Content -Raw -LiteralPath 'frontend\src\pages\UsersPage.tsx'
Get-Content -Raw -LiteralPath 'frontend\src\config\navigation-registry.ts'
rg --files backend/src/auth backend/src/users
rg -n "@Roles|RolesGuard|JwtAuthGuard|Public|AUTH_ROLE_DENIED|SystemEvent|ActivityLog|ADMIN|STAFF" backend/src/auth backend/src/users
rg -n "@(Controller|Get|Post|Patch|Delete)\(|@Roles\(" backend/src -g "*.controller.ts"
rg --files docs
rg -n "ADMIN|STAFF|RolesGuard|@Roles|JwtAuthGuard|AUTH_ROLE_DENIED|users.manage|cash.close|inventory.adjust|exports.personal_data" README.md docs backend/src frontend/src
git diff --check
git status --short
```

## Resultados/pruebas

- Workspace confirmado:
  `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`.
- `rg --files docs` encontro la documentacion, incluyendo
  `docs/ROLE_PERMISSION_MODEL.md`.
- `rg -n ...` encontro referencias actuales y nuevas de roles, guards,
  permisos y acciones sensibles en README, docs, backend y frontend.
- `git diff --check` paso sin errores de whitespace. Git mostro solo warnings
  esperados de LF/CRLF en archivos Markdown modificados.
- `git status --short` mostro solo cambios documentales:
  `README.md`, `docs/CHAT_HANDOFF.md`, `docs/DOMAIN_MODEL.md`,
  `docs/LITECORE_STRATEGY.md`, `docs/OPERATIONAL_ARCHITECTURE.md`,
  `docs/REUSABLE_SYSTEMS.md`, `docs/ROADMAP.md`,
  `docs/SECURITY_CHECKLIST.md`, `docs/SETUP_LOG.md`,
  `docs/ROLE_PERMISSION_MODEL.md` y este handoff.
- No se ejecutaron suites largas porque el hito fue documental y no hubo
  cambios funcionales.

## Problemas o dudas

- No hay bloqueos.
- Decision importante: conviene que Hito 27.1 empiece con registry/backend de
  permisos o hardening incremental, no con roles dinamicos ni editor visual.
- El Excel QA no se actualizo porque no se agregaron casos manuales ejecutables;
  la matriz QA especifica queda recomendada para Hito 27.3.

## Commit sugerido

`docs: design fine grained roles and permissions`
