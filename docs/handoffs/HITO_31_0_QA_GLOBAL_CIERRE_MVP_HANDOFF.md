# Hito 31.0 - QA global de cierre LiteCore/VetLite MVP

## Que hizo

- Ejecute QA global de cierre del MVP base LiteCore/VetLite sin abrir features nuevas.
- Valide Prisma, backend, frontend, busquedas de seguridad, API real con Auth activa y UI en navegador.
- Confirme Auth base: login ADMIN, login STAFF, ruta protegida sin token `401`, accion ADMIN con STAFF `403` y logout con token revocado.
- Valide operacion base: clientes/tutores, sujetos/mascotas, citas, atenciones, servicios, fichas/registros y recordatorios.
- Valide flujo comercial: productos, resumen de inventario, cotizaciones, ventas, pago asociado a venta y caja diaria.
- Valide plataforma reusable: business settings, preset/labels VetLite, custom fields, adjuntos, documentos, dashboard y notificaciones.
- Confirme que adjuntos no exponen `storageKey`, documentos no exponen `snapshot` ni `storageKey`, y exportacion de privacidad no contiene `passwordHash`, `tokenHash`, `jtiHash`, `storageKey`, `JWT` ni `base64`.
- Valide privacidad: `/privacy-requests` carga para ADMIN, STAFF queda bloqueado, exportacion JSON responde, bloqueo y anonimizacion responden y se confirman en `/customers/:id`.
- Valide navegador: login ADMIN, Dashboard, Tutores, Mascotas, Citas, Atenciones, Productos, Ventas, Caja y Privacidad en desktop; Dashboard y Productos en `390x760`.
- Actualice documentacion de cierre y matriz Excel QA con hoja `Hito 31 Cierre MVP`.
- No modifique Prisma, migraciones, backend funcional, frontend funcional ni dependencias.

## Archivos modificados

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx`
- `docs/handoffs/HITO_31_0_QA_GLOBAL_CIERRE_MVP_HANDOFF.md`

## Comandos ejecutados

- Lectura de prompt/contexto obligatorio con `Get-Content`.
- Verificacion de workspace:
  - `Get-Location`
  - `Test-Path backend/src`
  - `Test-Path docs/LITECORE_STRATEGY.md`
  - `git status --short`
- Prisma:
  - `npx.cmd prisma validate`
  - `npx.cmd prisma migrate status`
- Backend:
  - `npm.cmd run lint`
  - `npm.cmd run build`
  - `npm.cmd run db:check`
  - `npm.cmd run test:regression`
  - `npm.cmd run test:qa`
- Frontend:
  - `npm.cmd run lint`
  - `npm.cmd run build`
- Busquedas:
  - `rg -n "passwordHash|tokenHash|jtiHash|storageKey|JWT|base64" README.md docs backend/src frontend/src`
  - `rg -n "TODO|FIXME|throw new Error\\(|console\\.log" backend/src frontend/src`
- QA runtime:
  - `DEMO_ADMIN_PASSWORD=local-demo-password npm.cmd run db:seed`
  - Backend temporal `AUTH_ENABLED=1`, `JWT_SECRET=dev-local-hito31-qa-secret`, `RATE_LIMIT_ENABLED=0`, `PORT=3109`
  - Frontend temporal Vite `127.0.0.1:5179` con `VITE_API_BASE_URL=http://127.0.0.1:3109`
  - QA API PowerShell contra `/auth`, `/customers`, `/subjects`, `/bookings`, `/subject-records`, `/reminders`, `/products`, `/inventory/summary`, `/quotes`, `/sales`, `/cash-sessions`, `/business-settings`, `/custom-fields`, `/attachments`, `/documents`, `/reports/dashboard`, `/notifications` y `/privacy-requests`
  - QA navegador integrado sobre rutas principales y viewport `390x760`
  - Actualizacion de `docs/VetLite_QA_Test_Cases.xlsx` via Open XML directo
- Git final:
  - `git diff --check`
  - `git status --short`

## Resultados/pruebas

- Prisma validate: OK.
- Prisma migrate status: OK; 30 migraciones aplicadas y schema al dia.
- Backend lint/build/db:check: OK.
- `test:regression`: OK, `216/216 passed`.
- `test:qa`: OK; regression `216/216` y config safety `5/5`.
- Frontend lint/build: OK; persiste warning conocido de Vite por chunk mayor a 500 kB.
- QA API real: OK. Run final `20260705122209`.
- QA navegador desktop: OK; Dashboard, Tutores, Mascotas, Citas, Atenciones, Productos, Ventas, Caja y Privacidad cargan sin errores de consola ni overflow horizontal global.
- QA navegador responsive `390x760`: OK en Dashboard y Productos, sin overflow horizontal global ni errores de consola.
- Busqueda de campos tecnicos: sin fuga funcional bloqueante; coincidencias esperadas en docs, prompts/handoffs, Swagger o uso interno backend de Auth/adjuntos.
- Busqueda de TODO/FIXME/errores/logs: sin `TODO`, `FIXME` ni `console.log`; `throw new Error` aparece en validaciones de configuracion backend, errores de contexto frontend y comprobacion interna de archivo adjunto.
- Excel QA: ZIP valido, hoja `Hito 31 Cierre MVP` agregada con casos `H31-001` a `H31-010`.
- `git diff --check`: OK; solo warnings conocidos de CRLF en Markdown.
- `git status --short`: muestra cambios esperados en README, CHAT_HANDOFF, ROADMAP, SETUP_LOG, Excel QA y este handoff nuevo.

## Problemas o dudas

- Warnings conocidos no bloqueantes: Prisma `package.json#prisma` deprecado para Prisma 7, aviso de actualizacion mayor Prisma 7 y warning Vite por chunk mayor a 500 kB.
- El navegador integrado fallo al usar `domSnapshot()` con `TypeError: o.incrementalAriaSnapshot is not a function`; la QA UI se completo usando evaluacion DOM acotada, localizadores, viewport capability y logs de consola.
- Se crearon datos QA locales `h31-*` y varias solicitudes/ventas/pagos de prueba; no existe endpoint de borrado general para limpiar todo sin riesgo. No quedan secretos en repo.
- Backlog no bloqueante posterior al cierre: revision legal formal, deploy/backups/monitoring, hardening de sesiones antes de produccion, storage externo para adjuntos/PDF, limpieza/retencion de tokens/logs, reportes detallados, exportaciones Excel/PDF, portal publico, integraciones externas, SII/facturacion, permisos finos en guards y enforcement transversal de clientes bloqueados si se decide.

## Commit sugerido

`docs(qa): close mvp global qa`
