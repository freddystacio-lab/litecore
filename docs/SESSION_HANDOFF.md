# Session handoff — LiteCore / VetLite

## Instantánea — 2026-10-21

- **Objetivo vigente:** convertir LiteCore en un SaaS **multi-rubro** (decisión D1). El plan está en [SAAS_ROADMAP.md](SAAS_ROADMAP.md): fases F0–F7 y decisiones D1–D10.
- **Tareas:** [tasks/README.md](tasks/README.md).
  - F0 (orden): 01–04 integradas; 05 en revisión (inventario hecho, requiere autorización); 06–09 pendientes.
  - F1 (foco, deuda y base multi-rubro): 10 en revisión en la rama `fix/litecore-enums-canonical` (`8730a4a`: enums solo LiteCore, migración `20261021120000_drop_legacy_entity_type_values` ya aplicada a la base demo con respaldo previo; `test:qa` 226/226); 11–18 pendientes.
  - Orden de la F1: 10 → 11 → 12 → 13 en secuencia; 14 y 17 en paralelo desde ya; 15 y 16 después de la 12; 18 (spec multi-rubro) después de la 10 y la 17. La F2 (multiempresa) no empieza hasta aprobar la 18.
- **Decisiones tomadas:**
  - D1: multi-rubro sí o sí.
  - D2: eliminar la bandera "Pagos".
  - D8: 2FA y CAPTCHA siguen como "No disponible"; se retira `passwordResetEnabled`.
  - D9: descuento real en cotizaciones y ventas, monto fijo, solo ADMIN, tope el subtotal.
  - Pendientes: D3 (modelo multiempresa), D4 hosting, D5 WhatsApp/email, D6 cobro, D7 SII y D10 renombre de modelos (sale de la spec de la tarjeta 18).
- **Trabajo del 2026-10-20/21 en `main`** (detalle en Git):
  - fix 2FA/CAPTCHA (`e30fa6c`);
  - restricciones de dinero, agenda y día del negocio en reportes (`9e2ad27`, migración `20261020120000_add_money_integrity_and_agenda_guards`, ya aplicada a la base demo);
  - números de venta y cotización con la fecha del negocio (`13e754b`);
  - informe de QA manual R01–R12 ([handoffs/QA_MANUAL_RECORRIDO_INICIAL_2026_10_20.md](handoffs/QA_MANUAL_RECORRIDO_INICIAL_2026_10_20.md), 12/12 ejecutados, 2 con observaciones convertidas en tarjetas de la F1);
  - roadmap y tarjetas 10–18.
- **Sin push:** `main` va por delante de `origin` (carpeta en OneDrive). No hay copia del código fuera de este computador; un repositorio privado en GitHub está pendiente de autorización.
- **Sin commit:** las ediciones de la tarjeta 05 (su archivo y su fila en el tablero).

## Verificación vigente

- Última `npm run test:qa` (base temporal, 2026-10-20 23:42 Chile):
  - regresión 225/225, incluidas `INT-001`–`INT-007`;
  - `test:business-day` 8/8;
  - configuración segura 7/7;
  - lint y build de backend y frontend.
- Sobre `main` actual: lint, build y `test:business-day` OK. Los commits posteriores solo cambian documentación.
- Base demo `vetlite`: migraciones al día; respaldo previo a la última migración en `C:\Users\jorge\Documents\Codex\LiteCore-DB-Backups\vetlite-demo-before-integrity-20261020-214059.dump`.

## Entorno y cuidados

- **Repositorio:** `~/projects/verificacion-litecore-20260909` (WSL). La copia antigua en `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te` no se usa (tarjeta 05).
- **Base demo:** contenedor Docker `vetlite-postgres` (puerto 5433, volumen `vetlite_vetlite-postgres-data`).
- **Docker Desktop:** si no arranca, revisar `%LOCALAPPDATA%\Docker\log\host\com.docker.backend.exe.log`. El fallo conocido son sockets AF_UNIX rotos tras un cierre abrupto: se renombran a `*.stale-*` las carpetas `%LOCALAPPDATA%\Docker\run` y `%LOCALAPPDATA%\docker-secrets-engine`, ambas a la vez, y se abre Docker una sola vez. **Nunca usar "Reset to factory defaults"** (borra la base demo).
- **`backend/.env`** (local, ignorado por Git): `AUTH_ENABLED=1` y los usuarios de prueba `qa-manual-20261020-admin@example.test` y `qa-manual-20261020-staff@example.test`, con sus claves solo en ese archivo. `frontend/.env` apunta a `http://localhost:3000`.
- **Commits:** identidad `Freddy <rukai@live.cl>`, sin trailers de coautoría de IA; una rama `fix/` o `feat/` por tarjeta. Integrar en `main` y hacer push solo con autorización.
- **Migraciones sobre la base demo:** primero el preflight de solo lectura y un respaldo con `pg_dump`.

## Siguiente paso

1. Con autorización del usuario: integrar `fix/litecore-enums-canonical` en `main` (la base demo ya tiene la migración; `main` sin la rama no coincide con ella). Después, tarjeta 11; en paralelo, 14 o 17.
2. Cuando el usuario lo autorice: completar la tarjeta 05 y crear el repositorio privado en GitHub.

## Lectura recomendada

`AGENTS.md` → este handoff → `docs/SAAS_ROADMAP.md` → `docs/tasks/README.md` → la tarjeta a ejecutar. Contexto adicional: `README.md`, `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`, `docs/ARCHITECTURE.md`.

## Al cerrar la próxima sesión

Reemplaza esta instantánea con el objetivo, cambios, comandos/pruebas y resultados, bloqueos y siguiente paso concreto. No dupliques el historial de hitos aquí.
