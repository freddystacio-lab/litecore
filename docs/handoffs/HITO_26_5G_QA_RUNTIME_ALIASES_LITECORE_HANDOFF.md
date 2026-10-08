# Hito 26.5G - QA runtime de aliases LiteCore con Docker/PostgreSQL

## Que hizo
- Se trabajo desde el workspace obligatorio:
  `C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`.
- Se leyo el handoff 26.5F, el plan LiteCore, el handoff de chat, el cliente
  API frontend y las cuatro paginas migradas.
- Se inicio Docker Desktop, se levanto PostgreSQL/Adminer con Compose y se
  valido DB real local, migraciones, regresion, QA automatizada, HTTP
  alias/legacy y navegador.
- No se modifico codigo funcional, Prisma, migraciones, dependencias ni `.env`.

## Archivos modificados
- `README.md`
- `docs/SETUP_LOG.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/CHAT_HANDOFF.md`
- `docs/handoffs/HITO_26_5G_QA_RUNTIME_ALIASES_LITECORE_HANDOFF.md`

## Comandos ejecutados
- `Get-Location`
- `Test-Path docker-compose.yml`
- `Test-Path backend/package.json`
- `Test-Path frontend/package.json`
- `Test-Path docs/handoffs/HITO_26_5F_QA_GLOBAL_ALIASES_LITECORE_HANDOFF.md`
- `docker version`
- `docker compose up -d`
- `docker compose ps`
- `npm.cmd run db:check` en `backend/`
- `npx.cmd prisma migrate status` en `backend/`
- `npm.cmd run lint` en `backend/`
- `npm.cmd run build` en `backend/`
- `npm.cmd run lint` en `frontend/`
- `npm.cmd run build` en `frontend/`
- `npm.cmd run test:regression` en `backend/`
- `npm.cmd run test:qa` en `backend/`
- API temporal `npm.cmd run start:prod` en `backend/` con `PORT=3100`,
  `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=1`, `SWAGGER_ENABLED=1`
- Frontend temporal `npm.cmd run dev -- --host 127.0.0.1 --port 5173` en
  `frontend/` con `VITE_API_BASE_URL=http://127.0.0.1:3100`
- QA HTTP con Node/fetch contra `http://127.0.0.1:3100`
- QA navegador contra `http://127.0.0.1:5173`
- Limpieza de usuarios/datos QA temporales
- `docker compose down`
- `git diff --check`
- `git status --short`

## Resultados/pruebas
- Docker Desktop operativo; PostgreSQL healthy durante la QA.
- `db:check`: OK.
- `prisma migrate status`: 22 migraciones, schema al dia.
- Backend lint/build: OK.
- Frontend lint/build: OK; warning Vite conocido por chunk mayor a 500 kB.
- `test:regression`: `135/135` OK.
- `test:qa`: OK, regresion `135/135` y config safety `5/5`.
- QA HTTP: login ADMIN/STAFF, `401` sin token, `403` STAFF para borrado
  sensible, listas alias/legacy, creacion alias y lectura legacy por id para
  customers/tutors, subjects/pets, bookings/appointments y
  subject-records/clinical-records OK.
- Conflicto horario mantiene `APPOINTMENT_TIME_CONFLICT`.
- `subjectId` + `petId` distintos en `/subject-records` devuelve
  `400 VALIDATION_ERROR` claro.
- Respuestas revisadas sin `passwordHash`, `storageKey`, JWT plano fuera del
  login ni contenido clinico sensible nuevo en metadata de actividad.
- QA navegador: login ADMIN, Tutores, Mascotas, Citas y Fichas clinicas listan
  y abren formulario; UI conserva VetLite; viewport `390x760` sin overflow
  horizontal global; consola sin errores.
- API/frontend temporales apagados; puertos `3100`, `5173`, `5174`, `5433` y
  `8080` verificados sin listeners al cierre.

## Problemas o dudas
- Docker Desktop estaba apagado al inicio; se inicio correctamente desde el
  entorno y no bloqueo el hito.
- No se encontraron bugs funcionales que requirieran correcciones de codigo.
- Frontend conserva el warning existente de Vite por chunk mayor a 500 kB.
- El prompt `docs/prompts/HITO_26_5G_QA_RUNTIME_ALIASES_LITECORE.md` sigue
  sin trackear y se dejo intacto.

## Commit sugerido
`chore: complete LiteCore alias runtime QA`
