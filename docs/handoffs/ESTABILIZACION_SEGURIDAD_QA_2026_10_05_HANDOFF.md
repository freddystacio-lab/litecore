# Estabilizacion: seguridad no disponible y recorrido QA

## Resultado

- UI: 2FA y CAPTCHA deshabilitados, apagados y rotulados No disponible.
- Backend: no permite guardar true; error `400 SECURITY_FEATURE_UNAVAILABLE` antes de cualquier escritura parcial.
- Runtime: activar esos flags impide arrancar la API con error explicito. No se modifico ningun `.env` real.
- Compatibilidad: campos siguen presentes; GET informa false efectivo y `unsupportedConfiguredFeatures` si DB contiene true. No hay limpieza silenciosa en lectura. ADMIN puede guardar false; UI lo hace explicitamente con aviso. STAFF sigue sin permiso de escritura.
- Recuperacion de password se conserva. Su interruptor se retiro porque `passwordResetEnabled` tampoco controla Auth: ahora aparece No configurable desde esta pantalla y el formulario no envia esa preferencia. El campo legacy se conserva por compatibilidad, sin prometer efecto de seguridad. No se implementaron 2FA, CAPTCHA, refresh tokens ni nuevas migraciones.
- Guia manual creada en `docs/QA_MANUAL_ESTABILIZACION.md`: recorrido inicial y bloques por modulo con esperado/estado/comentarios. Excel preexistente no modificado por esta tarea.
- Opciones Bootstrap/React-Bootstrap, Mantine, MUI y CSS actual en `docs/DESIGN_OPTIONS_UI.md`. No se instalo ninguna biblioteca visual.

## Verificado

- Backend lint y build: OK.
- Frontend lint y build: OK; conserva aviso de bundle mayor a 500 kB.
- Servicio compilado con persistencia simulada: rechazo individual/conjunto de flags sin escritura parcial, lectura honesta de legacy, limpieza explicita y auditoria de actualizacion: OK.
- Funcion de configuracion compilada: activacion con metodo/proveedor valido rechazada; flags apagados aceptados: OK.
- Edge headless con frontend compilado y API simulada: ADMIN guarda ambos false, aviso desaparece y persiste en recarga de la prueba; STAFF no guarda; checkboxes siempre deshabilitados. Desktop y 390x760 sin overflow global ni errores JS: OK.
- Capturas inspeccionadas en el workspace de esta tarea: `qa-security-screenshots/`.
- `git diff --check`: OK al revisar cambios funcionales; repetir al cierre documental.

Estas verificaciones no sustituyen HTTP real, transacciones Prisma ni pruebas sobre PostgreSQL.

## Bloqueo real

`npm.cmd run test:qa` no pudo crear su base temporal: PostgreSQL 127.0.0.1:5433 inaccesible.
Se intento iniciar Docker Desktop y `docker compose up -d`. El log confirmo fallo
en `Docker/run/dockerInference` (socket inaccesible). Se detuvo el comando compose
de esta tarea que quedo esperando. No se reseteo Docker, no se tocaron volumenes,
no se borraron sockets ni se cambio la base demo. El runner fallo antes de crear
la DB temporal. No hay servidores QA de esta tarea abiertos.

## Pruebas agregadas, pendientes de ejecutar con DB

- `SET-SEC-001`: rechazo de flags y ausencia de cambios parciales.
- `SET-SEC-002`: legacy, lectura sin mutacion, STAFF 403 y limpieza ADMIN.
- Dos casos de arranque en config-safety; total esperado 7 frente a 5 anteriores.
- No declarar 218/218 ni 7/7 aprobados: son conteos esperados, no resultados de esta sesion.

Cuando Docker este operativo, ejecutar UNA vez `npm.cmd run test:qa` desde backend.
El runner usa una base aislada y la elimina al terminar. No ejecutar la regresion
directamente sobre demo ni hacer seed para arreglar credenciales.

## Preservado

Sin commit, backup, cambios Prisma ni instalacion de dependencias.
`docs/VetLite_QA_Test_Cases.xlsx` y `landing/` ya tenian cambios previos y se dejaron intactos.
