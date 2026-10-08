# Hito 32.0 - Sincronizacion documental LiteCore

## MODELO Y RAZONAMIENTO RECOMENDADOS

- Modelo recomendado: `gpt-5.6-terra`.
- Razonamiento recomendado: `MEDIO`.
- Alternativa si ese modelo no esta disponible: `gpt-5.6` con razonamiento `BAJO` o `MEDIO`.

Este es un trabajo principalmente documental y de lectura amplia. Prioriza
consistencia, precision y economia de tokens. No explores codigo que no sea
necesario para comprobar una afirmacion concreta.

## Workspace obligatorio

Trabaja exclusivamente en:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No uses como workspace:

```text
C:\Users\jorge\OneDrive\Documentos
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Antes de cualquier cambio, confirma que existen:

- `README.md`
- `backend/package.json`
- `frontend/package.json`
- `docs/LITECORE_STRATEGY.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`

Si no existen en el directorio actual, detente. No busques recursivamente por
todo `C:\Users\jorge` y no trabajes en otro proyecto candidato.

## Estado Git que debes respetar

El archivo siguiente ya tiene cambios del usuario/chat base y no debe
restaurarse, reemplazarse ni agregarse al alcance:

```text
docs/VetLite_QA_Test_Cases.xlsx
```

La carpeta `landing/` tambien puede aparecer como untracked y pertenece a otro
trabajo del usuario. Ignorala por completo.

No hagas commit. No ejecutes `git add`. No reviertas cambios previos.

## Lectura minima requerida

Lee completos o por secciones relevantes:

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/DOMAIN_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/DOCUMENTATION_GUIDE.md`
- los handoffs de `HITO_26_13`, `HITO_27_3`, `HITO_28_4`, `HITO_29_3`,
  `HITO_30_6`, `HITO_31_0` y `HITO_31_1` si existen.

Usa `rg` para localizar contradicciones. No pegues archivos completos en el
chat ni produzcas una narracion larga de exploracion.

## Contexto confirmado por el chat base

Al 15 de julio de 2026, el proyecto tiene:

- 33 modelos Prisma y 30 migraciones;
- backend NestJS/Prisma/PostgreSQL con Auth, auditoria, aliases LiteCore,
  operaciones, inventario, cotizaciones, ventas, pagos, caja, notificaciones,
  dashboard y privacidad;
- frontend React/Vite con 20 rutas principales;
- cierre historico de regresion `216/216` y config safety `5/5`;
- frontend `npm audit --omit=dev` sin vulnerabilidades productivas;
- backend `npm audit --omit=dev` con una fotografia actual de 12
  vulnerabilidades: 3 altas y 9 moderadas, principalmente transitivas del
  stack Nest/Express/Swagger/Multer;
- almacenamiento local de adjuntos/PDF, JWT en `localStorage`, rate limit en
  memoria y ausencia de deploy/backups/monitoring productivos;
- reglas de notificacion implementadas como servicio interno, pero sin
  scheduler persistente que las ejecute periodicamente;
- una caja demo abierta desde una prueba manual previa. Por esto la suite
  actual falla desde `CASH-001` aunque el cierre historico haya sido verde.
  Es un problema de aislamiento/precondicion de QA, no una confirmacion de bug
  funcional de Caja;
- archivos frontend grandes pendientes de modularizacion, especialmente
  `frontend/src/styles.css` con 5.189 lineas.

## Decision de nombre

Usa `LiteCore` como nombre canonico de la base reusable.

- `VetLite` sigue siendo el preset veterinario visible.
- Corrige usos actuales de `CoreLite` cuando se refieran al producto base.
- No alteres nombres historicos dentro de mensajes de commit ya registrados,
  nombres de archivos existentes o citas historicas cuando cambiarlos pueda
  falsear el historial.

## Objetivo

Sincronizar la documentacion vigente con la implementacion real y dejar una
fuente clara de estado actual, riesgos y siguiente etapa de estabilizacion.

No abrir nuevas funcionalidades. No convertir backlog en promesas.

## Cambios requeridos

### 1. README actual

Corrige afirmaciones obsoletas, especialmente las que todavia describen como
futuros:

- ventas frontend;
- pagos;
- caja diaria;
- dashboard/reportes operativos;
- privacidad ya implementada;
- flags de modulos ya activos en la demo.

No reescribas todo el README en este hito. Haz correcciones acotadas y agrega
enlaces a documentos especializados cuando ayude a reducir repeticion.

### 2. Estrategia LiteCore

Actualiza la matriz de `docs/LITECORE_STRATEGY.md` para reflejar:

- Sales con backend y frontend MVP;
- Payments y CashSessions implementados como MVP interno;
- Dashboard/Reports operativo read-only;
- Notifications in-app implementadas, con scheduler pendiente;
- privacidad MVP implementada;
- aliases LiteCore y backfill de enums completados;
- limitacion actual: una instancia/configuracion de negocio, no SaaS
  multiempresa.

### 3. Alcance y backlog

Actualiza `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md` con estos puntos de
estabilizacion:

- aislar la suite automatizada de los datos demo/manuales o ejecutar contra
  una base/schema QA dedicado;
- actualizacion controlada del stack Nest, sin `npm audit fix --force`;
- modularizacion CSS sin cambio visual;
- separar gradualmente archivos TypeScript gigantes;
- automatizacion E2E de navegador versionada;
- scheduler persistente para reglas de notificacion;
- definir el contrato de una instancia por negocio versus multiempresa futura.

Mantener como riesgos productivos:

- JWT en `localStorage`;
- storage local;
- rate limit en memoria;
- backups, restore, monitoring y runbooks ausentes;
- validacion legal formal;
- enforcement transversal de clientes bloqueados;
- permisos finos aun no sustituyen todos los guards.

### 4. Roadmap y arquitectura

Registra una etapa nueva de estabilizacion post-MVP:

- Hito 32.0: sincronizacion documental;
- Hito 32.1: modularizacion CSS sin rediseno;
- siguiente prioridad: aislamiento QA y luego actualizacion controlada de
  dependencias.

No cambies la numeracion historica anterior.

Actualiza `docs/OPERATIONAL_ARCHITECTURE.md`, `docs/REUSABLE_SYSTEMS.md` o
`docs/DOCUMENTATION_GUIDE.md` solo si contienen afirmaciones vigentes
contradictorias. Evita churn documental innecesario.

### 5. Historial y handoff

- Agrega una entrada breve en `docs/SETUP_LOG.md`.
- Actualiza `docs/CHAT_HANDOFF.md` con el estado de estabilizacion.
- No borres entradas historicas que eran correctas en su momento.

## Fuera de alcance

- No modificar Prisma ni migraciones.
- No modificar backend o frontend funcional.
- No modificar CSS.
- No instalar ni actualizar dependencias.
- No levantar servidores ni Docker salvo que sea estrictamente necesario para
  comprobar una afirmacion, lo cual no deberia serlo.
- No ejecutar suites largas.
- No modificar el Excel QA.
- No hacer commit.

## Verificaciones obligatorias

Ejecuta:

```powershell
rg -n "CoreLite|LiteCore" README.md docs
rg -n "Payments/Cash futuro|no implementado|Reports futuro|pagos preparados para futuro|reportes preparados para futuro" README.md docs
rg -n "Hito 32.0|Hito 32.1|aislamiento.*QA|modularizacion CSS" README.md docs
rg -n "[^\x00-\x7F]" README.md docs
git diff --check
git status --short
```

La busqueda de no ASCII puede encontrar contenido historico ya existente. No
hagas una reescritura masiva por eso; informa hallazgos nuevos atribuibles a
este hito.

Comprueba expresamente que `docs/VetLite_QA_Test_Cases.xlsx` conserva su cambio
previo y que no fue sobrescrito.

## Criterios de exito

- `LiteCore` queda como nombre canonico vigente.
- README, estrategia, alcance y roadmap coinciden con el codigo actual.
- Ventas, pagos, caja, reportes y privacidad no aparecen como modulos futuros
  cuando ya estan implementados.
- Los riesgos encontrados el 15 de julio quedan registrados sin exagerarlos.
- La documentacion distingue demo local, MVP y produccion.
- No hay cambios funcionales ni commit.

## Handoff obligatorio

Crea:

```text
docs/handoffs/HITO_32_0_SINCRONIZACION_DOCUMENTAL_LITECORE_HANDOFF.md
```

Formato:

```md
# Hito 32.0 - Sincronizacion documental LiteCore

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

Commit sugerido esperado:

```text
docs: sync LiteCore MVP status and technical debt
```

En el chat responde solamente:

```text
Handoff creado: docs/handoffs/HITO_32_0_SINCRONIZACION_DOCUMENTAL_LITECORE_HANDOFF.md

Resumen: <una o dos lineas>
```
