# Chat/hito

Hito 32.3 - Actualizacion controlada del backend a NestJS 11.

## Que hizo

- Actualizo coordinadamente la familia Nest 10 a Nest 11 compatible con Node
  22, junto con Config, Swagger, JWT, Passport, CLI y Schematics.
- Dejo Express 5.2.1, Multer 2.2.0 y transitivas seguras resueltas por los
  paquetes oficiales, sin `npm audit fix --force`, overrides ni resolutions.
- Reviso rutas, queries, middleware, errores, uploads, Swagger, guards y CORS.
  No encontro wildcards ni contratos que exigieran cambios de rutas o parser.
- Adapto solamente el tipo de `JWT expiresIn` requerido por JWT 11, sin cambiar
  el valor configurado ni el comportamiento runtime.

## Fuentes oficiales consultadas

- Guia oficial NestJS 10 a 11: https://docs.nestjs.com/migration-guide
- Guia oficial Express 5: https://expressjs.com/en/guide/migrating-5/
- File upload oficial NestJS: https://docs.nestjs.com/techniques/file-upload
- OpenAPI oficial NestJS: https://docs.nestjs.com/openapi/introduction
- Metadata, versiones, dependencias y peer dependencies publicadas en npm para
  cada paquete `@nestjs/*` actualizado.
- Advisories oficiales enlazados por `npm audit`, incluidos Nest core,
  file-type, Multer, lodash, js-yaml y qs.

## Versiones antes/despues

- `@nestjs/common`, `core`, `platform-express`, `testing`: `10.4.22` ->
  `11.1.28`.
- `@nestjs/config`: `3.3.0` -> `4.0.4`.
- `@nestjs/swagger`: `8.1.1` -> `11.4.5`.
- `@nestjs/jwt`: `10.2.0` -> `11.0.2`.
- `@nestjs/passport`: `10.0.3` -> `11.0.5`.
- `@nestjs/cli`: `10.4.9` -> `11.0.24`.
- `@nestjs/schematics`: `10.2.3` -> `11.1.0`.
- Runtime resuelto: Express `4.x` -> `5.2.1`; Multer `1.x` -> `2.2.0`.

## Archivos modificados

- `backend/package.json`
- `backend/package-lock.json`
- `backend/src/auth/auth.module.ts`
- `README.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`
- `docs/handoffs/HITO_32_3_ACTUALIZACION_CONTROLADA_NEST_11_HANDOFF.md`

No se modificaron Prisma, migraciones, `.env`, frontend funcional,
`docs/VetLite_QA_Test_Cases.xlsx` ni `landing/`.

## Comandos ejecutados

- Baseline y cierre con `npm.cmd ls`, `npm.cmd audit --omit=dev --json`,
  `npm.cmd outdated --json`, `npm.cmd view`, `npm.cmd run lint`,
  `npm.cmd run build` y `npm.cmd run test:qa`.
- Instalacion coordinada con `npm.cmd install`; npm regenero el lockfile.
- Smoke HTTP real aislado y QA navegador sobre servidores temporales con Auth,
  Swagger, CORS y rate limit activos.
- Cierre con consulta de bases QA, puertos, `git diff --check`, hashes/estado de
  Excel y `landing/`, y `git status --short`.

## Resultados funcionales

- Baseline previo: lint/build OK, regresion `216/216`, config safety `5/5`.
- Nest 11: lint/build OK, regresion aislada `216/216`, config safety `5/5`.
- Frontend lint/build OK; persiste solo warning Vite conocido por chunk grande.
- Smoke HTTP real: `15/15`.
- QA navegador: login, Dashboard, Tutores, calendario, adjunto/foto en Mascotas
  y Swagger OK; consola sin errores ni warnings.
- Bases temporales de regression/smoke eliminadas; servidores QA apagados.

## Audit antes/despues

- Antes: 12 vulnerabilidades de produccion, 3 altas y 9 moderadas.
- Despues: 0 vulnerabilidades de produccion.
- Sin peers invalidos ni duplicaciones Nest relevantes. `npm ls` conserva dos
  artefactos opcionales cross-platform de Sharp como extraneous en Windows;
  ya estaban presentes en el baseline y no participan en el runtime win32.

## Compatibilidad validada

- Arranque/config, Helmet, CORS, `x-request-id`, ValidationPipe, errores
  `VALIDATION_ERROR`, envelopes, filtro/interceptores y 404 uniforme.
- Login JWT valido/invalido, rutas protegidas, logout/revocacion, reset,
  RBAC/permisos y rate limit.
- Upload multipart valido/invalido, validacion binaria y descarga protegida.
- Swagger `/api/docs-json`, queries/filtros, aliases LiteCore y rutas legacy.
- Todos los modulos funcionales cubiertos por la regresion `216/216`.

## Problemas o dudas

- El primer `npm install` coordinado fue rechazado por peers antiguos antes de
  aplicar cambios; se actualizaron las declaraciones como conjunto y un
  `npm.cmd install` normal resolvio el arbol, sin force ni legacy peers.
- `npm ls` reporta dos opcionales de Sharp como extraneous en Windows aunque
  figuran en el lockfile como dependencias opcionales; no hay peers invalidos.
- Siguen fuera de alcance Prisma 7, TypeScript 7, Vite 8, frontend mayor y
  hardening productivo restante.

## Commit sugerido

`chore(backend): upgrade controlled Nest stack to v11`
