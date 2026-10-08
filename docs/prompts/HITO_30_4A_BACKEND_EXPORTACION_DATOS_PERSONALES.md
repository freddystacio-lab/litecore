# Hito 30.4A - Backend de exportacion de datos personales

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito toca privacidad, datos personales, auditoria y multiples relaciones del dominio. Mantener alcance MVP y no prometer cumplimiento legal automatico.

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
- `docs/handoffs/HITO_30_3B_FRONTEND_SOLICITUDES_TITULARES_HANDOFF.md`
- `backend/prisma/schema.prisma`
- `backend/src/privacy-requests/`
- `backend/src/system-events/`
- `backend/src/activity-logs/`
- `backend/scripts/regression-suite.ts`

## Objetivo

Implementar un backend MVP para generar una exportacion JSON de datos personales asociados a una solicitud de titular.

La exportacion debe servir como base tecnica para derechos de acceso y portabilidad, sin reemplazar validacion legal.

Endpoint sugerido:

```text
GET /privacy-requests/:id/export
```

Debe estar protegido con JWT y rol `ADMIN`.

No implementar frontend en este hito.
No generar Excel.
No generar PDF.
No guardar archivo persistente.
No enviar email.
No exponer endpoint publico.
No implementar eliminacion, bloqueo ni anonimizacion.

## Alcance funcional MVP

El endpoint debe:

- buscar la solicitud por `id`;
- exigir que tenga `customerId`;
- generar respuesta JSON descargable/consumible por API;
- incluir fecha de generacion, requestId, tipo de solicitud y datos de contexto;
- incluir datos asociados al cliente/titular usando el modelo actual;
- registrar auditoria segura;
- evitar secretos, hashes, tokens, storage keys, JWT, password hashes y metadata sensible completa.

Si la solicitud no tiene `customerId`, responder error claro, por ejemplo:

```text
400 PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED
```

Si no existe:

```text
404 PRIVACY_REQUEST_NOT_FOUND
```

Si el rol no corresponde:

```text
403 AUTH_ROLE_DENIED
```

## Datos a incluir

Exportar con estructura clara y versionada, por ejemplo:

```json
{
  "version": "1.0",
  "generatedAt": "...",
  "privacyRequest": {},
  "subject": {},
  "sections": {},
  "excluded": []
}
```

Usar nombres LiteCore donde tenga sentido, pero mantener compatibilidad con VetLite actual.

Secciones sugeridas:

- `customer`: datos del cliente/tutor vinculado.
- `subjects`: mascotas/sujetos asociados al cliente.
- `bookings`: citas asociadas a esos sujetos.
- `subjectRecords`: fichas clinicas/registros asociados a esos sujetos.
- `workSessions`: atenciones asociadas.
- `quotes`: cotizaciones asociadas si hay relacion directa por customer/subject/workSession.
- `sales`: ventas asociadas si el modelo actual permite relacionarlas.
- `payments`: pagos asociados a esas ventas si existen.
- `documents`: metadata de documentos generados asociados, sin archivo binario ni `storageKey`.
- `attachments`: metadata de adjuntos asociados, sin bytes/base64 ni `storageKey`.
- `privacyRequests`: solicitudes previas del mismo customerId, sin notas internas extensas si representan gestion interna.

Si alguna relacion no existe en el modelo actual o no se puede inferir de forma segura, incluirla en `excluded` con razon tecnica breve.

## Datos prohibidos

No incluir:

- `passwordHash`
- `tokenHash`
- `jtiHash`
- JWT plano
- reset tokens
- revoked token hashes
- `storageKey`
- contenido binario
- base64 de archivos
- metadata cruda de auditoria si puede contener datos sensibles
- secretos de entorno
- logs tecnicos completos
- snapshots completos de documentos si contienen datos de terceros no revisados

Si hay duda, excluir y documentar en `excluded`.

## Auditoria segura

Registrar evento `SECURITY` o `AUDIT` en `SystemEvent`, por ejemplo:

```text
privacy_request.export_generated
```

Metadata permitida:

- `privacyRequestId`
- `customerId`
- conteos por seccion
- `requestId`
- `actorUserId`

Metadata prohibida:

- datos personales completos;
- notas internas completas;
- contenido clinico;
- items completos;
- documentos completos;
- storage keys;
- secretos.

Si existe patron actual de `ActivityLog` para privacidad, usarlo solo si encaja sin filtrar datos sensibles. Si no, documentar que el evento queda en `SystemEvent`.

## Seguridad y permisos

- Solo `ADMIN`.
- Respetar `AUTH_ENABLED`.
- Si `AUTH_ENABLED=0`, mantener comportamiento coherente con el patron actual de guards, pero no debilitar produccion.
- No exponer exportacion desde Swagger como publica.
- Agregar Swagger/OpenAPI para el endpoint con 200/400/401/403/404.
- Validar parametros con DTO si corresponde.

## Pruebas requeridas

Agregar regresion automatizada en `backend/scripts/regression-suite.ts`.

Casos minimos:

- ADMIN exporta solicitud con `customerId`.
- Respuesta contiene secciones esperadas.
- Respuesta no contiene `passwordHash`, `tokenHash`, `jtiHash`, `storageKey`, `JWT`, `base64`.
- Solicitud sin `customerId` responde `400 PRIVACY_REQUEST_EXPORT_CUSTOMER_REQUIRED`.
- STAFF recibe `403`.
- Solicitud inexistente responde `404`.
- Auditoria registra `privacy_request.export_generated` sin datos personales completos.

Si el modelo local no permite poblar todas las secciones, crear datos minimos y documentar secciones excluidas.

## Verificaciones obligatorias

Backend:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run db:check
npm.cmd run test:regression
npm.cmd run test:qa
```

Prisma:

```powershell
npx.cmd prisma validate
npx.cmd prisma migrate status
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
- `docs/VetLite_QA_Test_Cases.xlsx` si agregas casos QA manuales

Mantener lenguaje prudente:

- "preparado tecnicamente";
- "requiere validacion legal";
- "exportacion operativa";
- no decir "cumple la ley automaticamente".

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_30_4A_BACKEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md
```

Formato:

```md
# Hito 30.4A - Backend de exportacion de datos personales

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_4A_BACKEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md

Resumen: <una frase corta>
```

