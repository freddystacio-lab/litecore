# 17 · Auditoría de textos de rubro escritos a mano

- Estado: pendiente
- Fase: paralela
- Ejecutor: free
- Depende de: 03
- Rama: fix/docs-vertical-text-audit
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
Saber exactamente qué textos y supuestos veterinarios están fijos en el código, para que la spec multi-rubro (tarjeta 18) los resuelva desde el preset.

## Alcance
- Solo lectura del código; un único archivo nuevo: `docs/handoffs/AUDITORIA_TEXTOS_RUBRO.md`.
- Inventariar en `frontend/src` las palabras de rubro fijas (Mascota, Tutor, Ficha clínica, Veterinaria, Vacuna, Paciente…), con archivo, línea, texto y si debería salir de `resolveLiteCoreLabels` o de un preset. Hoy hay unas 52 apariciones en páginas (sobre todo `QuotesPage.tsx`, `SalesPage.tsx` y `AppointmentsPage.tsx`).
- Inventariar en `backend/src` los textos visibles al usuario con vocabulario veterinario (títulos de actividad, PDFs, notificaciones, mensajes de error) y los supuestos de rubro en el modelo (`Pet.species`, `breed`, `sex`, `weightKg`, `PetSex`).
- Clasificar cada hallazgo:
  - (a) etiqueta del preset;
  - (b) campo propio del rubro;
  - (c) texto genérico que debe reescribirse neutral;
  - (d) válido solo para VET.

## Fuera de alcance (no tocar)
- Cambiar código: la tarjeta solo produce el informe.

## Criterios de aceptación
- [ ] Informe con tabla completa y conteo por categoría y archivo.
- [ ] Cada hallazgo apunta a archivo y línea verificables.
- [ ] Enlaces relativos válidos.

## Pruebas requeridas
- No aplica (documento); verificación de enlaces del tablero.

## Recursos exclusivos
- `docs/handoffs/AUDITORIA_TEXTOS_RUBRO.md`.

## Contexto
- `frontend/src/config/presets.ts`, `backend/src/presets/`, `docs/LITECORE_STRATEGY.md`, `docs/SAAS_ROADMAP.md` (D1).

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
