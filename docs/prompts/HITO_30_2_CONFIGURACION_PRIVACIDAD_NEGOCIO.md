# Hito 30.2 - Configuracion de privacidad por negocio

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito implementa estructura editable de privacidad para cada negocio. Debe cuidar datos personales, no prometer cumplimiento legal automatico y no mezclar configuracion publica con secretos tecnicos.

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
- `docs/DOMAIN_MODEL.md`
- `backend/prisma/schema.prisma`
- `backend/src/business-settings/`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/api/vetlite-api.ts`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Objetivo

Implementar configuracion MVP de privacidad por negocio, integrada a `BusinessSettings`.

La configuracion debe permitir guardar informacion no secreta y editable por `ADMIN`:

- responsable/contacto de privacidad;
- email de contacto de privacidad;
- version/fecha de politica;
- finalidades declaradas activas;
- proveedores externos declarados;
- canales de comunicacion declarados;
- plazos o descripciones generales de conservacion;
- instrucciones generales para ejercer derechos.

No redactar politica legal definitiva.
No prometer cumplimiento automatico.
No guardar secretos en DB.
No implementar solicitudes de titulares todavia.
No implementar exportacion/bloqueo/anonimizacion todavia.

## Backend

Opcion recomendada: extender `BusinessSettings` con un campo JSON estructurado, por ejemplo:

```text
privacySettings Json
```

Debe tener defaults seguros en seed.

Crear/actualizar DTOs para `GET/PATCH /business-settings`.

Reglas:

- `PATCH /business-settings` sigue siendo `ADMIN`.
- `GET /business-settings` puede mostrar configuracion de privacidad no secreta a usuarios autenticados.
- Validar email si viene.
- Validar strings con limites razonables.
- Validar arrays de finalidades/proveedores/canales con objetos estructurados.
- No aceptar claves arbitrarias peligrosas si el DTO puede cerrarse.
- Auditar `business_settings.privacy_updated` o accion equivalente sin guardar textos largos completos en metadata.

Si decides no agregar migracion y reutilizar JSON existente, explica por que. Si agregas migracion, mantenerla acotada.

## Frontend

Actualizar `/settings`:

- Agregar seccion o pestaña clara de privacidad.
- Campos editables solo para `ADMIN`.
- `STAFF` puede ver o ver bloqueado segun patron actual de Settings, pero no guardar.
- Mostrar aviso sobrio: `Texto sujeto a validacion legal`.
- No usar lenguaje que prometa cumplimiento legal automatico.
- Mantener responsive.

Campos sugeridos:

- Responsable de privacidad.
- Email de contacto.
- Version de politica.
- Fecha de ultima actualizacion.
- Finalidades activas.
- Proveedores externos.
- Canales de comunicacion.
- Conservacion/retencion general.
- Instrucciones para solicitudes.

## Auditoria y privacidad

No guardar en `SystemEvent.metadata`:

- textos completos de politica;
- proveedores completos si son largos;
- emails completos si no hace falta;
- payload completo del PATCH.

Metadata segura sugerida:

- `changedFields`;
- `hasPrivacyContactEmail`;
- `purposesCount`;
- `providersCount`;
- `channelsCount`.

## QA requerida

Backend:

- `GET /business-settings` devuelve `privacySettings` con defaults.
- `PATCH /business-settings` como `ADMIN` persiste privacidad.
- `PATCH /business-settings` como `STAFF` devuelve `403`.
- Email invalido devuelve `400`.
- Payload demasiado largo o invalido devuelve `400`.
- Auditoria registra cambio sin textos completos sensibles.

Frontend:

- `ADMIN` edita y guarda privacidad.
- Recarga y persiste.
- `STAFF` no puede editar/guardar.
- Responsive `390x760`.
- Consola sin errores.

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
- `docs/PRIVACY_DATA_CATALOG.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/DOMAIN_MODEL.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx` si agregas casos manuales.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_30_2_CONFIGURACION_PRIVACIDAD_NEGOCIO_HANDOFF.md
```

Formato:

```md
# Hito 30.2 - Configuracion de privacidad por negocio

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_2_CONFIGURACION_PRIVACIDAD_NEGOCIO_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
feat(privacy): add business privacy settings
```
