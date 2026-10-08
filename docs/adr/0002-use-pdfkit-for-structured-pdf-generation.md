# 0002. Use PDFKit for structured server-side PDF generation

## Status

Accepted

## Date

2026-06-12

## Context

VetLite necesita generar documentos PDF reusables desde datos estructurados. La
primera implementacion es una receta veterinaria, pero el motor debe servir
despues para consentimientos, informes e instrucciones de otros rubros.

La solucion no puede ejecutar HTML, JavaScript ni expresiones arbitrarias
creadas por usuarios. Tambien debe admitir texto, colores, logo y fondo
JPEG/PNG desde Node/NestJS.

## Decision

Usaremos PDFKit `0.19.1` para dibujar documentos directamente desde DTOs,
snapshots y definiciones validadas mediante allowlist.

PDFKit genera PDFs mediante una API de Node basada en streams y permite dibujar
texto, imagenes y graficos sin incorporar un navegador ni un renderer HTML. Su
version `0.19.1` fue publicada el 10 de junio de 2026.

La seguridad no depende solo de la libreria:

- Las plantillas usan JSON estructurado con secciones y variables permitidas.
- El renderer resuelve un mapa cerrado de variables por tipo de documento.
- Logo y fondo solo pueden ser adjuntos locales JPEG/PNG ya validados y
  decodificados completamente con Sharp antes de persistirse.
- No se hacen fetch remotos ni se interpretan HTML, JavaScript o expresiones.

## Opciones consideradas

| Opcion | Ventajas | Decision |
| --- | --- | --- |
| PDFKit | Generacion directa en Node, streams, texto, imagenes, graficos y mantenimiento activo. | Elegida. Requiere manejar layout en codigo, adecuado para el renderer estructurado. |
| pdf-lib | TypeScript puro, API clara para crear/modificar PDFs y embeber imagenes. | Descartada por mantenimiento: la ultima version publicada es `1.17.1` y no recibe una release desde 2021. |
| Puppeteer `Page.pdf()` | Excelente fidelidad para HTML/CSS y mantenimiento activo. | Descartada: incorpora Chromium y genera desde una pagina con CSS de impresion, un flujo HTML innecesario y mas riesgoso para plantillas de usuarios. |

## Consecuencias

- El backend agrega `pdfkit` y tipos de desarrollo `@types/pdfkit`.
- Las imagenes visuales pasan por Sharp con decodificacion estricta y limite de
  40 megapixeles antes de poder llegar al renderer.
- El renderer controla paginacion, layout y wrapping desde codigo.
- Agregar un nuevo tipo de documento requiere DTO, allowlist y renderer
  estructurado explicitos.
- No existe editor visual libre ni compatibilidad con HTML arbitrario.

## Referencias

- PDFKit getting started: https://pdfkit.org/docs/getting_started.html
- PDFKit releases: https://github.com/foliojs/pdfkit/releases
- pdf-lib: https://pdf-lib.js.org/
- pdf-lib releases: https://github.com/Hopding/pdf-lib/releases
- Puppeteer `Page.pdf()`: https://pptr.dev/api/puppeteer.page.pdf
