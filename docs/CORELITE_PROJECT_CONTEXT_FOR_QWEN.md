# LiteCore - contexto para crear MVPs demo

## Para que sirve este documento

Este documento resume LiteCore para que otro asistente o herramienta pueda crear demos, pantallas comerciales, prototipos visuales o MVPs verticales sin revisar todo el repositorio.

No reemplaza el codigo fuente. Es un brief de producto y diseno.

## Producto

LiteCore es una base reusable para sistemas de gestion de negocios pequenos.

La idea es tener un nucleo comun con modulos operativos, seguridad, auditoria, configuracion y UI responsive, y luego activar presets por rubro.

VetLite es el primer preset vertical: una gestion veterinaria. Pero LiteCore debe poder adaptarse a rubros como:

- veterinarias;
- minimarkets;
- tiendas pequenas;
- servicios profesionales;
- tatuadores;
- dentistas;
- peluquerias/barberias;
- talleres;
- centros de atencion;
- negocios con agenda, inventario, ventas o caja.

El objetivo comercial no es vender "un sistema generico frio", sino productos Lite que parezcan hechos para cada rubro usando configuracion, labels, modulos activos y demos personalizadas.

## Promesa del producto

LiteCore busca entregar sistemas simples, ordenados y profesionales para negocios que necesitan operar mejor sin comprar software complejo.

Promesas razonables:

- empezar rapido;
- aprender facil;
- operar agenda, clientes, productos, ventas y caja desde un solo lugar;
- mantener trazabilidad de acciones importantes;
- adaptar nombres y modulos al rubro;
- crecer por etapas;
- tener una base tecnica segura y documentada.

Evitar promesas exageradas:

- no decir que reemplaza asesoria legal;
- no decir que cumple automaticamente normativas;
- no prometer integraciones tributarias o bancarias si no estan implementadas;
- no venderlo como ERP completo.

## Stack actual

Backend:

- NestJS.
- TypeScript.
- Prisma.
- PostgreSQL.
- Swagger/OpenAPI.
- Docker Compose para desarrollo.

Frontend:

- React.
- Vite.
- TypeScript.
- React Router.
- TanStack Query.
- React Hook Form.
- Zod.
- Lucide icons.
- FullCalendar para agenda visual.

Diseno:

- UI web operativa, sobria y profesional.
- Sidebar lateral.
- Topbar.
- Cards operativas.
- Tablas responsive.
- Formularios con modales.
- Estados de carga, vacio, error y permisos.
- Transiciones suaves.
- Estilo actual cercano a SaaS operacional, no landing marketing.

## Arquitectura conceptual

LiteCore se divide en dos capas:

### Core reusable

Modulos comunes para distintos rubros:

- autenticacion;
- usuarios/equipo;
- roles y permisos;
- configuracion del negocio;
- labels por preset;
- clientes;
- sujetos o perfiles gestionados;
- agenda/reservas;
- atenciones o sesiones de trabajo;
- servicios;
- productos;
- inventario;
- cotizaciones;
- ventas;
- pagos;
- caja diaria;
- documentos PDF no tributarios;
- adjuntos y galeria multimedia;
- campos personalizados;
- historial visible de actividad;
- auditoria tecnica;
- notificaciones internas;
- dashboard operativo;
- privacidad y solicitudes de titulares.

### Presets verticales

Cada rubro configura nombres visibles, modulos activos y datos demo.

Ejemplo VetLite:

- Customer = Tutor.
- Subject = Mascota.
- Booking = Cita.
- SubjectRecord = Ficha clinica.
- WorkSession = Atencion.
- Service = Servicio.
- Product = Producto.
- Quote = Cotizacion.
- Sale = Venta.
- Reminder = Recordatorio.

Ejemplo StockLite:

- Customer = Cliente.
- Subject = Cuenta o comprador.
- Booking = Reserva o pedido, si aplica.
- WorkSession = Operacion.
- Product = Producto.
- Sale = Venta.
- CashSession = Caja.

Ejemplo servicios profesionales:

- Customer = Cliente.
- Subject = Caso, paciente, proyecto o perfil.
- Booking = Reserva.
- WorkSession = Sesion.
- SubjectRecord = Registro de atencion.
- Service = Servicio contratado.

## Modulos implementados o considerados en la base

### Seguridad y plataforma

- Login con JWT.
- Hash de password con Argon2.
- Reset de password.
- Logout con revocacion.
- Rate limit.
- Roles iniciales ADMIN/STAFF.
- Registry de permisos finos en evolucion.
- Configuracion central por ambiente.
- Headers defensivos.
- Validacion global.
- Manejo consistente de errores.
- Auditoria `SystemEvent`.
- Historial visible `ActivityLog`.

### Operacion principal

- Clientes/tutores.
- Sujetos/mascotas.
- Agenda/citas con calendario visual.
- Atenciones/sesiones de trabajo.
- Servicios realizados.
- Productos usados durante atencion.
- Fichas/registros del sujeto.
- Recordatorios.

### Comercial e inventario

- Productos.
- Categorias.
- Proveedores.
- Stock actual derivado por movimientos.
- Ingreso de stock.
- Ajuste de stock.
- Historial de movimientos.
- Alertas de bajo stock/sin stock/stock negativo.
- Cotizaciones con productos, servicios e items manuales.
- PDF no tributario para cotizaciones.
- Ventas.
- Pagos internos.
- Caja diaria.

### Personalizacion y archivos

- Configuracion del negocio.
- Labels configurables.
- Modulos activables.
- Campos personalizados por entidad.
- Adjuntos.
- Imagen principal y galeria multimedia.
- Documentos PDF generados.

### Privacidad

- Diagnostico de datos personales.
- Catalogo de finalidades.
- Configuracion de privacidad del negocio.
- Solicitudes de titulares.
- Exportacion JSON de datos personales.
- Pendiente: bloqueo/anonimizacion MVP y QA global de privacidad.

## Estado actual de cierre

El proyecto esta en fase de cierre de MVP base.

Lo inmediato pendiente antes de considerar "base cerrada":

- frontend para descargar exportacion JSON de datos personales;
- bloqueo/anonimizacion MVP;
- QA integral de privacidad;
- QA global final;
- backlog priorizado.

No abrir nuevos modulos grandes antes de cerrar esta etapa.

## Estilo visual deseado para demos

El estilo debe transmitir:

- confianza;
- claridad;
- orden;
- modernidad tranquila;
- gestion profesional;
- simpleza para personas no tecnicas;
- capacidad de adaptarse a rubros distintos.

Evitar:

- look generico de plantilla IA;
- exceso de gradientes morados/azules;
- landing demasiado abstracta;
- ilustraciones sin relacion con gestion real;
- promesas grandilocuentes;
- pantallas vacias solo decorativas;
- textos largos dentro de cards;
- estetica enterprise pesada.

Preferir:

- interfaces con datos reales de ejemplo;
- tablas limpias;
- cards de indicadores;
- agendas visuales;
- estados claros;
- botones con iconos;
- jerarquia tipografica sobria;
- color por preset;
- microinteracciones suaves;
- imagenes o ilustraciones que expliquen el rubro;
- secciones que muestren producto real, no solo marketing.

## Direccion de diseno sugerida

LiteCore deberia sentirse como una plataforma modular.

Una demo puede mostrar:

- sidebar con nombre del preset;
- dashboard con indicadores;
- agenda o ventas segun rubro;
- cliente seleccionado;
- historial visible;
- accion principal clara;
- notificaciones o alertas;
- configuracion de negocio/preset;
- vista responsive mobile.

La interfaz debe poder "cambiar de piel" segun rubro:

- VetLite: verde/teal, salud animal, agenda y fichas.
- StockLite: verde/azul, inventario, caja y ventas.
- ServiceLite: gris/teal, agenda, sesiones y clientes.
- BeautyLite: tonos suaves, agenda, clientes y servicios.
- DentalLite: azul/teal, pacientes, controles y documentos.

El backend se mantiene comun; la experiencia cambia por preset, labels, modulos y contenido demo.

## Que pedirle a Qwen para MVPs demo

Usa este documento para generar prototipos de demos de LiteCore.

No necesitas implementar backend real. Puedes crear una demo visual autocontenida con datos mock siempre que respete el modelo.

Objetivo: crear una demo navegable o pantalla prototipo que permita mostrar como LiteCore se adapta a distintos rubros.

### Demo 1: VetLite

Debe mostrar:

- dashboard veterinario;
- citas de hoy;
- mascotas en atencion;
- tutor/mascota;
- ficha clinica resumida;
- productos usados;
- cotizacion o venta;
- recordatorio de vacuna;
- alertas relevantes.

### Demo 2: StockLite

Debe mostrar:

- dashboard de tienda/minimarket;
- ventas del dia;
- caja abierta;
- productos bajo stock;
- ingreso/ajuste de stock;
- buscador por codigo de barra;
- historial de movimientos;
- pagos.

### Demo 3: ServiceLite

Debe mostrar:

- agenda de sesiones;
- cliente;
- servicio contratado;
- sesion de trabajo;
- cotizacion rapida;
- pago pendiente;
- documentos/adjuntos;
- historial visible.

## Prompt sugerido para Qwen

```md
Necesito crear una demo visual MVP para LiteCore usando este contexto.

LiteCore es una base reusable para sistemas de gestion de negocios pequenos. El backend conceptual incluye autenticacion, usuarios, roles, clientes, sujetos/perfiles, agenda, atenciones, servicios, productos, inventario, cotizaciones, ventas, pagos, caja, documentos PDF, adjuntos, campos personalizados, auditoria, notificaciones, dashboard y privacidad.

Quiero una propuesta visual sofisticada, no generica, que sirva para vender demos por rubro.

Objetivo:
- Crear una demo UI navegable o varias pantallas estaticas de alta fidelidad.
- Mostrar como el mismo core se adapta a VetLite, StockLite y ServiceLite.
- Usar datos mock realistas.
- Mantener estilo profesional, simple y confiable.
- Evitar textos de marketing vacios.
- Priorizar pantallas reales de operacion.

Pantallas recomendadas:
- login;
- dashboard;
- agenda o ventas segun preset;
- clientes/sujetos;
- detalle operacional;
- inventario o servicios;
- cotizacion/venta;
- configuracion del negocio/preset.

Estilo:
- SaaS operacional moderno;
- sidebar;
- topbar;
- cards de metricas;
- tablas limpias;
- formularios claros;
- estados y alertas;
- responsive;
- microinteracciones suaves;
- color adaptable por preset.

No copiar marcas existentes.
No usar claims legales o tributarios exagerados.
No asumir integraciones externas no implementadas.
No crear una landing generica: mostrar producto real.

Entrega:
- propuesta de arquitectura visual;
- componentes principales;
- tokens de estilo sugeridos;
- pantallas demo;
- copy corto por seccion;
- recomendaciones para que la UI sea exportable/adaptable por preset.
```

## Componentes UI sugeridos para una demo

- `AppShell`
- `PresetSwitcher`
- `DashboardMetrics`
- `OperationalTimeline`
- `CalendarPreview`
- `CustomerPanel`
- `SubjectSummary`
- `InventoryAlerts`
- `StockMovementList`
- `QuoteBuilderPreview`
- `SaleCheckoutPreview`
- `CashSessionCard`
- `ActivityFeed`
- `PrivacyNoticeCard`
- `ModuleToggleGrid`
- `CustomFieldsPreview`

## Datos mock sugeridos

### VetLite

- Cliente/tutor: Camila Rojas.
- Mascota/sujeto: Luna, felino, 4 anos.
- Cita: Control general.
- Atencion: En curso.
- Servicio: Consulta veterinaria.
- Producto usado: Vacuna triple felina.
- Recordatorio: Proxima vacuna en 30 dias.

### StockLite

- Cliente: Venta mostrador.
- Producto: Shampoo premium, arroz, snack, bebida.
- Caja: abierta por Admin.
- Alerta: 4 productos bajo stock.
- Venta: pagada con tarjeta.

### ServiceLite

- Cliente: Valentina Perez.
- Servicio: Sesion de evaluacion.
- Cotizacion: servicio + item manual.
- Pago: abono pendiente.
- Documento: consentimiento o resumen de servicio.

## Consideraciones importantes

- LiteCore no debe verse como sistema veterinario disfrazado.
- VetLite es solo un preset.
- Las pantallas deben demostrar que labels, modulos y contenido cambian por rubro.
- La demo debe ser bonita, pero tambien creible para operacion diaria.
- El producto apunta a negocios pequenos que quieren orden sin complejidad.
