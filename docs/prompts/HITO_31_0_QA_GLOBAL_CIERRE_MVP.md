# Hito 31.0 - QA global de cierre LiteCore/VetLite MVP

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito es de cierre. No abrir funcionalidades nuevas. Solo validar, documentar y corregir bugs bloqueantes o inconsistencias claras.

## Workspace obligatorio

Usa este workspace:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No trabajes en:

```text
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Antes de trabajar, lee:

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/DOMAIN_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/VetLite_QA_Test_Cases.xlsx`
- ultimo handoff: `docs/handoffs/HITO_30_6_QA_INTEGRAL_PRIVACIDAD_HANDOFF.md`

## Objetivo

Ejecutar QA global de cierre del MVP base LiteCore/VetLite.

Validar que lo construido funciona como sistema integrado:

- Auth y seguridad base;
- usuarios, roles y permisos;
- configuracion del negocio/preset;
- clientes/tutores;
- sujetos/mascotas;
- agenda/citas;
- atenciones;
- servicios;
- fichas/registros;
- recordatorios;
- campos personalizados;
- adjuntos/galeria;
- documentos/PDF;
- cotizaciones;
- productos/inventario;
- ventas;
- pagos;
- caja;
- dashboard/reportes;
- notificaciones;
- privacidad.

No implementar features nuevas.
No cambiar Prisma salvo bug bloqueante.
No hacer rediseno visual.
No agregar librerias.
No abrir modulos nuevos.

## Criterio de bugs permitidos

Solo corregir si:

- rompe build/lint/tests;
- rompe login o navegacion principal;
- rompe flujo core ya implementado;
- filtra secretos o datos sensibles no permitidos;
- deja una accion critica sin permiso;
- genera inconsistencia grave de stock, venta, pago, caja o privacidad.

Si es mejora, backlog.

## Verificaciones obligatorias

Prisma:

```powershell
npx.cmd prisma validate
npx.cmd prisma migrate status
```

Backend:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

Frontend:

```powershell
npm.cmd run lint
npm.cmd run build
```

Git:

```powershell
git diff --check
git status --short
```

## QA manual/API requerida

Validar al menos:

### Auth y equipo

- login ADMIN;
- login STAFF;
- ruta protegida sin token devuelve 401;
- accion ADMIN con STAFF devuelve 403;
- logout invalida token.

### Operacion base

- clientes/tutores listan;
- sujetos/mascotas listan;
- citas/agenda cargan;
- atencion puede verse/listarse;
- servicios listan;
- fichas/registros listan;
- recordatorios listan.

### Comercial

- productos/inventario cargan;
- resumen de inventario responde;
- cotizaciones cargan;
- ventas cargan;
- pagos asociados a venta cargan;
- caja diaria carga.

### Plataforma reusable

- business settings carga;
- labels/preset no rompen UI visible VetLite;
- campos personalizados cargan;
- adjuntos/galeria no exponen `storageKey`;
- documentos/PDF no exponen `snapshot` ni `storageKey`;
- dashboard carga;
- notificaciones cargan.

### Privacidad

- `/privacy-requests` carga para ADMIN;
- STAFF bloqueado;
- exportacion JSON responde;
- bloqueo/anonimizacion endpoint responde como esperado;
- busqueda de secretos sin hallazgos funcionales.

## QA navegador requerida

Levantar backend/frontend temporal si es posible.

Validar en navegador:

- login;
- dashboard;
- clientes/tutores;
- sujetos/mascotas;
- citas/calendario;
- atenciones;
- productos/inventario;
- ventas;
- caja;
- privacidad;
- responsive `390x760` al menos en dashboard y una pantalla operacional compleja.

Si el navegador integrado falla, documentar la limitacion y respaldar con API/build/tests.

## Busquedas de seguridad

Ejecutar:

```powershell
rg -n "passwordHash|tokenHash|jtiHash|storageKey|JWT|base64" README.md docs backend/src frontend/src
rg -n "TODO|FIXME|throw new Error\\(|console\\.log" backend/src frontend/src
```

No corregir automaticamente todos los hallazgos. Clasificar:

- bloqueante;
- no bloqueante conocido;
- falso positivo;
- backlog.

## Documentacion y Excel

Actualizar:

- `README.md`
- `docs/ROADMAP.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

Crear o actualizar una seccion de cierre que diga:

- que se valido;
- que queda como backlog;
- warnings conocidos;
- criterios para considerar cerrado el MVP base.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_31_0_QA_GLOBAL_CIERRE_MVP_HANDOFF.md
```

Formato:

```md
# Hito 31.0 - QA global de cierre LiteCore/VetLite MVP

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_31_0_QA_GLOBAL_CIERRE_MVP_HANDOFF.md

Resumen: <una frase corta>
```
