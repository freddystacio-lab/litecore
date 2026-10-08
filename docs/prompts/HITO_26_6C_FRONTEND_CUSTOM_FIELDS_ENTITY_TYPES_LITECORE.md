# Hito 26.6C - Frontend custom fields usando entity types LiteCore

**RAZONAMIENTO RECOMENDADO: MEDIO**

## Instruccion corta

Lee este archivo completo e implementa el cambio frontend acotado: custom fields
de las entidades principales deben usar los nuevos `entityType` LiteCore donde
el backend ya los acepta, sin cambiar labels visibles, rutas visibles ni
pantallas.

No tocar documentos, adjuntos ni activity timeline en este hito salvo ajuste
minimo inevitable.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/LITECORE_ENUM_MIGRATION_AUDIT.md
Test-Path frontend/src/pages/custom-fields-ui.tsx
Test-Path frontend/src/pages/TutorsPage.tsx
Test-Path frontend/src/pages/PetsPage.tsx
Test-Path frontend/src/pages/AppointmentsPage.tsx
Test-Path frontend/src/pages/ClinicalRecordsPage.tsx
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/custom-fields-ui.tsx`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- `frontend/src/pages/ServicesPage.tsx`
- `frontend/src/pages/RemindersPage.tsx`

## Contexto

Backend ya acepta aliases LiteCore desde Hito 26.6B:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SUBJECT_RECORD`

Y mantiene legacy:

- `TUTOR`
- `PET`
- `APPOINTMENT`
- `CLINICAL_RECORD`

El frontend visible sigue siendo VetLite:

- Tutores
- Mascotas
- Citas
- Fichas clinicas

## Objetivo

Actualizar el frontend para que custom fields de entidades principales escriban
y lean usando entity types LiteCore:

| Pantalla visible | EntityType anterior | EntityType nuevo |
| --- | --- | --- |
| Tutores | `TUTOR` | `CUSTOMER` |
| Mascotas | `PET` | `SUBJECT` |
| Citas | `APPOINTMENT` | `BOOKING` |
| Fichas clinicas | `CLINICAL_RECORD` | `SUBJECT_RECORD` |

Mantener sin cambios por ahora:

- `SERVICE`
- `REMINDER`

## Alcance permitido

Puedes modificar:

- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/custom-fields-ui.tsx`
- `frontend/src/pages/TutorsPage.tsx`
- `frontend/src/pages/PetsPage.tsx`
- `frontend/src/pages/AppointmentsPage.tsx`
- `frontend/src/pages/ClinicalRecordsPage.tsx`
- docs del hito.

Evitar modificar:

- backend;
- Prisma;
- migraciones;
- documentos/PDF;
- adjuntos/galeria;
- activity timeline;
- rutas visibles;
- labels visibles.

No hacer commit.

## Implementacion esperada

### Tipos frontend

Actualizar los tipos/constantes frontend para que acepten legacy y LiteCore.

Si existe union manual tipo:

```ts
type CustomFieldEntityType = 'TUTOR' | 'PET' | ...
```

agregar:

- `CUSTOMER`
- `SUBJECT`
- `BOOKING`
- `SUBJECT_RECORD`

### Administracion de definiciones

En `custom-fields-ui.tsx`, la administracion debe ofrecer/usar los nuevos
entity types para las entidades principales, pero mostrando labels VetLite.

Ejemplo:

- label visible: Mascota
- valor enviado: `SUBJECT`

Debe seguir permitiendo/ver definiciones legacy si ya existen, para no
"desaparecer" datos durante transicion. Si necesitas mostrar ambas, agrupalas
por label visible o documenta el comportamiento.

### Paginas operativas

Actualizar consumo de valores personalizados:

- Tutores: `CUSTOMER`
- Mascotas: `SUBJECT`
- Citas: `BOOKING`
- Fichas clinicas: `SUBJECT_RECORD`

Mantener compatibilidad de UI:

- query keys pueden seguir legacy si reduce riesgo;
- labels siguen VetLite;
- rutas no cambian;
- formularios no cambian visualmente.

## Punto critico: datos legacy existentes

Como aun no hay backfill, puede haber definiciones/valores con entityType legacy.

No basta con cambiar todo a `SUBJECT` si eso oculta definiciones `PET`
existentes.

Solucion esperada de bajo riesgo:

- permitir que la UI lea definiciones/valores del nuevo entityType;
- si hay definiciones legacy existentes, mantenerlas visibles o documentar si el
  backend ya entrega compatibilidad suficiente;
- idealmente centralizar una funcion de compatibilidad frontend para resolver
  pares legacy/nuevo.

Antes de elegir, revisa como `getCustomFieldDefinitions` y
`getCustomFieldValues` funcionan hoy.

Si backend no mezcla definiciones legacy+nuevo automaticamente, NO ocultes datos
existentes. En ese caso implementa lectura dual en frontend o deja el cambio en
administracion solamente y documenta por que.

## Verificaciones requeridas

En `frontend/`:

```powershell
npm.cmd run lint
npm.cmd run build
```

En `backend/`:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

QA navegador si Docker/API esta disponible:

- login admin;
- crear definicion custom field para Mascota desde Configuracion;
- confirmar que backend recibe/guarda `SUBJECT`;
- editar valor en Mascotas;
- recargar y confirmar persistencia;
- repetir al menos una prueba corta para Tutores o Citas si el tiempo permite;
- confirmar que labels visibles siguen VetLite;
- responsive `390x760` sin overflow global.

Cierre:

```powershell
git diff --check
git status --short
```

Si Docker/PostgreSQL no esta disponible, documenta bloqueo runtime, pero lint y
build deben ejecutarse.

## Documentacion a actualizar

Actualizar:

- `README.md` si aplica;
- `docs/SETUP_LOG.md`;
- `docs/ROADMAP.md`;
- `docs/LITECORE_ENUM_MIGRATION_AUDIT.md`;
- `docs/LITECORE_MIGRATION_PLAN.md`;
- `docs/CHAT_HANDOFF.md`.

## Criterios de exito

- Frontend compila.
- Custom fields de entidades principales usan aliases LiteCore o tienen lectura
  dual documentada.
- No se ocultan datos legacy existentes.
- No cambian labels visibles ni rutas.
- Backend test suite sigue verde.
- No hay cambios Prisma/migraciones.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_6C_FRONTEND_CUSTOM_FIELDS_ENTITY_TYPES_LITECORE_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.6C - Frontend custom fields usando entity types LiteCore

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
`feat(frontend): use LiteCore entity types for custom fields`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_6C_FRONTEND_CUSTOM_FIELDS_ENTITY_TYPES_LITECORE_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
