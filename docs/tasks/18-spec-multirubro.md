# 18 · Spec multi-rubro: preset por organización y modelo LiteCore

- Estado: lista para revisión (spec escrita; falta la aprobación del usuario de la tabla de módulos y las etiquetas STOCK/SERVICES)
- Fase: paralela (diseño; sin código)
- Ejecutor: codex-xhigh (arquitectura)
- Depende de: 10, 17
- Rama: feat/spec-multi-vertical-presets
- SHA base: `12f456d`
- Asignada a: Claude (sesión del 2026-10-23)

## Objetivo
Una propuesta OpenSpec aprobable que defina cómo LiteCore soporta varios rubros por organización. Debe estar lista **antes** de empezar la multiempresa (F2), porque ambas cosas se migran juntas (D1, D10).

## Decisiones de entrada (D3, decidida por el usuario el 2026-10-21)
- Base compartida con `organizationId` en cada tabla de negocio y Row-Level Security de PostgreSQL obligatorio, como segunda barrera además del filtro en el código.
- Una cuenta con email único global puede pertenecer a varias organizaciones (membresía con rol por organización).
- Todos entran por la misma URL y eligen la organización tras el login; se puede cambiar sin cerrar sesión.
- Sin bases dedicadas por cliente por ahora.
- Datos del código actual para el diseño:
  - 33 modelos sin identificador de organización;
  - 243 llamadas Prisma en 28 archivos, todas a través de un único `PrismaService` (punto natural para fijar la organización en cada consulta);
  - 25 transacciones y 11 consultas SQL crudas que también deben quedar filtradas;
  - reglas únicas que hoy son globales y deben pasar a ser por organización: `Tutor.email`, `Service.name`, `Quote.number`, `Sale.number`, `CustomFieldDefinition(entityType, key)`, `Notification.dedupeKey` y una sola caja abierta;
  - adjuntos en `backend/uploads/` sin prefijo por organización.
- A validar en la spec: cómo aplicar RLS con Prisma 6.19 (organización fijada por transacción o con una extensión del cliente), su costo en rendimiento, y el rol de base de datos sin `BYPASSRLS` para la app.

## Alcance
- Cambio OpenSpec en `openspec/changes/<id>/` (propuesta, requisitos, diseño, tareas), siguiendo `.agents/skills/spec-change` y `openspec/config.yaml`. Debe resolver:
  1. **Preset por organización:** registro de presets (VET, STOCK y SERVICES como primeros), qué define cada uno (etiquetas, módulos activos, navegación, seed y plantillas de documentos y recordatorios) y cómo se asigna a una organización (al alta, sin cambios posteriores o con migración controlada).
  2. **Renombre de modelos** (D10): `Tutor` → `Customer`, `Pet` → `Subject`, `Appointment` → `Booking`, `ClinicalRecord` → `SubjectRecord` y sus tablas, rutas y DTOs. Decidir si se migra junto con `organizationId` en la F2 (recomendado) y cómo mantener compatibilidad temporal de rutas (`/pets`, `/tutors`).
  3. **Campos propios de cada rubro:** qué pasa con `species`, `breed`, `sex`, `weightKg` y `PetSex` (atributos del preset, campos personalizados predefinidos o tabla de extensión VET), con impacto en reportes y búsquedas.
  4. **Módulos por preset:** p. ej. fichas clínicas solo en VET; inventario, ventas y caja en STOCK.
  5. **Textos:** cómo se resuelven los hallazgos de la tarjeta 17.
  6. **Criterio de éxito:** una organización STOCK de prueba sin textos veterinarios y sin cambios ad hoc en el núcleo.
- ADR nuevo si la decisión de renombre o de campos por rubro es costosa de revertir.

## Fuera de alcance (no tocar)
- Implementar: el código va en la F2 (multiempresa) y la F4 (StockLite).
- Facturación por plan (F6).

## Criterios de aceptación
- [x] La propuesta pasa `openspec validate` (o la validación equivalente de la versión instalada).
- [x] Cada punto 1–6 tiene una decisión o alternativas con recomendación.
- [x] Las decisiones del usuario quedan listadas aparte (no se toman por él).
- [x] Enlaces válidos a `SAAS_ROADMAP.md`, la auditoría de la tarjeta 17 y el ADR 0001.

## Pruebas requeridas
- No aplica (diseño); validación de OpenSpec y de enlaces.

## Recursos exclusivos
- `openspec/changes/<id>/` y `docs/adr/` (ADR nuevo).

## Contexto
- `docs/LITECORE_STRATEGY.md`, `docs/LITECORE_MIGRATION_PLAN.md`, `docs/DOMAIN_MODEL.md`, `docs/SAAS_ROADMAP.md`, `backend/src/presets/`, `frontend/src/config/presets.ts`.

## Entrega (la completa el trabajador)
- SHA final: el commit de la rama `feat/spec-multi-vertical-presets` que cierra esta tarjeta.
- Archivos tocados:
  - `openspec/changes/add-multi-vertical-presets/` (propuesta, specs `vertical-presets` y `domain-api-routes`, diseño y tareas);
  - `docs/adr/0004-vertical-presets-and-litecore-naming.md` (propuesto);
  - `docs/SAAS_ROADMAP.md` (D10 decidida), esta tarjeta, el tablero y el handoff.
- Comandos ejecutados y resultado:
  - `openspec validate add-multi-vertical-presets --type change --strict`: válido; `openspec status`: 4/4 artefactos;
  - verificación de enlaces relativos: 0 rotos; propuesta de 428 palabras.
- Riesgos, dudas y decisiones pendientes:
  - Decisiones del usuario del 2026-10-23 en `design.md` (sección "Decisiones del usuario").
  - Pendiente de aprobación: tabla de módulos por preset y texto de las etiquetas STOCK/SERVICES.
  - La implementación de RLS y su costo se resuelven en el cambio OpenSpec de la F2.
