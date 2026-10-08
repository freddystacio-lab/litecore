# LiteCore Style Brief

## Objetivo del documento

Este documento resume el estilo actual de LiteCore/VetLite y propone una
direccion visual mas sofisticada. Sirve para pedir a Qwen, ChatGPT, Claude u
otro asistente de diseno que revise la identidad, landing y panel operativo sin
perder el enfoque tecnico del proyecto.

## Estado visual actual

La interfaz actual del panel es sobria, funcional y orientada a gestion.

Caracteristicas actuales:

- frontend React + Vite + TypeScript;
- iconos con `lucide-react`;
- layout de panel con sidebar, topbar y contenido central;
- diseno responsive;
- colores principales sobrios: fondo gris claro, superficies blancas, acento
  verde/teal, azul para informacion, ambar para advertencias y rojo para
  errores;
- bordes de 8px;
- sombras suaves;
- tablas, formularios, modales y paneles de trabajo;
- microinteracciones moderadas;
- soporte `prefers-reduced-motion`;
- FullCalendar adaptado visualmente;
- cards operativas, badges, estados, empty states y alertas;
- menu generado desde `navigation-registry`;
- labels visibles resueltos desde `BusinessSettings`/preset.

El estilo actual se siente serio y utilitario. Es adecuado para un panel de
gestion, pero puede evolucionar para verse mas distintivo, moderno y comercial
sin perder claridad.

## Principio central

LiteCore debe separar tres capas:

1. Backend estable.
2. Preset funcional por rubro.
3. Experiencia visual adaptable por cliente.

El backend no deberia cambiar por cada cliente. Lo que cambia deberia ser:

- labels visibles;
- modulos activos;
- navegacion visible;
- textos;
- colores;
- logo;
- imagenes;
- fondos;
- densidad visual;
- orden de secciones;
- plantillas de documentos;
- componentes opcionales;
- reportes o dashboards habilitados.

## Idea propuesta: Presentation Manifest

Para que el sistema sea adaptable y exportable, se puede definir a futuro un
contrato de presentacion llamado `PresentationManifest`.

No reemplaza al backend ni a los permisos. Solo describe como se ve y se ordena
la experiencia.

Ejemplo conceptual:

```json
{
  "presetId": "VET",
  "brand": {
    "name": "VetLite",
    "logoUrl": null,
    "primaryColor": "#0f766e",
    "secondaryColor": "#1d4ed8",
    "accentColor": "#a15c07",
    "tone": "professional-friendly"
  },
  "navigation": {
    "density": "comfortable",
    "sections": ["workspace", "management", "administration"]
  },
  "labels": {
    "customer": "Tutor",
    "subject": "Mascota",
    "booking": "Cita",
    "workSession": "Atencion"
  },
  "modules": {
    "agenda": true,
    "inventory": true,
    "quotes": true,
    "sales": true,
    "documents": true
  },
  "visuals": {
    "backgroundStyle": "soft-grid",
    "illustrationStyle": "line-and-soft-volume",
    "motionLevel": "subtle"
  }
}
```

Este manifiesto podria guardarse en base de datos, exportarse como JSON e
importarse en otro cliente o preset. La idea es que un negocio pueda tener una
experiencia visual propia sin clonar codigo.

## Direccion visual recomendada

LiteCore deberia verse como una herramienta de gestion simple, confiable y
moderna, pero con mas identidad que una plantilla generica.

### Panel operativo

Objetivo: que se sienta como software serio para trabajar todos los dias.

Recomendaciones:

- mantener alta legibilidad;
- mantener tablas y formularios densos pero respirables;
- no abusar de heroes dentro del panel;
- usar jerarquia clara entre acciones primarias y secundarias;
- mejorar dashboard con metricas, alertas y accesos rapidos;
- crear componentes mas consistentes para:
  - toolbars;
  - tablas;
  - filtros;
  - formularios;
  - modales;
  - estados vacios;
  - timeline;
  - galerias;
  - documentos;
  - cards de dashboard;
- permitir variantes de densidad: `compact`, `comfortable`, `spacious`;
- permitir temas por preset/cliente sin cambiar el codigo del modulo;
- mantener animaciones suaves pero no decorativas.

### Landing comercial

Objetivo: vender confianza, simpleza y adaptabilidad.

Recomendaciones:

- usar una composicion mas editorial y memorable;
- mostrar la idea de "base reusable + preset por rubro";
- incluir visuales propios: mapas de modulo, mockups, mini diagramas, tarjetas
  de rubros;
- evitar parecer una landing SaaS generica de gradientes morados;
- permitir ilustraciones o fondos intercambiables;
- incluir contacto por formulario, email, Instagram y CTA futuro a WhatsApp;
- usar motion sutil para menu, secciones, cards y diagramas;
- mostrar pruebas de trazabilidad: historial, roles, movimientos, documentos.

## Estilo por preset

El mismo backend puede verse distinto segun rubro.

### VetLite

Sensacion:

- cercano;
- ordenado;
- clinico sin parecer hospital grande;
- confiable para veterinarias pequenas.

Visual:

- verde/teal como base;
- iconografia de cuidado y salud animal sin caricaturizar;
- imagenes de mascotas reales o ilustraciones suaves;
- dashboard con citas, atenciones, recordatorios e inventario.

### StockLite / tienda / minimarket

Sensacion:

- rapido;
- claro;
- caja/stock como prioridad;
- menos clinico, mas comercial.

Visual:

- acentos azules, verdes o naranjos controlados;
- foco en productos, stock, ventas, caja y alertas;
- componentes de busqueda por codigo de barra;
- dashboard con bajo stock, ventas pendientes y caja.

### Servicios profesionales

Sensacion:

- agenda;
- clientes;
- sesiones;
- documentos;
- pagos.

Visual:

- mas limpio y menos inventario pesado;
- foco en calendario, clientes, historial, documentos y cotizaciones;
- tono mas personal.

## Exportabilidad de interfaz

La interfaz deberia avanzar hacia un modelo exportable:

- `preset.json`: rubro, labels, modulos activos y defaults;
- `theme.json`: colores, logo, modo visual, densidad;
- `navigation.json`: orden visible de modulos;
- `dashboard.json`: cards activas y metricas mostradas;
- `document-templates.json`: plantillas PDF no tributarias;
- `custom-fields.json`: definiciones de campos personalizados;
- `reports.json`: reportes guardados o sugeridos.

Esto permitiria:

- preparar una demo por rubro rapidamente;
- copiar configuraciones entre clientes;
- versionar presets;
- exportar/importar configuraciones;
- mantener el backend comun;
- evitar hardcodear el negocio en la UI.

Importante: exportable no significa inseguro. Permisos, validaciones, auditoria,
stock, pagos y reglas de negocio siguen en backend.

## Riesgos de diseno a evitar

- Convertir todo en JSON libre sin contratos claros.
- Permitir que un cliente o preset esconda seguridad real.
- Depender de colores bonitos para explicar funciones.
- Mezclar landing publica con panel operativo sin criterio.
- Hacer UI demasiado decorativa para tareas repetitivas.
- Usar una misma pantalla para todos los rubros sin adaptar lenguaje.
- Crear presets que solo cambian color pero no ordenan la experiencia.

## Preguntas para Qwen

Al revisar el estilo, Qwen deberia responder:

- que transmite hoy el estilo;
- que se ve generico;
- que se ve profesional;
- que componentes faltan para una identidad mas fuerte;
- como separar landing y panel;
- como hacer el sistema visualmente adaptable por preset;
- que tokens de diseno conviene definir;
- que deberia ser configurable y que deberia quedar fijo;
- que referencias actuales conviene investigar;
- que no deberiamos copiar.

## Prompt recomendado para Qwen

```md
# Revision de estilo y sistema visual para LiteCore

Necesito que revises y propongas una evolucion visual para **LiteCore**, una
base web reusable para sistemas de gestion de negocios pequenos. El primer
preset es **VetLite**, orientado a veterinarias, pero el mismo core debe servir
para minimarkets, tiendas, tatuadores, dentistas, salones y servicios
profesionales.

## Contexto tecnico

El backend debe mantenerse comun y estable. Lo que debe adaptarse por cliente o
preset es la interfaz:

- labels visibles;
- modulos activos;
- navegacion;
- colores;
- logo;
- fondos;
- densidad de UI;
- dashboard;
- plantillas de documentos;
- campos personalizados;
- reportes;
- textos de ayuda.

La app ya tiene:

- panel React/Vite/TypeScript;
- sidebar/topbar;
- tokens CSS;
- formularios;
- tablas;
- modales;
- agenda visual;
- inventario;
- cotizaciones;
- documentos PDF;
- campos personalizados;
- auditoria e historial;
- roles;
- configuracion de negocio;
- preset VET.

## Objetivo

Quiero una propuesta de estilo mas sofisticada, distinta a una interfaz generica
de IA, pero sin perder claridad operativa. La landing puede ser mas expresiva;
el panel debe seguir siendo practico y profesional para uso diario.

## Lo que necesito que entregues

1. Diagnostico del estilo actual probable.
2. Direccion visual recomendada para LiteCore.
3. Direccion visual especifica para VetLite.
4. Como se veria StockLite o una version tienda/minimarket.
5. Sistema de tokens recomendado:
   - colores;
   - tipografia;
   - radios;
   - sombras;
   - estados;
   - densidad;
   - motion.
6. Propuesta de `PresentationManifest` o `theme.json` exportable.
7. Que debe ser configurable por cliente y que debe ser fijo.
8. Componentes UI que deberian estandarizarse.
9. Como separar landing comercial y panel operativo.
10. Ideas de ilustraciones, fondos y animaciones sin caer en lo generico.
11. Riesgos de sobre-disenar o sobre-parametrizar.
12. Plan de implementacion por etapas.

## Restricciones

- No propongas cambiar el backend por cada cliente.
- No conviertas reglas de negocio en solo configuracion visual.
- No uses promesas exageradas.
- No propongas una plantilla SaaS generica.
- Si investigas referencias, usalas solo como inspiracion estrategica, no para
  copiar.

## Entrega esperada

Primero entrega diagnostico y propuesta. No implementes codigo todavia.
Despues, si se solicita, puedes proponer estructura CSS/tokens/componentes.
```

## Recomendacion para el proyecto

Antes de redisenar todo, conviene hacer tres pasos:

1. Definir tokens visuales oficiales de LiteCore.
2. Crear `PresentationManifest` documental y luego tecnico.
3. Aplicar el nuevo estilo primero a landing y dashboard, despues al resto del
   panel.

Asi se evita romper funcionalidad mientras se mejora la percepcion del producto.
