# Hito 26.5G - QA runtime de aliases LiteCore con Docker/PostgreSQL

**RAZONAMIENTO RECOMENDADO: ALTO**

## Instruccion corta

Lee este archivo completo y ejecuta el QA runtime que quedo pendiente en el
Hito 26.5F. Este hito solo debe validar en entorno real local que los aliases
LiteCore funcionan con base de datos, API y navegador.

No implementes features nuevas. Si encuentras un bug real, corrige lo minimo,
explica la causa y vuelve a probar.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docker-compose.yml
Test-Path backend/package.json
Test-Path frontend/package.json
Test-Path docs/handoffs/HITO_26_5F_QA_GLOBAL_ALIASES_LITECORE_HANDOFF.md
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/handoffs/HITO_26_5F_QA_GLOBAL_ALIASES_LITECORE_HANDOFF.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/CHAT_HANDOFF.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`

## Contexto

El Hito 26.5F confirmo lint/build/backend/frontend y `prisma validate`, pero
no pudo ejecutar DB, regresion, HTTP ni navegador porque Docker/PostgreSQL no
estaban disponibles.

Ahora el objetivo es completar esa parte pendiente.

Aliases backend:

- `/customers` sobre `/tutors`;
- `/subjects` sobre `/pets`;
- `/bookings` sobre `/appointments`;
- `/subject-records` sobre `/clinical-records`.

Pantallas frontend migradas:

- Tutores usa `customersApi`;
- Mascotas usa `subjectsApi`;
- Citas usa `bookingsApi`;
- Fichas clinicas usa `subjectRecordsApi`.

## Objetivo

Validar con runtime real:

- Docker/PostgreSQL disponible;
- migraciones al dia;
- regresion y QA automatizada;
- aliases LiteCore nuevos funcionan;
- rutas legacy VetLite siguen funcionando;
- frontend visible conserva VetLite;
- no hay exposicion nueva de datos sensibles.

## Alcance permitido

Puedes modificar codigo solo si encuentras bug real y pequeno.

Evitar modificar:

- `backend/prisma/schema.prisma`, salvo bug real directamente asociado;
- migraciones, salvo bug real directamente asociado;
- dependencias;
- rutas visibles frontend;
- labels visibles;
- `.env`.

No hacer commit.

## Preparacion de entorno

Si Docker Desktop esta apagado, intenta levantarlo de forma normal si el entorno
lo permite. Luego:

```powershell
docker compose up -d
```

Validar:

```powershell
docker compose ps
```

Luego en `backend/`:

```powershell
npm.cmd run db:check
npx.cmd prisma migrate status
```

Si Docker no puede levantarse desde el entorno, documenta el bloqueo y termina
sin inventar resultados.

## Verificaciones requeridas

### Backend y frontend

En `backend/`:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

En `frontend/`:

```powershell
npm.cmd run lint
npm.cmd run build
```

### QA HTTP alias/legacy

Levantar API temporal en un puerto libre, preferentemente `3100` o `3102`, con:

- `AUTH_ENABLED=1`
- `RATE_LIMIT_ENABLED=1`
- `SWAGGER_ENABLED=1`
- `DEMO_ADMIN_PASSWORD` temporal solo en proceso si necesitas seed.

Validar:

- login admin;
- `GET /customers` con token;
- `GET /tutors` con token;
- crear customer temporal por `/customers`;
- leerlo por `/tutors/:id` si aplica;
- `GET /subjects` y `GET /pets`;
- crear subject temporal por `/subjects` usando `customerId`;
- leerlo por `/pets/:id` si aplica;
- `GET /bookings` y `GET /appointments`;
- crear booking temporal por `/bookings` usando `subjectId`;
- conflicto horario mantiene `APPOINTMENT_TIME_CONFLICT`;
- `GET /subject-records` y `GET /clinical-records`;
- crear subject record temporal por `/subject-records` usando `subjectId`;
- `subjectId` + `petId` distintos devuelve error claro;
- requests sin token devuelven `401`;
- borrados sensibles mantienen `403` para rol sin permiso si preparas usuario
  STAFF temporal.

Limpia los datos temporales que sean seguros de limpiar.

### QA navegador

Si puedes levantar frontend temporal:

- login admin;
- Tutores: listar y abrir formulario;
- Mascotas: listar y abrir formulario;
- Citas: abrir calendario/lista y formulario;
- Fichas clinicas: listar y abrir formulario;
- confirmar que la UI visible sigue VetLite;
- responsive `390x760` sin overflow horizontal global;
- consola sin errores.

No necesitas probar todos los CRUDs completos si la regresion y QA HTTP ya
cubren alias/legacy; prioriza verificar que la UI no se rompio.

### Seguridad y privacidad

Confirmar en respuestas/auditoria revisada:

- no `passwordHash`;
- no JWT plano;
- no `storageKey`;
- no contenido clinico sensible nuevo en metadata de auditoria;
- no secrets.

### Cierre

Apagar servidores temporales que levantes y verificar puertos usados.

Ejecutar:

```powershell
git diff --check
git status --short
```

## Criterios de exito

- Docker/PostgreSQL operativo o bloqueo documentado claramente.
- DB check OK.
- Migraciones al dia.
- Regresion y QA pasan.
- HTTP alias/legacy OK.
- UI visible OK si se pudo probar navegador.
- Sin cambios Prisma/migraciones salvo correccion justificada.
- Handoff creado.

## Documentacion a actualizar

Actualizar:

- `README.md` si cambia algun comando o estado relevante;
- `docs/SETUP_LOG.md`;
- `docs/ROADMAP.md`;
- `docs/LITECORE_MIGRATION_PLAN.md`;
- `docs/SECURITY_CHECKLIST.md` si se detecta algo de seguridad;
- `docs/CHAT_HANDOFF.md`.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_5G_QA_RUNTIME_ALIASES_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.5G - QA runtime de aliases LiteCore con Docker/PostgreSQL

## Que hizo
- ...

## Archivos modificados
- ...

## Comandos ejecutados
- ...

## Resultados/pruebas
- ...

## Problemas o dudas
- ...

## Commit sugerido
`chore: complete LiteCore alias runtime QA`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_5G_QA_RUNTIME_ALIASES_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
