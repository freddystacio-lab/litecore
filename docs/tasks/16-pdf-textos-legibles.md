# 16 · PDF con estado y unidad legibles

- Estado: integrada (`d3feb53`, fast-forward en `main`, sin push; revisión visual del PDF pendiente)
- Fase: paralela
- Ejecutor: free
- Depende de: 12
- Rama: fix/pdf-readable-labels
- SHA base: `9d72208`
- Asignada a: Claude (sesión del 2026-10-23)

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
- [x] Un PDF de cotización en borrador muestra "Borrador" y "Unidad" sin valores crudos.
- [x] El PDF sigue siendo de 1 página (comprobado con una cotización ficticia de 2 ítems y descuento, no con la de la QA manual).
- [x] Backend: `npm run lint` y `npm run build` en verde; no cambiaron pruebas.

## Pruebas requeridas
- Generar el PDF de una cotización de prueba local y revisarlo visualmente; adjuntar la ruta del archivo revisado en la entrega.

## Recursos exclusivos
- `document-pdf.service.ts` y el nuevo archivo de etiquetas.

## Contexto
- Informe de la QA manual (observaciones de R09).

## Entrega (la completa el trabajador)
- SHA final: el commit de la rama `fix/pdf-readable-labels` que cierra esta tarjeta.
- Archivos tocados:
  - `backend/src/documents/document-labels.ts` (nuevo): `quoteStatusLabels`, `productUnitLabels` (mismos textos que `QuotesPage.tsx`) y `labelFor`, que imprime el valor original si llega uno desconocido de un snapshot antiguo;
  - `document-pdf.service.ts`: "Estado" traducido; la unidad se imprime como "Medida: Unidad" (antes "Unidad UNIT"); el alto de la leyenda se mide con la misma fuente (Helvetica-Bold 9,5) con que se dibuja, para que el recuadro se ajuste al texto.
- Comandos ejecutados y resultado:
  - `npm run lint` y `npm run build`: verdes;
  - PDF generado con el servicio compilado y una cotización ficticia (sin base de datos): 1 página; el texto contiene "Borrador", "Medida: Unidad", "Descuento" y la leyenda; no contiene "DRAFT" ni "UNIT". Archivo revisado: `C:\Users\jorge\Documents\Codex\LiteCore-QA\card16-cotizacion-ficticia.pdf`.
- Riesgos, dudas y decisiones pendientes:
  - No se pudo ver el PDF como imagen (no hay `pdftoppm`; instalarlo requiere aprobación): falta la revisión visual del recuadro de la leyenda.
  - Los textos de etiquetas quedan duplicados entre backend y frontend; unificarlos sería parte de la spec multi-rubro (tarjeta 18).
