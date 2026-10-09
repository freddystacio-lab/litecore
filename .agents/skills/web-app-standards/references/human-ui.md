# Interfaces con direccion humana

## Objetivo

Crear una interfaz reconocible, coherente con el producto y util bajo datos reales. La meta no es decorar mas, sino tomar decisiones visuales deliberadas que no parezcan un ensamblaje automatico de componentes.

## Antes de disenar

1. Inspecciona la pantalla existente, tokens en `frontend/src/styles/00-tokens-base.css`, componentes reutilizados y contenido real.
2. Define en una frase la direccion visual: audiencia, tono, densidad, contraste y accion principal.
3. Conserva patrones que ya funcionan. Si propones un lenguaje nuevo, muestra el motivo y el alcance antes de extenderlo a toda la aplicacion.

## Evitar el aspecto generico de IA

- No uses por defecto gradientes purpura/azul, halos, blobs, glassmorphism, fondos con malla ni sombras luminosas.
- No conviertas cada bloque en una tarjeta redondeada. Usa jerarquia espacial, divisores, tablas, listas o agrupacion tipografica cuando expresen mejor la informacion.
- Evita radios, sombras y bordes identicos en todos los componentes. Define una escala pequena y usa cada nivel con intencion.
- No agregues heroes gigantes, slogans, metricas, testimonios, badges o copy aspiracional que el producto no necesite.
- No uses emojis como iconografia de interfaz. Reutiliza la biblioteca de iconos existente y mantén un lenguaje consistente.
- Evita layouts perfectamente simetricos cuando destruyan jerarquia o densidad operativa. Las aplicaciones de trabajo pueden ser compactas y asimetricas.
- No inventes datos para rellenar el diseno. Usa estados vacios honestos, fixtures documentados o datos de prueba identificables.
- No acumules microanimaciones. El movimiento debe explicar cambio de estado, foco, apertura o progreso.

## Criterios positivos

- Una accion primaria clara por contexto; acciones secundarias discretas y acciones destructivas separadas.
- Tipografia con jerarquia visible por tamano, peso, ancho y espacio; no solo por color.
- Contenido escrito para la tarea concreta, sin frases genericas como “desbloquea el poder de”.
- Densidad adecuada al uso: dashboards y tablas priorizan lectura rapida; marketing puede usar mas aire.
- Estados completos: carga, vacio, error, permisos, desconexion, exito y contenido largo.
- Accesibilidad: HTML semantico, teclado, foco visible, nombres accesibles, contraste y reduccion de movimiento.
- Responsive probado en desktop y `390x760`, sin ocultar acciones criticas ni crear overflow horizontal.

## Verificacion visual

1. Captura el estado previo si ya existe una pagina.
2. Comprueba la tarea principal con Playwright, no solo el render inicial.
3. Revisa desktop y movil, contenido corto/largo, errores y permisos.
4. Inspecciona consola, requests fallidos y overflow.
5. Compara contra la direccion visual definida; elimina adornos que no aporten jerarquia o comprension.
