# 16 · PDF con estado y unidad legibles

- Estado: pendiente
- Fase: paralela
- Ejecutor: free
- Depende de: 12
- Rama: fix/pdf-readable-labels
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
Los PDFs de cotización no muestran valores internos en inglés.

## Alcance
- `backend/src/documents/document-pdf.service.ts`:
  - el estado se imprime traducido (`DRAFT` → "Borrador", `SENT` → "Enviada", etc.; hoy `['Estado', snapshot.quote.status]`);
  - la unidad de medida se imprime traducida y sin duplicar ("Unidad UNIT" → "Unidad");
  - el recuadro de la leyenda no tributaria se ajusta al texto (hoy deja mucho espacio vacío).
- Las traducciones van en un mapa único reutilizable (por ejemplo `documents/document-labels.ts`), alineado con los textos que ya usa el frontend.

## Fuera de alcance (no tocar)
- La fila de descuento (tarjeta 12) y la numeración (ya corregida en `13e754b`).
- Plantillas de documentos clínicos.

## Criterios de aceptación
- [ ] Un PDF de cotización en borrador muestra "Borrador" y "Unidad" sin valores crudos.
- [ ] El PDF sigue siendo de 1 página para la cotización de prueba de la QA manual.
- [ ] Backend: `npm run lint` y `npm run build` en verde; `test:qa` en verde si cambian pruebas.

## Pruebas requeridas
- Generar el PDF de una cotización de prueba local y revisarlo visualmente; adjuntar la ruta del archivo revisado en la entrega.

## Recursos exclusivos
- `document-pdf.service.ts` y el nuevo archivo de etiquetas.

## Contexto
- Informe de la QA manual (observaciones de R09).

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
