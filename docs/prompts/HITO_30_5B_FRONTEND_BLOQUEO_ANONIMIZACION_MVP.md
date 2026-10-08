# Hito 30.5B - Frontend MVP de bloqueo y anonimizacion

## RAZONAMIENTO RECOMENDADO

MEDIO-ALTO.

Este hito expone acciones sensibles en UI. El objetivo es hacerlas claras, controladas y reversibles solo por flujo tecnico cuando corresponda. No convertirlas en promesa legal.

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
- `docs/handoffs/HITO_30_5A_BACKEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md`
- `frontend/src/pages/PrivacyRequestsPage.tsx`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/pages/resource-utils.tsx`
- `frontend/src/styles.css`
- `backend/src/privacy-requests/privacy-requests.controller.ts`

## Objetivo

Agregar en `/privacy-requests` controles ADMIN para ejecutar:

```text
POST /privacy-requests/:id/block-customer
POST /privacy-requests/:id/anonymize-customer
```

No implementar backend.
No implementar portal publico.
No implementar emails.
No implementar borrado fisico.
No modificar snapshots historicos.
No agregar flujo legal definitivo.

## UI requerida

En el detalle de una solicitud con `customerId`, agregar seccion:

```text
Acciones de datos
```

Debe mostrar:

- estado de privacidad actual del cliente si esta disponible en datos existentes;
- advertencia clara:

```text
Estas acciones afectan el registro maestro actual. Historicos y snapshots pueden conservarse por trazabilidad. Requiere validacion legal.
```

Acciones:

- `Bloquear cliente`
- `Anonimizar cliente`

Ambas deben:

- requerir confirmacion explicita;
- mostrar estado de carga;
- mostrar exito/error;
- invalidar queries relacionadas tras terminar;
- no mostrar datos antiguos luego de anonimizar;
- bloquear accion si no hay `customerId`.

## Confirmaciones

Usar confirmacion clara antes de ejecutar.

Para bloqueo:

```text
Confirmas bloquear operativamente este cliente? Esta accion no borra datos historicos.
```

Para anonimizacion:

```text
Confirmas anonimizar el registro maestro actual del cliente? Esta accion minimiza nombre/contacto actual y conserva historicos/snapshots.
```

Puede ser `window.confirm` para MVP si el patron actual no tiene modal de confirmacion reusable. Si existe patron mejor, reutilizarlo.

## API frontend

Extender `frontend/src/api/vetlite-api.ts` con funciones:

- `blockPrivacyRequestCustomer(token, id)`
- `anonymizePrivacyRequestCustomer(token, id)`

Reutilizar `apiFetch`.

Actualizar tipos si `Tutor/Customer` ahora expone:

- `privacyStatus`
- `privacyBlockedAt`
- `privacyBlockedById`
- `privacyAnonymizedAt`
- `privacyAnonymizedById`
- `privacyActionSourceRequestId`

## Errores UX

Mapear codigos:

- `PRIVACY_REQUEST_CUSTOMER_REQUIRED`: `Vincula un cliente antes de ejecutar esta accion.`
- `PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED`: `El cliente ya esta bloqueado.`
- `PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED`: `El cliente ya esta anonimizado.`
- `PRIVACY_REQUEST_CUSTOMER_NOT_FOUND`: `El cliente vinculado ya no existe o no esta disponible.`
- `PRIVACY_REQUEST_NOT_FOUND`: usar mensaje existente.
- `AUTH_ROLE_DENIED`: usar mensaje existente.

No usar textos como:

- `cumple la ley`;
- `dato eliminado legalmente`;
- `supresion garantizada`.

## QA requerida

Frontend/API/UI:

- ADMIN ve seccion de acciones en solicitud con `customerId`.
- ADMIN bloquea cliente y ve exito.
- ADMIN anonimiza cliente y ve exito.
- Cliente anonimizado ya no muestra email/telefono/direccion/notas actuales si la pantalla consulta esos datos.
- Solicitud sin `customerId` bloquea acciones y muestra mensaje.
- STAFF no puede acceder a `/privacy-requests` o recibe bloqueo visual/backend.
- Errores de doble accion se muestran claros.
- Responsive `390x760` sin overflow horizontal.
- Consola sin errores.

Backend:

- suites obligatorias siguen verdes.

Si el navegador integrado falla, validar por API real y documentar limitacion.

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
docs/handoffs/HITO_30_5B_FRONTEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md
```

Formato:

```md
# Hito 30.5B - Frontend MVP de bloqueo y anonimizacion

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_5B_FRONTEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md

Resumen: <una frase corta>
```

