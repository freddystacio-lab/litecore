# LiteCore / VetLite: recorrido manual de estabilizacion

Fecha: 2026-10-05. Esta guia es una lista de pruebas pendientes para el usuario, no un certificado de que ya pasaron. Complementa `VetLite_QA_Test_Cases.xlsx`; no lo reemplaza ni modifica sus resultados anteriores.

## Antes de empezar

- Usar entorno local/demo y datos inventados. No usar datos de clientes reales.
- Backend, PostgreSQL y frontend deben estar disponibles. Confirmar la URL que indique el arranque; no asumir que 5173 esta libre.
- Usar un ADMIN y un STAFF de prueba. No compartir claves, tokens, archivos exportados ni contenido clinico en capturas.
- Prefijo para todos los datos: `QA-MANUAL-AAAAMMDD`. Anotar los IDs o nombres para encontrarlos despues.
- No ejecutar seed para recuperar una clave sin revisar su efecto. No desactivar usuarios reales ni tocar ventas/cajas reales.
- Cada fila comienza PENDIENTE. Cambiar a APROBADO, FALLO o BLOQUEADO y escribir comentario/evidencia. Si una accion no existe en la interfaz, marcar BLOQUEADO; no inventar que fue probada.
- Al encontrar un error, registrar pantalla, pasos, esperado, observado y captura sin secretos. No seguir el flujo si stock, saldo o permisos quedan incoherentes.

## Recorrido inicial (aproximadamente 30-45 minutos)

Hacer primero estas pruebas, en orden. Dejar la matriz completa para sesiones cortas por modulo.

| ID | Accion | Resultado esperado | Estado | Comentarios |
| --- | --- | --- | --- | --- |
| R01 | Entrar como ADMIN y abrir Inicio, Configuracion y Equipo. | Navegacion completa, sin pantalla vacia; usuario correcto. | PENDIENTE | |
| R02 | Revisar 2FA y CAPTCHA en Configuracion. | Ambos apagados y no disponibles; no prometen proteccion. Si hay aviso de preferencias antiguas, guardar conscientemente y recargar: aviso desaparece. | PENDIENTE | |
| R03 | Crear tutor y mascota de prueba, relacionarlos y recargar. | Datos y relacion persisten; no se duplican. | PENDIENTE | |
| R04 | Crear campo personalizado TEXT para mascota, completar valor y recargar. | Definicion y valor persisten en la mascota correcta; actividad sin valor completo. | PENDIENTE | |
| R05 | Crear cita e iniciar atencion; agregar un servicio. | Atencion vinculada a la cita y mascota, profesional correcto. | PENDIENTE | |
| R06 | Crear producto de prueba con stock controlado; ingresar 10 unidades. | Stock 10, movimiento de entrada e historial con actor. | PENDIENTE | |
| R07 | Agregar 2 unidades del producto a la atencion. | Stock 8, uso en atencion registrado una sola vez. | PENDIENTE | |
| R08 | Completar la atencion con ficha clinica de prueba. | Estado terminal, ficha vinculada y cita completada; no permite editar servicios/productos cerrados. | PENDIENTE | |
| R09 | Crear cotizacion con 1 producto y 1 servicio; generar y abrir PDF. | Totales coherentes y leyenda no tributaria; stock sigue 8. PDF legible, sin cortes ni paginas vacias. | PENDIENTE | |
| R10 | Crear venta directa por 1 unidad y confirmar. | Stock 7. Recargar no descuenta nuevamente. | PENDIENTE | |
| R11 | Abrir caja de prueba segun permisos; registrar abono y luego saldo de la venta. | Saldo correcto, pagos vinculados y caja coherente; no acepta sobrepago. | PENDIENTE | |
| R12 | Revisar historial, Inicio y notificaciones; cerrar sesion. | Actividad coherente sin secretos; al volver a ruta protegida pide login. | PENDIENTE | |

No mezclar R10 con venta desde atencion: esa variante debe demostrar que los productos consumidos NO vuelven a descontarse (C04).

## A. Acceso, permisos y configuracion

| ID | Prueba | Resultado esperado | Estado | Comentarios |
| --- | --- | --- | --- | --- |
| A01 | Login valido, clave incorrecta y logout; volver con boton Atras. | Error claro sin filtrar datos; logout impide nuevas operaciones protegidas. | PENDIENTE | |
| A02 | Como STAFF, entrar directamente a /users y /privacy-requests. | Sin datos administrativos; denegacion clara. Ocultar menu por si solo no basta. | PENDIENTE | |
| A03 | Cambiar label de mascota a Animal y recargar paginas/modal/menu; restaurar despues. | Label consistente sin cambiar relaciones, IDs o registros. | PENDIENTE | |
| A04 | Editar negocio, contacto, moneda/zona horaria y restaurar. | Validaciones claras y persistencia. No asumir que cambiar moneda convierte precios historicos. | PENDIENTE | |
| A05 | Desactivar un modulo de prueba e intentar su ruta directa; restaurar. | No permite operar el modulo deshabilitado; dependencias con mensaje claro, sin errores genericos. | PENDIENTE | |
| A06 | Como ADMIN, editarse a si mismo y revisar rol/estado. | Nombre editable; auto-desactivacion y auto-cambio de rol bloqueados. | PENDIENTE | |
| A07 | Crear y desactivar un STAFF temporal; intentar login con ese usuario. | Sin acceso tras desactivacion; nunca muestra passwordHash. | PENDIENTE | |
| A08 | Revisar recuperacion de clave con usuario de prueba. | Mensajes sin revelar existencia de cuenta; no prometer correo entregado si no hay proveedor configurado. Registrar pasos no disponibles como BLOQUEADO. | PENDIENTE | |
| A09 | Como STAFF revisar Configuracion, campos y Equipo. | Permisos coinciden con matriz; opciones no autorizadas no ejecutables. | PENDIENTE | |

## B. Gestion y atenciones

| ID | Prueba | Resultado esperado | Estado | Comentarios |
| --- | --- | --- | --- | --- |
| B01 | Crear/editar/buscar tutor y mascota; intentar borrar uno relacionado. | Persistencia; conflicto claro cuando corresponde, sin relaciones rotas. | PENDIENTE | |
| B02 | Subir imagen valida, cambiar principal, abrir carrusel y eliminar con confirmacion. | Imagen correcta despues de recarga; sin imagen, fallback; cancelacion no borra. | PENDIENTE | |
| B03 | Adjuntar PDF permitido, archivo invalido y archivo mayor a 5 MB. | PDF descargable; los otros rechazados sin dejar adjuntos fantasma. | PENDIENTE | |
| B04 | Probar TEXT/NUMBER/BOOLEAN/DATE/SELECT, requerido, vacio y desactivado. Repetir en las seis entidades soportadas. | Tipos validados; valores de una entidad no aparecen en otra; false y 0 no se pierden. | PENDIENTE | |
| B05 | Crear/reprogramar/redimensionar cita en calendario; provocar conflicto y recargar. | Cambio valido persiste; conflicto revierte visualmente y conserva horario original. | PENDIENTE | |
| B06 | Iniciar atencion directa y desde cita; repetir inicio de la misma cita. | Relaciones/profesional correctos; no se duplica la atencion de esa cita. | PENDIENTE | |
| B07 | Agregar servicio, editar cantidad decimal, quitarlo; luego cambiar nombre/precio del catalogo. | Cantidades validas; snapshot historico no se reescribe por cambio del catalogo. | PENDIENTE | |
| B08 | Usar producto, corregir cantidad, anular linea; probar producto sin control de stock. | Cada correccion/reversa deja trazabilidad; sin control no crea movimiento. | PENDIENTE | |
| B09 | Cancelar atencion con motivo; probar motivo vacio y acciones posteriores. | Motivo obligatorio; terminal no editable. Cancelar no debe asumir automaticamente que material usado fue devuelto. Revisar stock e historial. | PENDIENTE | |
| B10 | Completar atencion y abrir ficha; intentar editar/borrar ficha vinculada cerrada. | Ficha de la misma mascota, unica principal; cierre protegido sin perder historia. | PENDIENTE | |
| B11 | STAFF asignado y no asignado intentan gestionar la misma atencion. | Solo el autorizado opera; sin filtraciones en mensajes. | PENDIENTE | |
| B12 | Crear/editar recordatorio, marcar realizado, filtrar y recargar. | Estado consistente; no enviar correo/WhatsApp si no existe integracion. | PENDIENTE | |
| B13 | Generar receta de prueba, descargar, volver a generar tras editar datos permitidos. | PDF legible; cada documento previo conserva su snapshot; sin publicacion no autorizada. | PENDIENTE | |
| B14 | Abrir actividad de tutor, mascota, cita, servicio, ficha y recordatorio. | Actor/fecha/accion entendibles; sin notas clinicas ni valores personalizados completos. | PENDIENTE | |

## C. Inventario, cotizaciones, ventas, pagos y caja

| ID | Prueba | Resultado esperado | Estado | Comentarios |
| --- | --- | --- | --- | --- |
| C01 | Crear categoria/proveedor/producto; buscar codigo/barcode; intentar duplicado activo. | Busqueda correcta; duplicado rechazado; stock no editable en ficha. Lector USB envia al input enfocado, no a cualquier campo. | PENDIENTE | |
| C02 | Ingresar stock y ajustar por conteo fisico con motivo; probar cantidad invalida. | Antes/delta/despues coherentes; motivo obligatorio; no permite stock negativo por defecto. | PENDIENTE | |
| C03 | Crear cotizacion mixta PRODUCT/SERVICE/MANUAL, editar borrador, enviar y aceptar/rechazar/cancelar en registros separados. | Total servidor correcto; estados controlados; nunca mueve ni reserva stock. | PENDIENTE | |
| C04 | Crear venta desde atencion que ya consumio producto; confirmar una vez y recargar. | Productos ya consumidos no descuentan dos veces; relaciones/snapshots conservados. | PENDIENTE | |
| C05 | Venta directa y desde cotizacion: guardar borrador, confirmar, intentar confirmar otra vez. | Borrador sin movimiento; confirmacion descuenta una sola vez; stock insuficiente rechaza toda la operacion. | PENDIENTE | |
| C06 | Anular venta de prueba segun precondiciones; repetir accion. | Reversa elegible una sola vez, con motivo/actor; pagos existentes se tratan por regla explicita, no desaparecen. | PENDIENTE | |
| C07 | Registrar abono, total exacto, sobrepago y monto cero/negativo. | Saldo derivado correcto; valores invalidos rechazados sin movimiento parcial. | PENDIENTE | |
| C08 | Anular pago de prueba con rol autorizado y motivo. | Pago anterior trazable; saldo/caja recalculados segun regla; sin borrado silencioso. | PENDIENTE | |
| C09 | Abrir caja, registrar efectivo y otro medio, revisar y cerrar con arqueo. | Efectivo separado de otros medios; diferencia explicita; cierre terminal y totales coherentes. | PENDIENTE | |
| C10 | Intentar pago que exige caja sin caja abierta y operar caja cerrada. | Rechazo claro, sin pagos o movimientos parciales. | PENDIENTE | |
| C11 | Dos pestañas confirman la misma venta o pagan simultaneamente. | Sin doble descuento ni sobrepago. Si ocurre, FALLO bloqueante; no corregir stock a mano. | PENDIENTE | |
| C12 | Revisar alertas bajo/sin stock y ultimos movimientos; ingresar stock y volver. | Solo productos activos/controlados; resumen se actualiza; alertas no cambian stock. | PENDIENTE | |

## D. Privacidad, notificaciones y experiencia

| ID | Prueba | Resultado esperado | Estado | Comentarios |
| --- | --- | --- | --- | --- |
| D01 | ADMIN crea solicitud de titular de prueba, actualiza estado y exporta JSON. | Exportacion del titular correcto, protegida; no incluye claves/tokens ni datos ajenos. | PENDIENTE | |
| D02 | Bloquear y desbloquear SOLO titular ficticio. | Operaciones restringidas segun regla; historia preservada; actor y motivo trazables. | PENDIENTE | |
| D03 | Anonimizar SOLO titular ficticio, tras revisar advertencia y requisitos. | Maestro anonimizado; no prometer borrado universal de snapshots/archivos. Historia e integridad conservadas. Accion irreversible: hacer al final. | PENDIENTE | |
| D04 | Abrir notificacion, marcar leida y volver a entrar. | Estado persistente por usuario, enlace valido, sin duplicados inesperados de reglas. | PENDIENTE | |
| D05 | Revisar dashboard contra ventas/pagos/caja de prueba y filtros de fechas. | Totales explicables; permisos respetados. Casos cercanos a medianoche con zona del negocio deben revisarse aparte. | PENDIENTE | |
| D06 | Abrir ruta inexistente, enlace directo y recargar pagina interna. | Pantalla controlada con salida; no pantalla blanca ni traza tecnica. | PENDIENTE | |
| D07 | En 390 px: menu, tablas, formularios, calendario, dialogos y PDFs. | Sin scroll horizontal global, botones accesibles; tablas pueden tener scroll propio. | PENDIENTE | |
| D08 | Usar Tab, Shift+Tab, Escape y reducir movimiento del sistema. | Foco visible, modales utilizables; cierre no guarda; animaciones respetan preferencia. | PENDIENTE | |
| D09 | Guardar formulario invalido y hacer doble clic en Guardar. | Errores asociados al campo, sin perder todo lo escrito ni duplicar registros. | PENDIENTE | |
| D10 | Simular fallo de API durante una lectura y restaurar servicio. | Error/reintento claro; no falso exito ni datos mezclados. Esto NO es soporte offline. | PENDIENTE | |

## Cierre y limites

- Anotar registros creados. Desactivar productos/usuarios de prueba cuando corresponda. No borrar a mano atenciones terminales, auditorias o movimientos ni deshabilitar triggers.
- Cerrar caja de prueba y sesion. Conservar evidencia de fallos sin secretos.
- El aislamiento entre empresas, integraciones externas, cumplimiento legal integral, alta carga y recuperacion ante desastres no quedan certificados por esta guia.
- 2FA/CAPTCHA NO estan implementados. No probarlos como funciones disponibles.
- Esta es una cobertura inicial por riesgo; no enumera todas las combinaciones posibles. Tras tus primeras pruebas se agregan casos concretos, no nuevos hitos indefinidos.
