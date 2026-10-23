## Context

Motivación en [proposal.md](proposal.md). Punto de partida verificado en `main` (`12f456d`):

- Un único preset `VET` en código, duplicado entre backend (`backend/src/presets/`) y frontend
  (`frontend/src/config/presets.ts`); solo define etiquetas. Las banderas de módulo viven en `BusinessSettings`
  (fila única `default`).
- Modelos `Tutor`, `Pet`, `Appointment` y `ClinicalRecord`; ya existen controladores alias `/customers`,
  `/subjects`, `/bookings` y `/subject-records` sobre los mismos servicios.
- `Pet.species` obligatorio; `breed`, `sex` (`PetSex`), `birthDate` y `weightKg` en la misma tabla.
- Inventario de textos: [AUDITORIA_TEXTOS_RUBRO.md](../../../docs/handoffs/AUDITORIA_TEXTOS_RUBRO.md).
- Decisiones de entrada de la F2 (D3): base compartida con `organizationId` y RLS, membresías, misma URL con selector
  de organización. Ver [SAAS_ROADMAP.md](../../../docs/SAAS_ROADMAP.md) y la [tarjeta 18](../../../docs/tasks/18-spec-multirubro.md).

## Decisiones del usuario

Tomadas por el usuario el 2026-10-23 (modo plan, con opciones y recomendación):

| Tema | Decisión |
| --- | --- |
| Rubros además de VET | STOCK y SERVICES a la vez |
| Cambio de rubro | Fijo al crear la organización; solo soporte con migración controlada |
| Renombre de modelos (D10) | Junto con la migración de la F2 |
| Campos de mascota | Opcionales en el sujeto; el preset los muestra y exige |
| Módulos | El preset define los permitidos y encendidos; el ADMIN ajusta dentro de lo permitido |
| Textos de la API | Códigos neutrales en el backend; mensaje en el frontend con etiquetas |
| Rutas antiguas | Alias durante la F2; se retiran al cerrarla |

| Tabla de módulos por preset | Aprobada tal como está en la decisión 3 |
| Etiquetas STOCK y SERVICES | Aprobadas: STOCK "Cliente"; SERVICES "Cliente", "Perfil", "Reserva", "Atención", "Registro" |

El cambio y el [ADR 0004](../../../docs/adr/0004-vertical-presets-and-litecore-naming.md) quedan aprobados (2026-10-23).

## Goals / Non-Goals

**Goals:** un registro de presets único y versionado; preset por organización; módulos acotados por preset;
renombre de dominio dentro de la migración de la F2; textos visibles resueltos por etiquetas.

**Non-Goals:** diseñar la F2 completa (membresías, RLS, selector de organización tienen su propio cambio) y crear
un motor de entidades dinámico.

## Decisions

### 1. Registro de presets en código, compartido y versionado
Los presets se definen en código (no en base), en un paquete compartido por backend y frontend o generado desde
el backend y servido en la configuración pública de la organización. Cada preset declara `id`, `version`, etiquetas,
módulos (`allowed`, `defaultOn`), navegación, campos del sujeto (`visible`, `required`), datos iniciales y plantillas.
- *Alternativa descartada:* presets en tablas editables. Más flexible, pero abre la puerta a textos veterinarios
  en otros rubros y complica las pruebas.
- Se elimina la duplicación actual: el frontend deja de tener su copia y consume `resolvedLabels` del backend.

### 2. Preset fijo por organización
`Organization.presetId` (y `presetVersion`) se fija al alta. La API de configuración no lo acepta. Un cambio lo hace
soporte con un script de migración revisado (decisión del usuario, 2026-10-23).

### 3. Módulos: preset base + ajuste del ADMIN
Módulo efectivo = `preset.allowed ∧ ajuste de la organización`. Las banderas actuales de `BusinessSettings` pasan a
ser el ajuste por organización, inicializado con `preset.defaultOn`. La guarda de módulo existente
(`RequiresBusinessModule`) evalúa el valor efectivo; el PATCH rechaza encender un módulo fuera de `allowed`.
Propuesta inicial:

| Módulo | VET | STOCK | SERVICES |
| --- | --- | --- | --- |
| Clientes | sí | sí | sí |
| Sujetos | sí | no | sí |
| Agenda / reservas | sí | no | sí |
| Atenciones | sí | no | sí |
| Registro del sujeto (fichas) | sí | no | opcional (apagado) |
| Recordatorios | sí | opcional | sí |
| Productos e inventario | sí | sí | opcional |
| Cotizaciones, ventas y caja | sí | sí | sí |
| Documentos | sí | sí | sí |
| Reportes | sí | sí | sí |

### 4. Campos del sujeto opcionales, controlados por el preset
`species` pasa a nullable; el resto ya es opcional. La obligatoriedad se valida en el servicio según
`preset.subjectFields` (VET exige `species`). `PetSex` se renombra a `SubjectSex` sin cambiar valores.
- *Alternativas descartadas:* tabla de extensión VET (más uniones y migración) y campos personalizados
  (pierde validación fuerte, búsquedas y reportes por especie o peso).

### 5. Renombre de dominio dentro de la migración de la F2
`Tutor→Customer`, `Pet→Subject`, `Appointment→Booking`, `ClinicalRecord→SubjectRecord`, columnas `tutorId→customerId`,
`petId→subjectId`, `appointmentId→bookingId`, con `ALTER TABLE ... RENAME` (sin copiar datos) en la misma migración
que agrega `organizationId`. Decisión costosa de revertir: [ADR 0004](../../../docs/adr/0004-vertical-presets-and-litecore-naming.md).
- *Alternativas descartadas:* renombrar antes de la F2 (dos migraciones grandes) y no renombrar (el núcleo queda
  con vocabulario VET).

### 6. Rutas: alias durante la F2 y retiro al cerrarla
Las rutas canónicas pasan a ser las neutrales; las antiguas quedan como alias delgados sobre el mismo servicio y se
borran en la última tarea de la F2. El único cliente de la API es el frontend propio, por lo que no hay terceros
que avisar.

### 7. Textos
- Errores: el backend devuelve códigos neutrales; el frontend extiende el mapa de `getApiErrorMessage` con plantillas
  que usan las etiquetas del preset. El `message` del backend queda en inglés neutral solo para logs.
- Pantallas: reemplazo de literales por etiquetas, página por página, guiado por la auditoría (categorías a y c).
- PDF y nuevos títulos de actividad: se arman con las etiquetas del preset vigente; el historial guardado no se toca.
- Elementos solo VET (receta veterinaria, diagnóstico/tratamiento, vacunas): pertenecen a módulos o plantillas que
  solo el preset VET habilita.

### 8. Compatibilidad con RLS (a validar en el cambio de la F2)
Supuesto de trabajo: la organización se fija por transacción con `set_config('app.organization_id', ..., true)` desde
una extensión del cliente Prisma que envuelve cada operación; la app usa un rol sin `BYPASSRLS`. Las tablas
renombradas reciben sus políticas en la misma migración. La medición de rendimiento y la forma exacta de la
extensión son parte del cambio de la F2, no de este.

## Risks / Trade-offs

- [Migración única muy grande en la F2] → respaldo `pg_dump`, preflight con conteos por tabla, ensayo en una copia de la
  base demo y suite de regresión completa antes y después.
- [Textos olvidados en otros rubros] → prueba automatizada que recorre STOCK y SERVICES y falla si aparecen palabras de
  la lista de la auditoría.
- [Duplicación de etiquetas backend/frontend reaparece] → una sola fuente servida por el backend; prueba que compare.
- [Campos VET opcionales permiten datos incompletos en VET] → validación por preset en el servicio con prueba de regresión.
- [Alias retirados rompen algo no detectado] → buscar llamadas a rutas antiguas en el frontend y en las pruebas antes de retirarlos.

## Migration Plan

1. F1/F2 previa: registro de presets compartido y módulos efectivos, aún con una sola organización VET (sin cambio de esquema mayor).
2. F2: migración única (organización, membresías, `organizationId`, RLS, renombres, `species` nullable), con alias activos.
3. F2: migrar textos y códigos de error; pruebas de no regresión VET.
4. Cierre de la F2: retirar alias; prueba de humo con organizaciones STOCK y SERVICES.
5. Reversa: restaurar el `pg_dump` previo y volver al commit anterior; no hay reversa parcial de la migración única.

## Open Questions

- Costo medido de RLS con Prisma 6.19: se resuelve en el cambio de la F2.
