# Hito 31.1 - Documento final de alcance y backlog priorizado

## RAZONAMIENTO RECOMENDADO

MEDIO-ALTO.

Este hito es documental y de cierre. No implementar codigo. No abrir features nuevas. El objetivo es dejar una foto oficial del MVP base y una guia practica para QA manual/demo.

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
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/VetLite_QA_Test_Cases.xlsx`
- `docs/handoffs/HITO_31_0_QA_GLOBAL_CIERRE_MVP_HANDOFF.md`

## Objetivo

Crear un documento final que responda con claridad:

- que es CoreLite;
- que es VetLite;
- que incluye el MVP base;
- que se puede demoear hoy;
- que NO incluye el MVP;
- que queda como backlog;
- que falta antes de produccion;
- como debe hacer QA manual el usuario.

## Documento nuevo requerido

Crear:

```text
docs/MVP_FINAL_SCOPE_AND_BACKLOG.md
```

Debe estar en Markdown, ASCII y orientado a decision/producto.

## Estructura minima del documento

### 1. Resumen ejecutivo

Explicar en pocas lineas:

- CoreLite es la base reusable;
- VetLite es el primer preset;
- el MVP esta cerrable para demo local/portafolio;
- no es aun despliegue productivo final.

### 2. Alcance incluido

Listar por bloques:

- plataforma y seguridad;
- configuracion y presets;
- clientes/sujetos/agenda;
- atenciones;
- servicios/fichas/recordatorios;
- campos personalizados;
- adjuntos/documentos;
- inventario;
- cotizaciones;
- ventas/pagos/caja;
- dashboard/notificaciones;
- privacidad.

Para cada bloque, indicar:

- estado;
- rutas/pantallas principales;
- observaciones relevantes.

### 3. Flujos demo recomendados

Definir 5 a 8 flujos concretos para mostrar:

- login y dashboard;
- crear/ver cliente y sujeto;
- agenda/cita;
- atencion con servicio/producto;
- inventario y alerta;
- cotizacion/PDF;
- venta/pago/caja;
- privacidad/exportacion/anonimizacion.

### 4. QA manual recomendado para el usuario

Crear checklist simple, ordenado y ejecutable manualmente.

Debe indicar:

- modulo;
- accion;
- resultado esperado;
- si se valida en UI, API o ambos.

Puede referenciar `docs/VetLite_QA_Test_Cases.xlsx`, pero el documento debe ser entendible sin abrir el Excel.

### 5. Fuera de alcance del MVP

Separar explicitamente:

- facturacion tributaria/SII;
- integraciones externas;
- emails/WhatsApp/SMS;
- portal publico;
- multiempresa/multisucursal real;
- offline/PWA;
- deploy productivo;
- backups/monitoring;
- revision legal formal;
- permisos finos reemplazando todos los guards;
- enforcement transversal de clientes bloqueados;
- reportes avanzados;
- exportaciones Excel/PDF de privacidad.

### 6. Backlog priorizado

Ordenar backlog en:

- P0 antes de produccion;
- P1 demo comercial;
- P2 crecimiento;
- P3 exploratorio.

No convertir backlog en promesas.

### 7. Riesgos conocidos

Incluir:

- warning Vite bundle grande;
- warning Prisma `package.json#prisma` deprecado;
- vulnerabilidades transitivas npm conocidas del stack Nest/Swagger si siguen documentadas;
- almacenamiento local de archivos para MVP;
- JWT/localStorage como decision MVP;
- validacion legal pendiente en privacidad;
- snapshots historicos conservados.

### 8. Criterio de cierre

Definir que significa "MVP base cerrado":

- tests verdes;
- QA global documentado;
- flujos principales operables;
- backlog separado;
- sin bugs bloqueantes conocidos.

## Actualizaciones documentales

Actualizar:

- `README.md`
- `docs/ROADMAP.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`

No modificar:

- Prisma;
- backend funcional;
- frontend funcional;
- dependencias;
- migraciones.

## Verificaciones

Ejecutar solo verificaciones documentales:

```powershell
rg --files docs
rg -n "MVP_FINAL_SCOPE_AND_BACKLOG|Hito 31.1|MVP base" README.md docs
rg -n "[^\x00-\x7F]" docs/MVP_FINAL_SCOPE_AND_BACKLOG.md
git diff --check
git status --short
```

No ejecutar suites largas salvo que hayas modificado codigo por error.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_31_1_DOCUMENTO_FINAL_ALCANCE_BACKLOG_HANDOFF.md
```

Formato:

```md
# Hito 31.1 - Documento final de alcance y backlog priorizado

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_31_1_DOCUMENTO_FINAL_ALCANCE_BACKLOG_HANDOFF.md

Resumen: <una frase corta>
```

