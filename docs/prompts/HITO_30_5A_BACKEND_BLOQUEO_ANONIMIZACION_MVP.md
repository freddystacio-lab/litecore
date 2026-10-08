# Hito 30.5A - Backend MVP de bloqueo y anonimizacion

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito toca datos personales, integridad historica y operaciones sensibles. Mantener alcance estricto y evitar cambios amplios que rompan ventas, pagos, caja, documentos, auditoria o reportes.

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
- `docs/handoffs/HITO_30_4B_FRONTEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md`
- `backend/prisma/schema.prisma`
- `backend/src/privacy-requests/`
- `backend/src/tutors/`
- `backend/src/customers/`
- `backend/scripts/regression-suite.ts`

## Objetivo

Implementar backend MVP para ejecutar acciones controladas desde solicitudes de titulares:

- bloqueo operativo del cliente;
- anonimizacion minima del registro actual del cliente.

No implementar frontend en este hito.
No borrar fisicamente ventas, pagos, caja, cotizaciones, documentos, adjuntos, atenciones, fichas ni auditoria.
No intentar borrar snapshots historicos.
No enviar emails.
No implementar portal publico.

## Principio clave

El sistema debe proteger la integridad historica.

La anonimizacion MVP actua sobre el registro maestro actual del cliente/tutor. Los snapshots historicos de ventas, pagos, caja, cotizaciones, atenciones, documentos y auditoria pueden conservar datos por trazabilidad operativa, contable o legal. Esto debe quedar documentado como `requiere validacion legal`.

## Modelo sugerido

Agregar en Prisma un estado de privacidad al modelo fisico actual de cliente (`Tutor`), manteniendo compatibilidad LiteCore:

```text
CustomerPrivacyStatus / TutorPrivacyStatus:
- ACTIVE
- BLOCKED
- ANONYMIZED
```

Campos sugeridos en `Tutor`:

- `privacyStatus`
- `privacyBlockedAt`
- `privacyBlockedById`
- `privacyAnonymizedAt`
- `privacyAnonymizedById`
- `privacyActionSourceRequestId`

Evitar guardar motivos libres extensos en el cliente. La solicitud de titular ya conserva el contexto operativo.

Si eliges nombres distintos por consistencia con el codigo actual, documenta la decision.

## Endpoints sugeridos

Agregar endpoints ADMIN-only:

```text
POST /privacy-requests/:id/block-customer
POST /privacy-requests/:id/anonymize-customer
```

Ambos deben:

- requerir JWT;
- requerir rol `ADMIN`;
- exigir que la solicitud exista;
- exigir que la solicitud tenga `customerId`;
- actuar en transaccion;
- derivar actor desde JWT/contexto;
- registrar auditoria segura;
- devolver la solicitud o un resumen seguro de la accion.

Errores sugeridos:

```text
400 PRIVACY_REQUEST_CUSTOMER_REQUIRED
400 PRIVACY_REQUEST_CUSTOMER_ALREADY_ANONYMIZED
400 PRIVACY_REQUEST_CUSTOMER_ALREADY_BLOCKED
404 PRIVACY_REQUEST_NOT_FOUND
404 PRIVACY_REQUEST_CUSTOMER_NOT_FOUND
403 AUTH_ROLE_DENIED
```

## Bloqueo MVP

`block-customer` debe:

- cambiar `privacyStatus` a `BLOCKED`;
- registrar `privacyBlockedAt`;
- registrar `privacyBlockedById`;
- registrar `privacyActionSourceRequestId`;
- no modificar nombre, email, telefono ni direccion;
- no borrar relaciones;
- no modificar ventas/pagos/caja/documentos.

No es necesario que todas las pantallas del sistema oculten automaticamente al cliente bloqueado en este hito. Si no se implementa enforcement transversal, documentarlo.

## Anonimizacion MVP

`anonymize-customer` debe:

- cambiar `privacyStatus` a `ANONYMIZED`;
- registrar `privacyAnonymizedAt`;
- registrar `privacyAnonymizedById`;
- registrar `privacyActionSourceRequestId`;
- reemplazar/minimizar campos personales actuales del cliente:
  - `firstName`: `Cliente`
  - `lastName`: `Anonimizado`
  - `email`: `null`
  - `phone`: `null`
  - `address`: `null`
  - `notes`: `null`
- conservar `id`, timestamps, relaciones y registros historicos;
- no borrar mascotas/sujetos;
- no borrar atenciones/fichas/citas/ventas/pagos/caja/cotizaciones/documentos/auditoria.

Si algun campo es obligatorio y no acepta `null`, usar valor seguro no identificable.

## Auditoria segura

Registrar eventos `SECURITY` o `AUDIT`, por ejemplo:

- `privacy_request.customer_blocked`
- `privacy_request.customer_anonymized`

Metadata permitida:

- `privacyRequestId`
- `customerId`
- `actorUserId`
- `previousPrivacyStatus`
- `newPrivacyStatus`
- `requestId`

Metadata prohibida:

- nombre completo;
- email;
- telefono;
- direccion;
- notas;
- contenido clinico;
- snapshots;
- storage keys;
- hashes;
- tokens.

## Respuestas API

No exponer datos antiguos luego de anonimizar.

Si se devuelven datos del cliente, deben venir ya anonimizados.

Actualizar DTOs/respuestas de customers/tutors si hace falta para exponer `privacyStatus` y fechas de accion de forma controlada.

## Pruebas requeridas

Agregar casos a `backend/scripts/regression-suite.ts`.

Casos minimos:

- ADMIN bloquea cliente asociado a solicitud tipo `BLOCKING`.
- ADMIN anonimiza cliente asociado a solicitud tipo `ERASURE`.
- Cliente anonimizado ya no expone email, telefono, direccion ni notas actuales.
- Relaciones historicas siguen existiendo despues de anonimizar.
- Ventas/pagos/caja/cotizaciones/atenciones no se borran.
- STAFF recibe `403`.
- Solicitud sin `customerId` devuelve `400`.
- Solicitud inexistente devuelve `404`.
- Doble anonimizacion o bloqueo incompatible devuelve error claro.
- Auditoria no contiene PII completa ni secretos.

## Verificaciones obligatorias

Prisma:

```powershell
npx.cmd prisma format
npx.cmd prisma validate
npm.cmd run prisma:migrate -- --name add_customer_privacy_actions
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
- `docs/PRIVACY_DATA_CATALOG.md` si corresponde
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx` si agregas casos QA manuales.

Lenguaje requerido:

- "bloqueo operativo";
- "anonimizacion MVP del registro maestro";
- "historicos y snapshots pueden conservarse por trazabilidad";
- "requiere validacion legal".

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_30_5A_BACKEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md
```

Formato:

```md
# Hito 30.5A - Backend MVP de bloqueo y anonimizacion

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_5A_BACKEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md

Resumen: <una frase corta>
```

