# 0004. Vertical presets per organization and LiteCore domain naming

## Status

Accepted (aprobado por el usuario el 2026-10-23 junto con el cambio OpenSpec `add-multi-vertical-presets`)

## Date

2026-10-23

## Context

LiteCore debe atender varios rubros por organización (D1) y la multiempresa de la F2 migrará las mismas tablas
(D3). El código conserva nombres veterinarios (`Tutor`, `Pet`, `Appointment`, `ClinicalRecord`) y un único preset
VET duplicado entre backend y frontend. La auditoría de la tarjeta 17
([AUDITORIA_TEXTOS_RUBRO.md](../handoffs/AUDITORIA_TEXTOS_RUBRO.md)) cuantifica los textos fijos. El plan de renombre
previo está en [LITECORE_MIGRATION_PLAN.md](../LITECORE_MIGRATION_PLAN.md) y el stack en
[ADR 0001](0001-use-nestjs-prisma-postgresql.md).

## Decision

1. Cada organización tiene un preset de rubro (VET, STOCK, SERVICES) definido en código, fijo desde su alta.
2. Los modelos y rutas se renombran a `Customer`, `Subject`, `Booking` y `SubjectRecord` dentro de la misma migración
   de la F2 que agrega `organizationId`, renombrando tablas y columnas sin copiar datos.
3. Los atributos veterinarios del sujeto (especie, raza, sexo, peso) quedan como columnas opcionales del sujeto; el
   preset decide su visibilidad y obligatoriedad.
4. Las rutas antiguas existen como alias solo durante la F2 y se retiran al cerrarla.

Detalle y alternativas: [design.md](../../openspec/changes/add-multi-vertical-presets/design.md).

## Consequences

- Una sola migración grande en la F2, con respaldo, preflight y ensayo previos; la reversa es restaurar el respaldo.
- El núcleo queda con vocabulario neutral; los rubros nuevos se agregan como presets sin tocar el modelo.
- Las columnas veterinarias quedan en el sujeto aunque otros rubros no las usen (costo bajo frente a una tabla
  de extensión).
- El frontend deja de mantener su propia copia de los presets.
