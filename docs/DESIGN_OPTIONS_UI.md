# Opciones de diseno para LiteCore

Fecha de consulta: 2026-10-05. Propuesta, sin instalar paquetes ni modificar el tema.

## Punto de partida

El frontend usa React, TypeScript, Vite, Lucide, formularios validados y CSS modularizado. Cambiar de biblioteca visual no exige reemplazar NestJS/Prisma ni la API. Sin embargo, modales, foco, validaciones, tablas y estilos globales requieren pruebas al migrar componentes.

| Opcion | Ventaja para LiteCore | Costo/riesgo | Mi criterio |
| --- | --- | --- | --- |
| Mantener componentes actuales y mejorar tokens/patrones | Menor cambio y conserva comportamiento ya probado | Mantenemos nosotros accesibilidad y componentes | Mejor primer paso mientras haces QA manual |
| Bootstrap + React-Bootstrap | Base conocida, utilitaria, muchas convenciones y temas | CSS global puede alterar pantallas actuales; un tema no resuelve UX | Buena candidata si buscas una apariencia administrativa familiar |
| Mantine | Biblioteca orientada a React con componentes y personalizacion | Migracion de controles y estilos; revisar APIs/versiones antes de instalar | Mi candidata para un piloto de interfaz mas consistente |
| MUI | Componentes Material y tematizacion | Aspecto Material reconocible; dependencias y adaptacion de estilos | Alternativa si te gusta explicitamente ese lenguaje visual |

React-Bootstrap reemplaza el JavaScript de Bootstrap con componentes React; requiere estilos Bootstrap aparte. No cargariamos tambien el JS imperativo de Bootstrap para controlar los mismos modales. Los temas con JavaScript propio no son automaticamente compatibles. [Documentacion oficial](https://react-bootstrap.github.io/docs/getting-started/introduction/).

Mantine documenta integracion con Vite y paquetes propios de componentes/hooks; evaluar sus formularios no obliga a reemplazar los formularios existentes. [Inicio oficial](https://mantine.dev/getting-started/).

MUI documenta instalacion con React y su motor de estilos; su punto de partida es Material Design. [Instalacion](https://mui.com/material-ui/getting-started/installation/) y [presentacion oficial](https://mui.com/material-ui/getting-started/).

## Recomendacion acotada

1. Terminar el recorrido inicial de QA y anotar problemas reales de uso.
2. Elegir UNA pantalla de referencia: Productos, con tabla, filtros y formulario. No redisenar todo ni tocar reglas de stock.
3. Comparar dos prototipos: estilo actual refinado y una sola biblioteca candidata, Bootstrap/React-Bootstrap o Mantine.
4. Medir legibilidad, cantidad de pasos, teclado, movil, contraste, carga y facilidad de mantenimiento. Las animaciones deben ayudar a entender cambios, no retrasar operaciones.
5. Elegir una direccion; adoptar gradualmente componentes compartidos con pruebas. Evitar mezclar tres bibliotecas y multiples resets CSS.

## Temas y presets

- Tokens visuales: tipografia, espaciado, colores semanticos, densidad, radios, elevaciones y movimiento reducido.
- Tema: apariencia; no cambia permisos, stock, pagos ni integridad.
- Preset del rubro: labels, modulos y configuracion permitida; no convierte automaticamente reglas clinicas en reglas de cualquier negocio.
- Variantes de layout: navegacion y densidad con contratos estables. No aceptar JavaScript/HTML arbitrario enviado por el negocio.
- Exportabilidad: entregar frontend/configuracion versionados que consumen la misma API; no prometer que un JSON puede redefinir cualquier flujo.

Bootstrap por si solo no garantiza un diseno sofisticado. La diferencia estara en jerarquia, tablas claras, formularios cortos, buen foco y estados consistentes. No recomiendo migrar toda la UI antes de tus pruebas manuales.
