# 17 · Auditoría de textos de rubro escritos a mano

- Estado: integrada (`12f456d`, fast-forward en `main`, sin push)
- Fase: paralela
- Ejecutor: free
- Depende de: 03
- Rama: fix/docs-vertical-text-audit
- SHA base: `d3feb53`
- Asignada a: Claude (sesión del 2026-10-23)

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
- [x] Informe con tabla completa y conteo por categoría y archivo.
- [x] Cada hallazgo apunta a archivo y línea verificables.
- [x] Enlaces relativos válidos.

## Pruebas requeridas
- No aplica (documento); verificación de enlaces del tablero.

## Recursos exclusivos
- `docs/handoffs/AUDITORIA_TEXTOS_RUBRO.md`.

## Contexto
- `frontend/src/config/presets.ts`, `backend/src/presets/`, `docs/LITECORE_STRATEGY.md`, `docs/SAAS_ROADMAP.md` (D1).

## Entrega (la completa el trabajador)
- SHA final: el commit de la rama `fix/docs-vertical-text-audit` que cierra esta tarjeta.
- Archivos tocados: `docs/handoffs/AUDITORIA_TEXTOS_RUBRO.md` (nuevo) y esta tarjeta y el tablero.
- Comandos ejecutados y resultado:
  - script temporal de solo lectura en `.tmp/` (borrado al cerrar): 307 hallazgos, 165 visibles para el usuario; (a) 206, (b) 20, (c) 51, (d) 30;
  - verificación de enlaces relativos del repositorio: 0 rotos.
- Riesgos, dudas y decisiones pendientes:
  - La clasificación es heurística y revisada por muestreo; la tarjeta 18 decide el destino final de cada grupo.
  - No detecta textos armados en varias líneas ni etiquetas que vienen de la base.
  - La cifra de "unas 52 apariciones en páginas" de esta tarjeta contaba identificadores; el informe cuenta solo texto visible.
