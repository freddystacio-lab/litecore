# Hito 32.2 - Aislamiento QA de datos demo y manuales

## MODELO Y RAZONAMIENTO RECOMENDADOS

- Modelo recomendado: `gpt-5.6`.
- Razonamiento recomendado: `ALTO`.
- Motivo: este hito automatiza creacion y eliminacion de estructuras QA en
  PostgreSQL. Un error podria afectar datos demo o manuales.

## Workspace obligatorio

Trabaja exclusivamente en:

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

Antes de leer o modificar archivos, confirma que existen en esa raiz:

- `README.md`
- `backend/package.json`
- `backend/prisma/schema.prisma`
- `backend/scripts/regression-suite.ts`
- `docs/CHAT_HANDOFF.md`

Si no existen, detente. No busques otros proyectos en OneDrive ni fuera de esa
ruta.

## Estado previo que debes respetar

- Hito 32.0 sincronizo la documentacion LiteCore.
- Hito 32.1 dividio el CSS global sin cambio visual.
- El MVP funcional esta cerrado y la regresion historica esta en verde.
- La suite actual puede fallar si la base demo contiene datos manuales, por
  ejemplo una caja abierta.
- `docs/VetLite_QA_Test_Cases.xlsx` tiene cambios del usuario y no debes tocarlo.
- `landing/` pertenece a otro trabajo y no debes tocarlo.
- No hagas commit.

Lee primero:

- `docs/CHAT_HANDOFF.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/handoffs/HITO_32_1_MODULARIZACION_CSS_FRONTEND_HANDOFF.md`
- `backend/package.json`
- `backend/scripts/regression-suite.ts`
- `backend/scripts/config-safety-check.ts`
- `backend/prisma/schema.prisma`
- `docker-compose.yml`

Revisa tambien todas las migraciones SQL que tengan triggers, enums o SQL
manual antes de elegir la estrategia de aislamiento.

## Problema a resolver

`npm.cmd run test:qa` no debe depender del contenido de la base demo ni borrar
datos creados manualmente por el usuario. Debe ejecutar la suite sobre un
destino PostgreSQL temporal, vacio y claramente identificado como QA.

La base demo/local normal debe quedar byte-logicamente intacta: mismos datos y
estados relevantes antes y despues de ejecutar QA.

## Objetivo funcional

Implementa un runner seguro para que el comando publico:

```powershell
npm.cmd run test:qa
```

realice de forma automatica:

1. validar la URL de PostgreSQL local recibida por entorno;
2. crear un schema o base temporal con nombre generado internamente y prefijo
   inequivoco de QA;
3. aplicar las migraciones reales del proyecto sobre ese destino temporal;
4. ejecutar db check, Prisma validate/status, frontend lint/build, regresion y
   config safety contra el entorno QA cuando corresponda;
5. eliminar el destino temporal en un bloque `finally`, tambien ante fallo;
6. devolver el exit code correcto al usuario.

Puedes elegir schema temporal o base temporal. Prefiere la alternativa mas
simple y segura que soporte todas las migraciones y triggers actuales. Explica
la decision en el handoff.

## Reglas de seguridad obligatorias

- Nunca ejecutar `DROP DATABASE`, `DROP SCHEMA`, `TRUNCATE` ni limpieza amplia
  sobre el destino configurado como demo/default.
- Todo nombre destructible debe generarse dentro del runner, usar un prefijo
  fijo como `litecore_qa_` y validarse con una expresion cerrada antes de
  eliminarlo.
- No aceptar desde input libre el nombre que se va a borrar.
- No imprimir passwords ni URLs completas con credenciales.
- No modificar `backend/.env` ni el `.env` raiz.
- No hardcodear secretos.
- No usar `npm audit fix --force`.
- No resetear migraciones ni volumenes Docker.
- No ejecutar `docker compose down -v`.
- Si no se puede demostrar que el destino es temporal QA, fallar de forma
  segura sin borrar nada.
- La limpieza debe ocurrir aunque regresion o config safety fallen.

## Alcance de implementacion esperado

Prioriza cambios en:

- un runner nuevo y pequeno dentro de `backend/scripts/`;
- scripts claros en `backend/package.json`;
- documentacion operativa minima.

No cambies reglas de negocio solo para hacer pasar pruebas. Si una prueba
revela un bug funcional real, documentalo y aplica solo un fix acotado si es
indispensable.

No modifiques Prisma models ni crees migraciones salvo que demuestres que no
existe una solucion segura con la estructura actual.

No agregues dependencias si Node, Prisma y las librerias existentes permiten
resolverlo razonablemente.

## Compatibilidad de comandos

- `test:qa` debe convertirse en la entrada aislada y recomendada.
- Puedes crear comandos internos explicitos, por ejemplo
  `test:qa:in-isolated-db`, pero no deben ser la opcion normal para el usuario.
- Evita que un comando interno destructivo parezca seguro para uso manual.
- `test:regression` debe quedar claramente documentado: o se ejecuta dentro
  del runner aislado, o exige una marca/entorno QA verificable.

## Verificaciones obligatorias

1. Ejecuta backend lint y build.
2. Ejecuta frontend lint y build.
3. Valida Prisma y migraciones en el destino temporal.
4. Ejecuta `npm.cmd run test:qa` al menos dos veces consecutivas.
5. Confirma que todos los casos actuales de regresion y config safety pasan.
6. Antes de QA, registra conteos y estados representativos de la base demo,
   incluyendo cajas abiertas/cerradas y entidades principales.
7. Despues de QA, demuestra que esos conteos y estados demo no cambiaron.
8. Confirma que no quedaron schemas/bases temporales QA tras exito.
9. Verifica el camino de fallo de forma controlada y confirma que tampoco deja
   estructuras QA. No rompas codigo ni datos reales para forzar el fallo.
10. Ejecuta `git diff --check`.
11. Revisa `git status --short` y confirma que Excel y `landing/` siguen
    intactos.

No es necesario hacer QA visual de todas las pantallas: este hito es de
infraestructura de pruebas. Solo levanta navegador si modificas comportamiento
runtime visible, lo cual no se espera.

## Documentacion

Actualiza de forma breve y consistente:

- `README.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`

Documenta:

- como ejecutar la QA aislada;
- que estructura temporal usa;
- que protecciones impiden tocar la demo;
- como se garantiza limpieza en exito y fallo;
- cualquier limitacion real restante.

## Fuera de alcance

- nuevas funcionalidades del producto;
- E2E completo de navegador;
- actualizacion de Nest, Prisma o dependencias;
- redisenos frontend;
- cambios en CSS modularizado;
- backups productivos;
- CI/CD remoto;
- multiempresa;
- cambios a `docs/VetLite_QA_Test_Cases.xlsx`;
- cambios a `landing/`.

## Handoff obligatorio

Al terminar, crea o reemplaza:

`docs/handoffs/HITO_32_2_AISLAMIENTO_QA_DATOS_DEMO_HANDOFF.md`

Debe incluir solamente:

- Chat/hito
- Que hizo
- Archivos modificados
- Estrategia de aislamiento elegida y por que
- Comandos ejecutados
- Resultados/pruebas
- Evidencia de que la base demo no cambio
- Evidencia de limpieza en exito y fallo
- Problemas o dudas
- Commit sugerido

No hagas commit. En tu respuesta final, no repitas el informe completo: indica
solo la ruta del handoff y un resumen de una linea.
