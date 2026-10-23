## Why

LiteCore debe servir a varios rubros (D1) y la multiempresa (F2) va a migrar las mismas tablas: si el rubro
se resuelve después, habría que migrar dos veces. Hoy solo existe el preset VET fijo en el código y la
auditoría de la [tarjeta 17](../../../docs/handoffs/AUDITORIA_TEXTOS_RUBRO.md) encontró 165 textos visibles con
vocabulario veterinario escritos a mano.

## What Changes

- Cada organización tiene un **preset de rubro** (VET, STOCK o SERVICES) elegido al crearla y fijo desde la app;
  solo soporte lo cambia con una migración controlada.
- El preset define etiquetas, módulos disponibles y encendidos por defecto, navegación, campos visibles del
  sujeto, datos iniciales y plantillas de documentos y recordatorios.
- El ADMIN enciende o apaga solo los módulos que su preset permite; un módulo fuera del preset no se puede activar.
- Los campos de mascota (especie, raza, sexo, peso) pasan a ser **opcionales** en el sujeto; el preset VET los
  muestra y exige, los demás los ocultan.
- **BREAKING (API):** los modelos y rutas se renombran a `Customer`, `Subject`, `Booking` y `SubjectRecord` junto con
  la migración de la F2 (D10). Durante la F2 conviven alias de `/tutors`, `/pets`, `/appointments` y
  `/clinical-records`; al cerrar la F2 se retiran.
- **BREAKING (API):** los errores del backend usan códigos neutrales (por ejemplo `CUSTOMER_NOT_FOUND`); el frontend
  arma el mensaje en español con las etiquetas del preset.
- Criterio de éxito: una organización STOCK y otra SERVICES de prueba funcionan sin textos veterinarios y sin
  cambios ad hoc en el núcleo.

## Capabilities

### New Capabilities

- `vertical-presets`: preset de rubro por organización; etiquetas, módulos, campos del sujeto, datos iniciales y
  textos visibles según el preset.
- `domain-api-routes`: nombres canónicos de recursos y rutas de la API, convivencia temporal de alias y códigos de
  error neutrales.

### Modified Capabilities

Ninguna: `openspec/specs/` aún no tiene especificaciones vigentes.

## Impact

- Esquema Prisma: renombre de modelos y tablas, columnas de sujeto opcionales, preset por organización. Se ejecuta
  dentro de la migración de la F2, con respaldo y preflight.
- Backend: `presets`, `business-settings`, guardas de módulo, módulos `tutors`/`pets`/`appointments`/
  `clinical-records` y sus alias, mensajes de error y auditoría, PDFs.
- Frontend: `config/presets.ts`, navegación, páginas con textos fijos (ver auditoría), mapa de errores.
- Pruebas: suite de regresión con organizaciones VET, STOCK y SERVICES.
- Decisión costosa de revertir: [ADR 0004](../../../docs/adr/0004-vertical-presets-and-litecore-naming.md).

## Non-goals

- Implementar: el código se hace en la F2 (multiempresa) y la F4 (StockLite).
- Facturación por plan (F6), motor de entidades 100 % dinámico y presets distintos de VET, STOCK y SERVICES.
- Reescribir el historial de actividad ya guardado.
