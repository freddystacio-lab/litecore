# Hito 32.1 - Modularizacion CSS frontend sin cambio visual

## MODELO Y RAZONAMIENTO RECOMENDADOS

- Modelo recomendado: `gpt-5.6`.
- Razonamiento recomendado: `ALTO`.
- No usar un modelo rapido/reducido para la edicion principal.

Este hito es mecanico en apariencia, pero tiene riesgo alto por la cascada CSS,
el orden de imports, responsive, modales, FullCalendar y componentes que
comparten selectores. Trabaja despacio, verifica antes y despues, y no
redisenes.

## Dependencia secuencial

Ejecuta este prompt solo despues de que Hito 32.0 haya sido revisado y
commiteado por el chat base.

Debe existir:

```text
docs/handoffs/HITO_32_0_SINCRONIZACION_DOCUMENTAL_LITECORE_HANDOFF.md
```

Si no existe, detente y crea un handoff de bloqueo. No hagas la modularizacion.

## Workspace obligatorio

Trabaja exclusivamente en:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No uses:

```text
C:\Users\jorge\OneDrive\Documentos
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Confirma que existen `frontend/src/styles.css`, `frontend/package.json` y
`backend/package.json`. Si no existen, detente. No busques otro repositorio.

## Estado Git que debes respetar

`docs/VetLite_QA_Test_Cases.xlsx` puede conservar un cambio previo del usuario.
No lo restaures, reemplaces, edites ni incluyas en este hito.

La carpeta `landing/` puede aparecer como untracked y pertenece a otro trabajo
del usuario. Ignorala por completo.

No hagas commit ni `git add`. No reviertas cambios ajenos.

## Lectura minima requerida

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/ARCHITECTURE.md`
- `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md`
- `docs/handoffs/HITO_32_0_SINCRONIZACION_DOCUMENTAL_LITECORE_HANDOFF.md`
- `frontend/src/styles.css` completo
- `frontend/src/main.tsx`
- `frontend/src/App.tsx`
- componentes y paginas solo cuando necesites comprobar el propietario de una
  clase CSS.

## Estado inicial conocido

`frontend/src/styles.css` tiene aproximadamente:

- 5.189 lineas;
- 616 selectores aproximados;
- 11 `@keyframes`;
- 4 bloques `@media` al final;
- 10 usos de `!important`;
- tokens visuales y de movimiento en `:root`;
- estilos mezclados de login, shell, navegacion, dashboard, notificaciones,
  recursos, atenciones, comercio, inventario, configuracion, privacidad,
  actividad, adjuntos, documentos, campos personalizados, calendario, modales
  y responsive.

La aplicacion actualmente compila y se ve correctamente. El objetivo no es
mejorar el diseno, sino reducir riesgo de mantenimiento conservando el mismo
resultado visual.

## Objetivo

Dividir el CSS global en archivos por responsabilidad, manteniendo:

- exactamente los mismos nombres de clases;
- la misma especificidad;
- el mismo orden efectivo de cascada;
- los mismos breakpoints;
- las mismas animaciones y soporte `prefers-reduced-motion`;
- el mismo diseno desktop y movil.

`frontend/src/styles.css` debe quedar como indice de imports y seguir siendo el
unico archivo importado por `main.tsx`.

## Estructura objetivo recomendada

Crea como base:

```text
frontend/src/styles.css
frontend/src/styles/00-tokens-base.css
frontend/src/styles/01-controls-motion.css
frontend/src/styles/02-shell-navigation.css
frontend/src/styles/03-dashboard-notifications.css
frontend/src/styles/04-resources-tables-forms.css
frontend/src/styles/05-work-sessions.css
frontend/src/styles/06-commerce.css
frontend/src/styles/07-inventory.css
frontend/src/styles/08-settings-privacy.css
frontend/src/styles/09-attachments-documents.css
frontend/src/styles/10-calendar-custom-fields.css
frontend/src/styles/99-responsive.css
```

Puedes ajustar ligeramente la agrupacion si al leer el archivo encuentras una
frontera mas segura, pero evita crear decenas de archivos pequenos. Explica la
decision en el handoff.

## Estrategia obligatoria de bajo riesgo

1. Registra metricas iniciales y ejecuta `frontend` lint/build antes de editar.
2. Si el entorno lo permite, captura referencias visuales temporales antes de
   editar. No agregues capturas de QA al commit salvo que ya exista una
   convencion documental expresa.
3. Mueve bloques contiguos completos. No reconstruyas reglas a mano cuando se
   puedan trasladar sin cambios.
4. Conserva el orden original mediante imports numerados.
5. Mantiene inicialmente todos los `@media` en `99-responsive.css`, importado
   al final, porque hoy actuan como overrides globales.
6. Agrega solo un comentario corto de responsabilidad al inicio de cada nuevo
   archivo.
7. No elimines selectores aparentemente duplicados sin demostrar que son
   equivalentes y seguros. La prioridad es preservacion visual.
8. No cambies componentes TSX salvo que sea estrictamente necesario para
   conservar la importacion existente. Idealmente `main.tsx` no cambia.

## Prohibiciones

- No introducir Tailwind.
- No introducir CSS Modules.
- No introducir Sass/Less.
- No agregar librerias UI.
- No agregar Stylelint ni dependencias en este hito.
- No usar `@layer`; podria alterar reglas de cascada.
- No renombrar clases.
- No cambiar colores, espaciados, tipografia, sombras, bordes o animaciones.
- No cambiar duraciones de transicion.
- No modificar backend, Prisma, migraciones ni `.env`.
- No modificar datos de negocio salvo seed demo necesario para QA visual.
- No modificar el Excel QA.
- No hacer commit.

## Verificacion tecnica obligatoria

Antes y despues, ejecuta en `frontend/`:

```powershell
npm.cmd run lint
npm.cmd run build
```

Despues ejecuta desde la raiz:

```powershell
rg -n "@import" frontend/src/styles.css
rg -n "^@media" frontend/src/styles
rg -n "^@keyframes" frontend/src/styles
rg -n "!important" frontend/src/styles
git diff --check
git status --short
```

Comprueba que:

- todos los archivos importados existen;
- los imports estan antes de cualquier otra regla;
- no hay ciclos de imports;
- Vite incluye todos los estilos;
- no desaparecieron keyframes, breakpoints o reglas de reduced motion;
- `docs/VetLite_QA_Test_Cases.xlsx` conserva intacto su cambio previo.

## QA visual obligatorio

Usa backend/frontend temporales y puertos alternativos si `3000` o `5173`
estan ocupados. No mates procesos ajenos.

Prueba al menos:

- login;
- dashboard y centro de notificaciones;
- menu desktop y menu movil;
- Tutores/Mascotas con tabla y formulario modal;
- Citas con FullCalendar;
- Atenciones;
- Productos/Inventario;
- Cotizaciones;
- Ventas/Pagos;
- Caja;
- Configuracion y Campos personalizados;
- Privacidad;
- galeria/lightbox de adjuntos cuando haya datos demo;
- pagina 404.

Resoluciones minimas:

- escritorio aproximado `1440x900`;
- movil `390x760`.

Verifica:

- sin overflow horizontal global;
- sin contenido sin estilo durante carga;
- modales y overlays cubriendo viewport;
- menu movil funcional;
- tablas, formularios y toolbars legibles;
- transiciones conservadas;
- consola sin errores ni warnings nuevos.

No hace falta repetir todos los CRUD ni modificar datos sensibles: este es QA
visual/estructural. Limpia solo datos temporales propios y apaga servidores QA
al terminar.

Si el navegador integrado no esta disponible, documenta la limitacion y usa la
mejor verificacion local disponible. No declares QA visual completa si no fue
realmente ejecutada.

## Documentacion a actualizar

Actualiza de forma breve:

- `README.md`: nueva estructura de estilos y regla de importacion;
- `docs/ARCHITECTURE.md`: organizacion frontend;
- `docs/ROADMAP.md`: Hito 32.1 completado o estado real;
- `docs/SETUP_LOG.md`: comandos y resultados;
- `docs/CHAT_HANDOFF.md`: estado actual.

No vuelvas a narrar toda la historia del frontend.

## Criterios de exito

- `styles.css` deja de contener miles de reglas y queda como indice claro.
- Los estilos estan separados por responsabilidad en un numero manejable de
  archivos.
- No cambian clases ni apariencia intencionalmente.
- Lint/build frontend pasan.
- QA visual desktop/mobile pasa o sus limites quedan declarados con honestidad.
- No hay cambios backend/Prisma/dependencias/Excel.
- No se hizo commit.

## Handoff obligatorio

Crea:

```text
docs/handoffs/HITO_32_1_MODULARIZACION_CSS_FRONTEND_HANDOFF.md
```

Formato:

```md
# Hito 32.1 - Modularizacion CSS frontend sin cambio visual

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

Commit sugerido esperado:

```text
refactor(frontend): split global styles by concern
```

En el chat responde solamente:

```text
Handoff creado: docs/handoffs/HITO_32_1_MODULARIZACION_CSS_FRONTEND_HANDOFF.md

Resumen: <una o dos lineas>
```
