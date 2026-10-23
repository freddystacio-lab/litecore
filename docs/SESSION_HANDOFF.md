# Session handoff — LiteCore / VetLite

## Instantánea — 2026-10-23

- **Objetivo vigente:** convertir LiteCore en un SaaS **multi-rubro** (decisión D1). El plan está en [SAAS_ROADMAP.md](SAAS_ROADMAP.md): fases F0–F7 y decisiones D1–D10.
- **Tareas:** [tasks/README.md](tasks/README.md).
  - F0: 01–05 integradas; 06–09 pendientes.
  - F1: 10–17 integradas en `main` (sin push); 18 (spec multi-rubro) lista para revisión en la rama `feat/spec-multi-vertical-presets`.
  - Demo pública: 19–22 pendientes (crear cuentas y cada despliegue requieren autorización).
- **Decisiones tomadas:** D1–D9 y D10 (renombre junto con la F2). Decisiones de la spec multi-rubro del 2026-10-23 en [design.md](../openspec/changes/add-multi-vertical-presets/design.md) (sección "Decisiones del usuario"): STOCK y SERVICES a la vez, rubro fijo al crear la organización, campos de mascota opcionales según el preset, módulos permitidos por preset con ajuste del ADMIN, códigos de error neutrales y alias de rutas solo durante la F2.
- **Pendiente de decisión:** aprobar la tabla de módulos por preset y las etiquetas STOCK/SERVICES de la spec; hosting de producción; subir la etiqueta `archive/*` y borrar la copia original.
- **Trabajo del 2026-10-21/23 en `main`** (detalle en Git):
  - 11 banderas sin efecto retiradas (`b57b4f1`, migración `20261021180000_remove_dead_settings_flags`, aplicada a la base demo con respaldo `vetlite-demo-before-card11-20261021-201201.dump`);
  - 12 descuento fijo ADMIN en cotizaciones y ventas (`02cdee4`, `PATCH /sales/:id/discount`);
  - 13 título de ficha con la fecha del negocio (`47b846e`);
  - 14 formularios sin preselección del primer registro (`a39c4de`);
  - 15 UX de caja y ventas: nombres en vez de IDs, efectivo esperado, arqueo en pesos enteros, confirmación de venta, errores sin código visible (`9d72208`);
  - 16 PDF con estado y unidad en español (`d3feb53`);
  - 17 auditoría de textos de rubro ([handoffs/AUDITORIA_TEXTOS_RUBRO.md](handoffs/AUDITORIA_TEXTOS_RUBRO.md), `12f456d`).
- **Remotos:** `origin` = GitHub privado `freddystacio-lab/litecore`; el último push fue el 2026-10-21 y `main` va varios commits por delante. Landing en `freddystacio-lab/litecore-landing`. Cada push requiere autorización.

## Verificación vigente

- `npm run test:qa` (2026-10-23, Node 22.23.4): regresión 233/233, `test:business-day` y configuración segura 7/7, lint y build.
- Frontend: lint y build; `npx playwright test` 5/5 (API simulada con datos ficticios en `frontend/tests/e2e/support/`).
- OpenSpec: `openspec validate add-multi-vertical-presets --type change --strict` válido.
- Sin verificar (requieren inicio de sesión del usuario o una herramienta no instalada): revisión visual del descuento (12), prueba manual de caja con datos `QA-MANUAL-*` (15) y vista del PDF de prueba `C:\Users\jorge\Documents\Codex\LiteCore-QA\card16-cotizacion-ficticia.pdf` (16).
- Base demo `vetlite`: migraciones al día y sin drift.

## Entorno y cuidados

- **Repositorio:** `~/projects/verificacion-litecore-20260909` (WSL), con `.node-version` en 22. La copia antigua en `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te` está retirada y no se usa.
- **Base demo:** contenedor Docker `vetlite-postgres` (puerto 5433, volumen `vetlite_vetlite-postgres-data`).
- **Docker Desktop:** el fallo conocido es el socket `run\dockerInference` trabado. Arreglo: cerrar los procesos de Docker, renombrar a `*.stale-*` `%LOCALAPPDATA%\Docker\run` y `%LOCALAPPDATA%\docker-secrets-engine` y abrir Docker una sola vez. El 2026-10-23 se agregó `"EnableInference": false` a `%APPDATA%\Docker\settings-store.json` (respaldo `settings-store.json.bak-20261023-175341`); falta confirmar que evita el fallo en el próximo arranque. **Nunca usar "Reset to factory defaults"** (borra la base demo).
- **`backend/.env`** (local, ignorado por Git): `AUTH_ENABLED=1` y los usuarios `qa-manual-20261020-*@example.test`, con sus claves solo en ese archivo.
- **Commits:** identidad `Freddy <rukai@live.cl>`, sin trailers de coautoría de IA; una rama `fix/` o `feat/` por tarjeta. Integrar en `main` y hacer push solo con autorización.
- **Migraciones sobre la base demo:** primero el preflight de solo lectura y un respaldo con `pg_dump`.

## Siguiente paso

1. Revisar y aprobar la spec `add-multi-vertical-presets` (tabla de módulos y etiquetas STOCK/SERVICES) e integrar la rama `feat/spec-multi-vertical-presets`.
2. Con la spec aprobada: escribir el cambio OpenSpec de la F2 (multiempresa con RLS) o avanzar las tarjetas de orden 06–09 y la demo 19–22.
3. Push a GitHub de los commits pendientes, cuando el usuario lo autorice.

## Lectura recomendada

`AGENTS.md` → este handoff → `docs/SAAS_ROADMAP.md` → `docs/tasks/README.md` → la tarjeta a ejecutar. Contexto adicional: `README.md`, `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`, `docs/ARCHITECTURE.md`.

## Al cerrar la próxima sesión

Reemplaza esta instantánea con el objetivo, cambios, comandos/pruebas y resultados, bloqueos y siguiente paso concreto. No dupliques el historial de hitos aquí.
