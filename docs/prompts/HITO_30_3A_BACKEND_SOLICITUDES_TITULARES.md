# Hito 30.3A - Backend base de solicitudes de titulares

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito crea la base backend para solicitudes de derechos de titulares. Debe registrar y trazar solicitudes sin ejecutar todavia exportacion, bloqueo, supresion ni anonimización automatica.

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
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `backend/src/users/`
- `backend/src/tutors/`
- `backend/src/business-settings/`
- `backend/src/system-events/`
- `backend/scripts/regression-suite.ts`

## Objetivo

Implementar backend MVP para registrar y gestionar solicitudes de titulares:

```text
/privacy-requests
```

Este hito solo debe permitir:

- crear solicitud interna;
- listar solicitudes;
- ver detalle;
- cambiar estado;
- registrar resolucion/respuesta interna;
- auditar acciones.

No implementar exportacion real.
No implementar bloqueo real.
No implementar anonimizacion real.
No implementar portal publico.
No enviar emails.
No resolver automaticamente solicitudes legales.

## Modelo Prisma sugerido

Agregar modelo `PrivacyRequest` con enums acotados.

Tipos sugeridos:

- `ACCESS`
- `RECTIFICATION`
- `ERASURE`
- `OPPOSITION`
- `PORTABILITY`
- `BLOCKING`
- `OTHER`

Estados sugeridos:

- `RECEIVED`
- `IN_REVIEW`
- `COMPLETED`
- `REJECTED`
- `CANCELLED`

Campos sugeridos:

- `id`
- `type`
- `status`
- `requesterName`
- `requesterEmail`
- `requesterPhone`
- `subjectName`
- `subjectEmail`
- `subjectPhone`
- `customerId` opcional, relacionado a `Tutor`
- `description` opcional, maximo razonable
- `internalNotes` opcional, maximo razonable
- `resolutionSummary` opcional
- `receivedAt`
- `dueAt` opcional
- `resolvedAt` opcional
- `createdById`
- `resolvedById` opcional
- `createdAt`
- `updatedAt`

No guardar documentos de identidad ni adjuntos en este hito.
No guardar datos personales excesivos.

## Endpoints

Crear modulo:

```text
backend/src/privacy-requests/
```

Endpoints MVP:

- `GET /privacy-requests`
- `GET /privacy-requests/:id`
- `POST /privacy-requests`
- `PATCH /privacy-requests/:id`

Permisos:

- `ADMIN` puede listar, crear, ver y actualizar.
- `STAFF` no debe administrar solicitudes en MVP: `403`.

Filtros de listado:

- `status`
- `type`
- `customerId`
- `search`

## Reglas de negocio

- Estados terminales: `COMPLETED`, `REJECTED`, `CANCELLED`.
- Solicitud terminal no debe volver a `IN_REVIEW` o `RECEIVED`.
- Para pasar a `COMPLETED` o `REJECTED`, exigir `resolutionSummary`.
- `resolvedAt` y `resolvedById` se derivan en backend.
- `createdById` se deriva en backend.
- Si `customerId` viene, validar que exista.
- `dueAt` debe ser fecha valida futura o igual/posterior a `receivedAt` si se envia.
- No calcular plazos legales definitivos; si hay campos de plazo, documentar que requieren validacion legal.

## Auditoria

Registrar `SystemEvent` seguro:

- `privacy_request.created`
- `privacy_request.updated`
- `privacy_request.status_changed`

Metadata permitida:

- `type`
- `status`
- `previousStatus`
- `nextStatus`
- `hasCustomer`
- `changedFields`

No guardar en metadata:

- descripcion completa;
- notas internas completas;
- resumen de resolucion completo;
- emails completos;
- telefonos completos;
- documentos;
- payload completo.

No hace falta `ActivityLog` visible todavia salvo que lo consideres util y seguro. Si lo agregas, documenta por que.

## Swagger y DTOs

Agregar DTOs con:

- validaciones de email;
- maximos de largo;
- enums cerrados;
- `whitelist/forbidNonWhitelisted` funcionando por ValidationPipe global;
- ejemplos claros;
- respuestas sin campos secretos.

## Regresion

Agregar casos al `backend/scripts/regression-suite.ts`:

- `PRV-001`: ADMIN crea solicitud `ACCESS`.
- `PRV-002`: listado filtra por status/type/search.
- `PRV-003`: detalle no expone secretos.
- `PRV-004`: STAFF recibe `403`.
- `PRV-005`: `customerId` inexistente devuelve `404`.
- `PRV-006`: email invalido o payload extra devuelve `400`.
- `PRV-007`: cambiar a `IN_REVIEW` funciona.
- `PRV-008`: completar sin `resolutionSummary` devuelve `400`.
- `PRV-009`: completar con resumen deriva `resolvedAt/resolvedById`.
- `PRV-010`: terminal no puede reabrirse sin regla explicita.
- `PRV-011`: auditoria no guarda textos completos ni email/telefono completos.

## Verificaciones obligatorias

Prisma:

```powershell
npx.cmd prisma format
npx.cmd prisma validate
npm.cmd run prisma:migrate -- --name add_privacy_requests
npm.cmd run prisma:generate
npx.cmd prisma migrate status
```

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
- `docs/PRIVACY_DATA_CATALOG.md`
- `docs/ROADMAP.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx` si agregas casos manuales.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_30_3A_BACKEND_SOLICITUDES_TITULARES_HANDOFF.md
```

Formato:

```md
# Hito 30.3A - Backend base de solicitudes de titulares

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_3A_BACKEND_SOLICITUDES_TITULARES_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(privacy): add privacy request backend
```
