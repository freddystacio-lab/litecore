# Hito 30.3B - Frontend de solicitudes de titulares

## RAZONAMIENTO RECOMENDADO

MEDIO-ALTO.

Este hito agrega UI operativa para solicitudes de titulares sobre el backend ya implementado. Debe ser claro para usuarios no tecnicos y prudente legalmente.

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
- `docs/handoffs/HITO_30_3A_BACKEND_SOLICITUDES_TITULARES_HANDOFF.md`
- `backend/src/privacy-requests/`
- `frontend/src/api/vetlite-api.ts`
- `frontend/src/App.tsx`
- `frontend/src/config/navigation-registry.ts`
- `frontend/src/pages/UsersPage.tsx`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/styles.css`

## Objetivo

Crear pantalla frontend para administrar solicitudes de titulares:

```text
/privacy-requests
```

Debe consumir:

- `GET /privacy-requests`
- `GET /privacy-requests/:id`
- `POST /privacy-requests`
- `PATCH /privacy-requests/:id`

No implementar exportacion real.
No implementar bloqueo real.
No implementar supresion.
No implementar anonimización.
No implementar portal publico.
No enviar emails.

## Navegacion

Agregar entrada visible para `ADMIN`, por ejemplo:

```text
Privacidad
```

Puede quedar dentro de administracion/configuracion o como item propio segun el patron actual.

`STAFF` no debe ver administracion completa o debe quedar bloqueado claramente si llega por URL. Respetar backend `403`.

## Pantalla requerida

La pantalla debe incluir:

- listado de solicitudes;
- filtros por estado, tipo, busqueda y cliente si es razonable;
- crear solicitud;
- ver detalle;
- actualizar estado;
- editar notas internas;
- agregar resumen de resolucion;
- mostrar aviso: `Gestion operativa. Plazos y resoluciones requieren validacion legal.`

Estados:

- `RECEIVED`
- `IN_REVIEW`
- `COMPLETED`
- `REJECTED`
- `CANCELLED`

Tipos:

- `ACCESS`
- `RECTIFICATION`
- `ERASURE`
- `OPPOSITION`
- `PORTABILITY`
- `BLOCKING`
- `OTHER`

## UX y reglas

- No pedir documentos de identidad ni adjuntos.
- No usar lenguaje que prometa cumplimiento legal automatico.
- Para completar/rechazar, pedir `resolutionSummary`.
- Si la solicitud esta terminal, bloquear visualmente cambios de estado.
- Mostrar errores `400/403/404/409` con mensajes claros.
- Responsive `390x760` sin overflow horizontal.
- Consola sin errores.

## API frontend

Extender `frontend/src/api/vetlite-api.ts` con:

- tipos `PrivacyRequest`, `PrivacyRequestType`, `PrivacyRequestStatus`;
- `listPrivacyRequests(filter)`;
- `getPrivacyRequest(id)`;
- `createPrivacyRequest(input)`;
- `updatePrivacyRequest(id, input)`.

No exponer campos secretos porque el backend no los devuelve.

## QA requerida

Backend:

- suites obligatorias siguen verdes.

Frontend/API/UI:

- ADMIN crea solicitud `ACCESS`.
- ADMIN filtra por estado/tipo/search.
- ADMIN abre detalle.
- ADMIN pasa a `IN_REVIEW`.
- ADMIN intenta completar sin resumen y ve error.
- ADMIN completa con resumen.
- Solicitud terminal bloquea cambios visuales.
- STAFF por API o UI recibe `403` o no puede acceder.
- Responsive `390x760`.
- Consola sin errores.

Crear datos QA y limpiarlos si es seguro. Si quedan solicitudes QA terminales por trazabilidad, documentarlo.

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
docs/handoffs/HITO_30_3B_FRONTEND_SOLICITUDES_TITULARES_HANDOFF.md
```

Formato:

```md
# Hito 30.3B - Frontend de solicitudes de titulares

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_3B_FRONTEND_SOLICITUDES_TITULARES_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(frontend): add privacy requests screen
```
