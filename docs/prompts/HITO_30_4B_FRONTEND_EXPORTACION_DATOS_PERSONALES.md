# Hito 30.4B - Frontend de exportacion de datos personales

## RAZONAMIENTO RECOMENDADO

MEDIO-ALTO.

Este hito agrega una accion sensible en UI: descargar una exportacion JSON de datos personales. Debe ser claro, prudente y no prometer cumplimiento legal automatico.

## Workspace obligatorio

Usa este workspace:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No trabajes en:

```text
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Antes de editar, confirma que estas en el repo correcto leyendo:

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/PRIVACY_DATA_CATALOG.md`
- `docs/handoffs/HITO_30_4A_BACKEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md`
- `frontend/src/pages/PrivacyRequestsPage.tsx`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/styles.css`
- `backend/src/privacy-requests/privacy-requests.controller.ts`

## Objetivo

Agregar en `/privacy-requests` una accion ADMIN para descargar la exportacion JSON generada por:

```text
GET /privacy-requests/:id/export
```

No implementar backend.
No implementar Excel.
No implementar PDF.
No implementar envio por email.
No implementar portal publico.
No implementar bloqueo/supresion/anonimizacion.

## Alcance funcional

En la pantalla de detalle de una solicitud:

- mostrar boton `Descargar exportacion JSON`;
- permitir la descarga solo cuando la solicitud tenga `customerId`;
- si no tiene cliente vinculado, mostrar texto claro: `La solicitud necesita un cliente vinculado para exportar datos.`;
- mantener el aviso legal existente;
- agregar una nota prudente cerca del boton:

```text
Revisa el contenido antes de entregarlo formalmente. Puede requerir validacion legal.
```

La descarga debe:

- usar JWT actual;
- llamar el endpoint real;
- crear un archivo `.json` descargable desde el navegador;
- usar nombre de archivo razonable, por ejemplo `privacy-request-<id>-export.json`;
- no guardar el JSON en localStorage;
- no imprimir el JSON completo en consola;
- no mostrar en UI datos sensibles completos del export.

## API frontend

Extender `frontend/src/api/vetlite-api.ts` con una funcion clara, por ejemplo:

```ts
exportPrivacyRequestData(token: string, id: string)
```

Puede devolver `Blob`, texto JSON o estructura con `blob` y `filename`, segun el patron mas limpio del proyecto.

Debe reutilizar `apiFetch` si es razonable. Si `apiFetch` no sirve bien para blob/headers, implementar helper acotado y seguro sin duplicar de mas.

## UX y errores

Mostrar estados:

- descargando;
- descarga lista o iniciada;
- error `400 PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED`;
- error `401`;
- error `403`;
- error `404`.

Mapear errores con mensajes simples:

- `PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED`: `Vincula un cliente antes de exportar datos personales.`
- `PRIVACY_REQUEST_NOT_FOUND`: `La solicitud ya no existe o no esta disponible.`
- `AUTH_ROLE_DENIED`: mensaje existente de permisos.

No mostrar frases como:

- `cumple la ley`;
- `exportacion legalmente valida`;
- `entrega obligatoria`.

Usar lenguaje prudente:

- `exportacion operativa`;
- `preparada tecnicamente`;
- `requiere validacion legal`.

## QA requerida

Frontend/API/UI:

- ADMIN ve boton de descarga en solicitud con `customerId`.
- ADMIN descarga JSON real.
- El archivo descargado contiene `version`, `privacyRequest`, `sections` y `excluded`.
- La UI no muestra el JSON completo.
- Solicitud sin `customerId` muestra bloqueo o error claro.
- STAFF no puede acceder a `/privacy-requests` o recibe bloqueo visual/backend.
- Responsive `390x760` sin overflow horizontal.
- Consola sin errores.

Backend:

- suites obligatorias siguen verdes.

Si el navegador integrado no permite validar descarga nativa, validar por endpoint/fetch real y documentar limitacion.

## Verificaciones obligatorias

Backend:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

Frontend:

```powershell
npm.cmd run lint
npm.cmd run build
```

Cierre:

```powershell
git diff --check
git status --short
```

No ejecutar commit.

## Documentacion

Actualizar:

- `README.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx` si agregas casos manuales.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_30_4B_FRONTEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md
```

Formato:

```md
# Hito 30.4B - Frontend de exportacion de datos personales

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_4B_FRONTEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md

Resumen: <una frase corta>
```

