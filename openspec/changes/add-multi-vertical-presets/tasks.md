## 1. Registro de presets (antes de la F2, sin migración mayor)

- [ ] 1.1 Definir el registro único de presets VET, STOCK y SERVICES (etiquetas, módulos `allowed`/`defaultOn`, navegación, campos del sujeto, datos iniciales, plantillas) en el backend. Límite: `backend/src/presets/`. Verificación: prueba unitaria que valida que cada preset declara todas las claves.
- [ ] 1.2 Servir `resolvedLabels`, módulos efectivos y campos del sujeto en la configuración pública y eliminar la copia de `frontend/src/config/presets.ts`. Límite: `business-settings`, `frontend/src/config/`, `hooks/useBusinessLabels.ts`. Verificación: `test:qa` y e2e con API simulada para VET.
- [ ] 1.3 Módulos efectivos = permitidos ∧ ajuste; el PATCH rechaza encender un módulo no permitido. Límite: `business-settings`, guarda de módulo. Verificación: regresión `SET-*` nueva para STOCK simulado.

## 2. Migración de la F2 (dentro del cambio de multiempresa)

- [ ] 2.1 Migración única: `Organization.presetId`/`presetVersion`, renombres (`Customer`, `Subject`, `Booking`, `SubjectRecord`, columnas `*Id`), `SubjectSex`, `species` nullable. Límite: `backend/prisma/`. Verificación: preflight con conteos, `pg_dump` previo, ensayo sobre copia de la base demo, `prisma migrate diff` sin drift.
- [ ] 2.2 Validación de campos del sujeto según preset (VET exige especie). Límite: servicio de sujetos. Verificación: regresión VET y SERVICES.
- [ ] 2.3 Rutas canónicas neutrales y alias antiguos delgados. Límite: controladores de clientes, sujetos, reservas y registros. Verificación: regresión sobre ambas rutas.

## 3. Textos (F2)

- [ ] 3.1 Códigos de error neutrales en el backend y mapa de mensajes con etiquetas en el frontend. Límite: servicios afectados y `frontend/src/pages/resource-utils.tsx`. Verificación: regresión de códigos y e2e con preset SERVICES simulado.
- [ ] 3.2 Reemplazar textos fijos de las categorías (a) y (c) de la auditoría, página por página (una tarea por página en worktrees separados). Verificación: prueba que recorre STOCK y SERVICES y falla si aparecen palabras de la lista.
- [ ] 3.3 PDF y nuevos títulos de actividad con etiquetas del preset; elementos solo VET detrás de módulos VET. Límite: `documents`, servicios que registran actividad. Verificación: PDF de prueba por preset.

## 4. Cierre y verificación

- [ ] 4.1 Retirar alias `/tutors`, `/pets`, `/appointments`, `/clinical-records`. Verificación: búsqueda sin usos en frontend y pruebas; 404 en regresión.
- [ ] 4.2 Prueba de humo con organizaciones STOCK y SERVICES de prueba (datos ficticios): flujo principal sin textos veterinarios. Verificación: e2e y recorrido manual en escritorio y 375 px.
- [ ] 4.3 Handoff con SHA, comandos y resultados; actualizar `docs/DOMAIN_MODEL.md` y `SESSION_HANDOFF.md`.

## Workflow follow-up

- Aprobación del usuario de la tabla de módulos y de las etiquetas STOCK/SERVICES antes de la tarea 1.1.
- Las tareas 2.x y 3.x se ejecutan dentro del cambio OpenSpec de la F2 (multiempresa); archivar este cambio solo después de integrar y sincronizar las especificaciones.
