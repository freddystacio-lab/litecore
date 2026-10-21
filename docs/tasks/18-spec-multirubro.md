# 18 · Spec multi-rubro: preset por organización y modelo LiteCore

- Estado: pendiente
- Fase: paralela (diseño; sin código)
- Ejecutor: codex-xhigh (arquitectura)
- Depende de: 10, 17
- Rama: feat/spec-multi-vertical-presets
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
Una propuesta OpenSpec aprobable que defina cómo LiteCore soporta varios rubros por organización. Debe estar lista **antes** de empezar la multiempresa (F2), porque ambas cosas se migran juntas (D1, D10).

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
- [ ] La propuesta pasa `openspec validate` (o la validación equivalente de la versión instalada).
- [ ] Cada punto 1–6 tiene una decisión o alternativas con recomendación.
- [ ] Las decisiones del usuario quedan listadas aparte (no se toman por él).
- [ ] Enlaces válidos a `SAAS_ROADMAP.md`, la auditoría de la tarjeta 17 y el ADR 0001.

## Pruebas requeridas
- No aplica (diseño); validación de OpenSpec y de enlaces.

## Recursos exclusivos
- `openspec/changes/<id>/` y `docs/adr/` (ADR nuevo).

## Contexto
- `docs/LITECORE_STRATEGY.md`, `docs/LITECORE_MIGRATION_PLAN.md`, `docs/DOMAIN_MODEL.md`, `docs/SAAS_ROADMAP.md`, `backend/src/presets/`, `frontend/src/config/presets.ts`.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
