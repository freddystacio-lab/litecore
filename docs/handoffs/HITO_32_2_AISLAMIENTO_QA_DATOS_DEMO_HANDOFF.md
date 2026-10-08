# Chat/hito

Hito 32.2 - Aislamiento QA de datos demo y manuales.

## Que hizo

- Convirtio `npm.cmd run test:qa` en la entrada publica que crea una base
  PostgreSQL temporal vacia, aplica las migraciones reales, ejecuta QA y la
  elimina en `finally`.
- Valida protocolo PostgreSQL, host loopback, puerto, base fuente normal y
  `APP_ENV`; no acepta un nombre destructible desde input ni imprime secretos.
- Genera nombres `litecore_qa_<timestamp>_<hex>` y exige el patron cerrado
  `^litecore_qa_[0-9]{13}_[a-f0-9]{12}$` antes de terminar conexiones o borrar.
- Protegio `test:regression` para que falle antes de la suite si URL, nombre y
  marcador interno no prueban que el destino pertenece al runner aislado.
- Agrego un fallo controlado solo para verificar el `finally`, sin romper
  codigo ni tocar datos reales.

## Archivos modificados

- `backend/scripts/qa-isolated-runner.ts`
- `backend/scripts/qa-target-guard.ts`
- `backend/package.json`
- `README.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`
- `docs/handoffs/HITO_32_2_AISLAMIENTO_QA_DATOS_DEMO_HANDOFF.md`

No se modificaron Prisma models, migraciones, dependencias, reglas de negocio,
`.env`, `docs/VetLite_QA_Test_Cases.xlsx` ni `landing/`.

## Estrategia de aislamiento elegida y por que

- Se eligio una base PostgreSQL temporal completa, no un schema temporal.
- Las 30 migraciones usan enums y tablas sin calificar, varios `ALTER TYPE`,
  funciones/triggers PL/pgSQL y dos grupos de indices parciales SQL manuales.
  Una base nueva conserva el comportamiento real de `public` y evita depender
  de `search_path` durante migraciones, ejecucion de funciones y Prisma.
- La URL normal se usa solo para una conexion administrativa local que crea y
  elimina el nombre generado; todos los comandos de aplicacion reciben una URL
  distinta hacia la base QA.
- La limpieza termina conexiones cuyo `datname` coincide exactamente con el
  nombre QA validado y luego ejecuta `DROP DATABASE` sobre ese mismo nombre.
  Nunca usa `DROP SCHEMA`, `TRUNCATE`, reset de migraciones ni volumenes.

## Comandos ejecutados

- Lectura del prompt, documentos requeridos, package scripts, regression/config
  safety, schema Prisma, Docker Compose y las 30 migraciones SQL completas.
- `docker compose up -d` sin reset ni eliminacion de volumenes.
- `npm.cmd run db:check` y huella logica read-only inicial de todas las tablas
  demo con estados representativos.
- `npm.cmd run lint` en backend durante implementacion.
- `$env:LITECORE_QA_TEST_FAILURE='after-migrations'; npm.cmd run test:qa` y
  retiro inmediato de la variable del proceso.
- `npm.cmd run test:qa` dos veces consecutivas.
- `npm.cmd run test:regression` directo para verificar el guard.
- Huella logica read-only final, consulta de `pg_database` para
  `litecore_qa_%`, hash de Excel, `git diff --check` y `git status --short`.

## Resultados/pruebas

- Backend lint/build: OK.
- Frontend lint/build: OK; se mantiene el warning conocido de Vite por chunk
  mayor a 500 kB.
- Cada `test:qa` creo una base vacia, aplico las 30 migraciones con
  `prisma migrate deploy`, y paso `db:check`, Prisma validate/migrate status,
  regression `216/216` y config safety `5/5`.
- Dos ejecuciones consecutivas de `test:qa`: OK, ambas con codigo 0.
- `test:regression` directo contra la URL demo: rechazo esperado con codigo 1
  antes de build, API o mutaciones.
- `git diff --check`: OK. El Excel conserva el SHA-256 inicial
  `11BEDF015E9F3C88AD15FF9B4037EF0B85792CBEA7A9AC19F65E19D05D8A2DCC` y
  `landing/` conserva su estado previo no rastreado; ninguno fue tocado.
- Warnings no bloqueantes existentes: `package.json#prisma` deprecado para
  Prisma 7 y actualizacion mayor disponible; no se actualizaron dependencias.

## Evidencia de que la base demo no cambio

- Huella SHA-256 logica de todas las tablas de aplicacion antes de QA:
  `20368003327a0382c841a9f364211b1325e94d3c84eac009377510a311b5fc9b`.
- Huella despues del fallo controlado y dos QA completas: exactamente el mismo
  valor; comparacion automatica `DEMO_SNAPSHOT_MATCH=true`.
- Estados representativos antes/despues identicos: caja `OPEN=1`, `CLOSED=3`;
  atenciones `IN_PROGRESS=4`, `COMPLETED=4`, `CANCELLED=9`; citas
  `SCHEDULED=11`, `CONFIRMED=1`, `COMPLETED=1`; ventas `PENDING=5`,
  `CONFIRMED=4`; productos `6`, stock total `35.000`, activos `3` y con control
  de stock `5`.
- Tambien coincidieron conteo y digest por fila agregada de usuarios, clientes,
  mascotas, configuracion, inventario, cotizaciones, pagos, auditoria,
  privacidad, documentos, adjuntos y demas tablas de aplicacion.

## Evidencia de limpieza en exito y fallo

- Fallo controlado despues de aplicar las 30 migraciones: codigo 1, mensaje
  esperado, base `litecore_qa_1784227439683_f259292e93f2` eliminada en
  `finally` y consulta posterior `QA_DATABASES_AFTER_CONTROLLED_FAILURE=[]`.
- Primera ejecucion exitosa: elimino
  `litecore_qa_1784227464101_a5cd63006965`.
- Segunda ejecucion exitosa: elimino
  `litecore_qa_1784227728910_6e0d94cba6ab`.
- Consulta final `QA_DATABASES_REMAINING=[]`.

## Problemas o dudas

- El PostgreSQL local debe estar disponible y el usuario de `DATABASE_URL`
  necesita permisos `CREATEDB`, terminacion de conexiones propias y
  `DROP DATABASE`; el usuario Docker local actual los tiene.
- Un cierre forzado del proceso o del sistema operativo que impida ejecutar
  JavaScript tambien impide entrar al `finally`. Por seguridad el runner no
  busca ni elimina bases QA antiguas que no fueron generadas en su ejecucion.
- No hubo bugs funcionales ni cambios de negocio.

## Commit sugerido

`test(qa): isolate regression in temporary database`
