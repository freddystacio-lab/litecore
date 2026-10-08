# Hito 32.3 - Actualizacion controlada del backend a NestJS 11

## MODELO Y RAZONAMIENTO RECOMENDADOS

- Modelo recomendado: `gpt-5.6`.
- Razonamiento recomendado: `ALTO`.
- Motivo: es un salto mayor de framework con impacto potencial en Express,
  rutas, multipart, Swagger, guards y manejo global de errores.

## Workspace obligatorio

Trabaja exclusivamente en:

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

Confirma primero que existen:

- `backend/package.json`
- `backend/package-lock.json`
- `backend/src/main.ts`
- `backend/src/app.module.ts`
- `backend/scripts/qa-isolated-runner.ts`
- `docs/CHAT_HANDOFF.md`

Si no existen, detente. No busques otros proyectos en OneDrive.

## Precondiciones y cambios ajenos

- Hito 32.2 dejo `npm.cmd run test:qa` aislado en una base PostgreSQL temporal.
- Debes usar ese runner para la regresion completa.
- `docs/VetLite_QA_Test_Cases.xlsx` tiene cambios del usuario: no tocar.
- `landing/` pertenece a otro trabajo: no tocar.
- No hagas commit.

Lee primero:

- `docs/CHAT_HANDOFF.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_32_2_AISLAMIENTO_QA_DATOS_DEMO_HANDOFF.md`
- `backend/package.json`
- `backend/src/main.ts`
- `backend/src/app.module.ts`
- `backend/src/common/`
- `backend/src/auth/`
- `backend/src/attachments/`
- `backend/scripts/regression-suite.ts`

## Situacion verificada antes del hito

Al 2026-07-16:

- backend `npm audit --omit=dev`: 12 vulnerabilidades, 3 altas y 9 moderadas;
- frontend `npm audit --omit=dev`: 0 vulnerabilidades;
- vulnerabilidades backend concentradas en Nest, Express, Multer, Swagger y
  transitivas como lodash, js-yaml, qs y file-type;
- familia principal actual: Nest 10, Config 3 y Swagger 8;
- npm propone versiones seguras dentro de Nest 11, pero es un cambio mayor;
- regresion funcional actual: 216/216 y config safety 5/5.

Repite `npm audit --omit=dev --json`, `npm outdated --json` y `npm view` antes
de instalar, porque las versiones disponibles pueden cambiar.

## Fuentes permitidas

Para decisiones tecnicas usa solo fuentes primarias:

- guia oficial de migracion NestJS 11;
- documentacion oficial NestJS;
- metadata y peer dependencies publicadas en npm;
- advisories oficiales enlazados por `npm audit`.

No bases la migracion en blogs, respuestas genericas ni `npm audit fix --force`.
Registra en el handoff las fuentes oficiales realmente consultadas.

## Objetivo

Actualizar de forma coordinada y compatible la familia Nest necesaria para
eliminar las vulnerabilidades conocidas del backend sin cambiar contratos de
negocio, datos, rutas ni UI.

Paquetes candidatos a revisar como conjunto:

- `@nestjs/common`
- `@nestjs/core`
- `@nestjs/platform-express`
- `@nestjs/testing`
- `@nestjs/config`
- `@nestjs/swagger`
- `@nestjs/jwt`
- `@nestjs/passport`
- `@nestjs/cli`
- `@nestjs/schematics`

Instala versiones estables compatibles entre si y con Node 22. No actualices
paquetes solo porque existe una version mas nueva.

## Fuera de alcance estricto

- Prisma 7;
- TypeScript 7;
- Vite 8;
- React o React Router mayores;
- Zod 4;
- FullCalendar u otras librerias frontend;
- cambios de schema Prisma o migraciones;
- nuevas funcionalidades;
- redisenos;
- refactors amplios;
- `npm audit fix --force`;
- overrides/resolutions sin justificacion demostrable;
- cambios en `.env`;
- cambios en Excel QA o `landing/`.

Actualizaciones patch claramente seguras de dependencias directas pueden
incluirse solo si son necesarias para compatibilidad o seguridad del salto
Nest. Documenta cada una.

## Estrategia obligatoria

1. Captura baseline:
   - versiones instaladas;
   - `npm audit --omit=dev`;
   - lint/build;
   - una ejecucion de `test:qa` aislada.
2. Lee la migracion oficial Nest 11 y revisa especialmente:
   - Express 5;
   - cambios de rutas/wildcards;
   - query parsing;
   - status codes y manejo de errores;
   - middleware y multipart/Multer;
   - Swagger/OpenAPI.
3. Actualiza package y lockfile con comandos npm normales y versiones
   compatibles. No edites el lockfile a mano.
4. Aplica solo adaptaciones de codigo exigidas por el framework.
5. Repite todas las verificaciones y compara contratos con el baseline.
6. Si no puedes eliminar una vulnerabilidad sin otro salto mayor fuera de
   alcance, no escondas el resultado: documenta advisory, paquete, exposicion
   real y siguiente accion.

## Compatibilidad que debes preservar

- arranque y validacion de configuracion;
- Helmet, CORS y `x-request-id`;
- `ValidationPipe` y errores `VALIDATION_ERROR`;
- envelope uniforme de exito/error;
- filtro global e interceptores;
- login JWT, logout/revocacion, reset, RBAC y permisos;
- rate limit;
- uploads multipart y validacion binaria;
- Swagger y `/api/docs-json`;
- aliases LiteCore y rutas legacy;
- 404 estandar;
- todos los modulos funcionales existentes.

No cambies rutas ni payloads para acomodar la migracion salvo incompatibilidad
oficial inevitable y demostrada. En ese caso, detente y documenta antes de
romper compatibilidad.

## Verificaciones obligatorias

En backend:

- `npm.cmd run lint`
- `npm.cmd run build`
- `npm.cmd run test:qa`
- `npm.cmd audit --omit=dev`
- `npm.cmd ls` para detectar peers invalidos o duplicaciones relevantes

Resultado minimo esperado:

- regresion 216/216;
- config safety 5/5;
- base demo intacta y sin bases temporales QA restantes;
- cero peers invalidos;
- vulnerabilidades de produccion eliminadas o reducidas con explicacion
  verificable de cualquier remanente.

Smoke HTTP real obligatorio con Auth activa:

- `GET /health` publico;
- `POST /auth/login` valido e invalido;
- ruta protegida sin token `401` y con token `200`;
- `GET /api/docs-json` y operacion representativa documentada;
- ruta inexistente con envelope 404;
- query/filter real de un listado;
- upload multipart valido e invalido;
- CORS permitido y origen no permitido;
- rate limit en endpoint sensible;
- alias LiteCore y ruta legacy equivalentes.

QA navegador corta:

- login;
- dashboard;
- una pantalla CRUD;
- calendario;
- adjuntos;
- Swagger;
- consola sin errores nuevos.

Al cerrar:

- apaga servidores QA;
- confirma puertos libres;
- ejecuta `git diff --check`;
- revisa `git status --short`;
- confirma que Excel y `landing/` no cambiaron.

## Documentacion

Actualiza brevemente:

- `README.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`

Registra versiones antes/despues, resultado audit antes/despues, ajustes de
compatibilidad y riesgos restantes reales.

## Handoff obligatorio

Crea o reemplaza:

`docs/handoffs/HITO_32_3_ACTUALIZACION_CONTROLADA_NEST_11_HANDOFF.md`

Debe incluir solamente:

- Chat/hito
- Que hizo
- Fuentes oficiales consultadas
- Versiones antes/despues
- Archivos modificados
- Comandos ejecutados
- Resultados funcionales
- Audit antes/despues
- Compatibilidad validada
- Problemas o dudas
- Commit sugerido

No hagas commit. En la respuesta final indica solo la ruta del handoff y un
resumen de una linea.
