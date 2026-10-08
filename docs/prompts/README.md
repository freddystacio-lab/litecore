# Prompts De Engranajes

## Objetivo

Esta carpeta guarda prompts largos para chats especializados o "engranajes".
La idea es ahorrar tokens en el chat base y evitar copiar bloques enormes en la
conversacion.

## Forma De Trabajo

1. El chat base crea o actualiza un prompt en `docs/prompts/`.
2. El usuario envia al engranaje solo un mensaje corto con la ruta absoluta del
   workspace y la ruta absoluta del prompt.
3. El engranaje lee el archivo completo y trabaja desde ahi.
4. El engranaje no debe reconstruir contexto desde otros chats si el prompt ya
   indica que leer.
5. Al terminar, el engranaje debe crear un handoff Markdown en
   `docs/handoffs/`.
6. El engranaje debe responder al usuario solo con la ruta del handoff creado y
   un resumen de una o dos lineas.
7. El chat base lee ese handoff, revisa cambios, prueba si corresponde y decide
   si se hace commit.

## Mensaje Corto Para Enviar A Un Engranaje

```md
RAZONAMIENTO RECOMENDADO: ALTO/MEDIO/BAJO

Workspace obligatorio:
`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No uses:
`C:\Users\jorge\OneDrive\Documentos`
ni otros proyectos como `LitePage Flutter`.

Lee y ejecuta este prompt usando ruta absoluta:

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te\docs\prompts\NOMBRE_DEL_PROMPT.md`

Trabaja exactamente desde el workspace indicado en ese archivo.
Al terminar, crea tu reporte en `docs/handoffs/` y respondeme solo con la ruta
del handoff y un resumen de una o dos lineas.
```

## Reglas Para Prompts Nuevos

Cada prompt debe incluir:

- titulo del hito;
- razonamiento recomendado;
- workspace obligatorio;
- checks iniciales;
- lectura minima requerida;
- contexto suficiente;
- objetivo;
- alcance;
- reglas importantes;
- verificaciones;
- criterios de exito;
- documentacion a actualizar;
- formato de handoff esperado;
- ruta sugerida para el handoff.

## Rutas

- Prompts: `docs/prompts/`
- Handoffs de engranajes: `docs/handoffs/`

En mensajes entre chats, usar rutas absolutas. Las rutas relativas solo son
aceptables dentro del prompt ya abierto. Esto evita que un engranaje arranque
en otro proyecto y busque `docs/prompts/` en la carpeta equivocada.

## Formato De Handoff Esperado

```md
# Hito X - Nombre corto

## Que hizo
- ...

## Archivos modificados
- ...

## Comandos ejecutados
- ...

## Resultados/pruebas
- ...

## Problemas o dudas
- ...

## Commit sugerido
`tipo(scope): mensaje`
```

## Regla De Eficiencia

No pegar prompts largos en el chat si ya existe un archivo en `docs/prompts/`.
No pegar handoffs largos en el chat si ya existe un archivo en `docs/handoffs/`.

El chat base siempre debe indicar el razonamiento recomendado tambien en el
mensaje corto al engranaje, aunque el prompt ya lo incluya.
