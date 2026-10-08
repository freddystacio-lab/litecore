# Web Application Standards

## Para que sirve

Este documento define los comportamientos minimos esperados para que una
aplicacion Lite se comporte como un producto profesional, incluso cuando algo
sale mal. No incluye operacion offline, PWA ni sincronizacion local.

## Estados esenciales de interfaz

| Situacion | Comportamiento esperado | Estado actual |
| --- | --- | --- |
| Ruta frontend inexistente | Mostrar pagina 404 clara, sin redireccion silenciosa | Implementado |
| Endpoint API inexistente | Responder 404 con envelope seguro y requestId | Implementado |
| Usuario sin sesion | Redirigir a login conservando destino esperado | Implementado |
| Sesion vencida o token invalido | Cerrar sesion local y explicar por que debe ingresar nuevamente | Implementado |
| Usuario sin permiso | Mostrar 403 entendible sin exponer datos restringidos | Implementado |
| Modulo desactivado | Ocultar navegacion, mostrar estado claro y bloquear endpoint backend | Implementado para Agenda, Campos personalizados y Documentos |
| API no disponible | Mostrar mensaje entendible y accion Reintentar | Implementado |
| Error inesperado de React | Mostrar pantalla de recuperacion, nunca pantalla blanca | Implementado |
| Datos cargando | Mostrar indicador visible | Implementado |
| Lista vacia | Explicar el estado y ofrecer la accion inicial | Implementado |
| Formulario invalido | Marcar campos y explicar correccion | Implementado |
| Cambios sin guardar | Advertir antes de cerrar modal, navegar, salir o recargar | Implementado en formularios operativos principales |
| Accion destructiva | Pedir confirmacion y respetar permisos | Implementado |
| Guardado en progreso | Deshabilitar acciones duplicadas y mostrar progreso | Implementado |
| Operacion exitosa | Confirmar resultado o reflejarlo inmediatamente | Implementado; revisar consistencia durante pruebas manuales |
| Enlace externo | Permitir solo HTTP/HTTPS y usar `noopener noreferrer` | Componente reusable preparado |
| JavaScript desactivado | Explicar que el panel lo requiere | Implementado |
| Navegacion con teclado | Foco visible, skip link, Escape en modales | Implementado como base |
| Dispositivo pequeno | Evitar overflow global y mantener controles usables | Verificado en QA |
| Titulo del navegador | Reflejar pantalla y negocio actual | Implementado |

## Reglas de implementacion

- La interfaz no reemplaza validaciones ni permisos del backend.
- Ocultar un modulo no basta: el backend tambien debe rechazar su uso.
- Los mensajes para usuario no deben mostrar stack traces, rutas internas,
  secretos ni detalles de infraestructura.
- Una operacion fallida no debe parecer exitosa.
- Los formularios no deben enviarse dos veces por doble clic.
- Las acciones destructivas deben ser explicitas y reversibles cuando el
  dominio lo permita.
- Los estados vacios deben orientar; no deben parecer errores.
- Los errores deben ofrecer una siguiente accion cuando sea posible.
- Los enlaces externos futuros deben usar el componente `ExternalLink`.

## Pendientes profesionales antes de produccion

Estos puntos no son solamente componentes visuales y necesitan hitos propios:

- Backups automaticos y prueba real de restauracion.
- Despliegue repetible y procedimiento de rollback.
- Monitoreo externo, alertas y seguimiento de errores productivos.
- Politicas de privacidad, terminos y tratamiento de datos sensibles.
- TLS, dominio, secretos productivos y rotacion de credenciales.
- Retencion y eliminacion de archivos y documentos.
- Automatizacion E2E completa del navegador.
- Accesibilidad auditada con herramientas y pruebas manuales.
- Rendimiento, lazy loading y reduccion del bundle frontend.
- Estrategia de soporte, mantenimiento y versionado.

## Fuera de alcance actual

- Operacion offline.
- Sincronizacion de cambios realizados sin conexion.
- Instalacion PWA.
- Resolucion de conflictos entre datos locales y remotos.

Estas capacidades deben evaluarse solamente cuando exista una necesidad real
de clientes y una estrategia clara de seguridad y soporte.
