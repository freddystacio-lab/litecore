# Hito 30.6 - QA integral de privacidad

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito no debe abrir funcionalidades nuevas. Su objetivo es cerrar privacidad con pruebas, documentacion y riesgos claros.

## Workspace obligatorio

Usa este workspace:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

No trabajes en:

```text
C:\Users\jorge\OneDrive\Documentos\LitePage Flutter
```

Antes de trabajar, lee:

- `README.md`
- `docs/CHAT_HANDOFF.md`
- `docs/ROADMAP.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/PRIVACY_DATA_CATALOG.md`
- `docs/handoffs/HITO_30_0_DIAGNOSTICO_PRIVACIDAD_DATOS_PERSONALES_HANDOFF.md`
- `docs/handoffs/HITO_30_1_CATALOGO_FINALIDADES_DATOS_PERSONALES_HANDOFF.md`
- `docs/handoffs/HITO_30_2_CONFIGURACION_PRIVACIDAD_NEGOCIO_HANDOFF.md`
- `docs/handoffs/HITO_30_3A_BACKEND_SOLICITUDES_TITULARES_HANDOFF.md`
- `docs/handoffs/HITO_30_3B_FRONTEND_SOLICITUDES_TITULARES_HANDOFF.md`
- `docs/handoffs/HITO_30_4A_BACKEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md`
- `docs/handoffs/HITO_30_4B_FRONTEND_EXPORTACION_DATOS_PERSONALES_HANDOFF.md`
- `docs/handoffs/HITO_30_5A_BACKEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md`
- `docs/handoffs/HITO_30_5B_FRONTEND_BLOQUEO_ANONIMIZACION_MVP_HANDOFF.md`

## Objetivo

Cerrar QA del bloque de privacidad.

Validar que el sistema queda preparado tecnicamente para:

- catalogar finalidades;
- configurar informacion de privacidad del negocio;
- registrar solicitudes de titulares;
- exportar datos personales en JSON;
- bloquear operativamente el cliente;
- anonimizar el registro maestro actual del cliente;
- auditar sin filtrar secretos o PII completa.

No implementar nuevas features.
No cambiar Prisma salvo bug bloqueante.
No cambiar backend/frontend salvo fix acotado de bug real.
No agregar integraciones externas.

## Casos QA obligatorios

Backend/API:

- `GET /business-settings` incluye configuracion de privacidad.
- `PATCH /business-settings` actualiza privacidad solo con `ADMIN`.
- `POST /privacy-requests` crea solicitud con `customerId`.
- `GET /privacy-requests` y `GET /privacy-requests/:id` funcionan para `ADMIN`.
- `STAFF` recibe `403` en solicitudes de titulares.
- `GET /privacy-requests/:id/export` devuelve JSON versionado.
- Exportacion no contiene `passwordHash`, `tokenHash`, `jtiHash`, `storageKey`, JWT, base64 ni archivos binarios.
- Exportacion sin `customerId` devuelve error claro.
- `POST /privacy-requests/:id/block-customer` marca `BLOCKED`.
- `POST /privacy-requests/:id/anonymize-customer` marca `ANONYMIZED` y limpia datos actuales del cliente.
- Historicos de ventas, pagos, caja, cotizaciones, atenciones y auditoria no se borran.
- Auditoria de exportacion, bloqueo y anonimizacion contiene IDs/estados/conteos, no PII completa.

Frontend/UI:

- Pantalla `/settings` muestra/edita configuracion de privacidad.
- Pantalla `/privacy-requests` carga para `ADMIN`.
- `STAFF` no puede operar privacidad.
- Crear solicitud desde UI.
- Descargar exportacion JSON desde UI o por fallback fetch si descarga nativa no es automatizable.
- Ejecutar bloqueo y anonimizacion desde UI si el navegador lo permite.
- Si el navegador integrado falla con confirmaciones, validar por API real y documentar.
- Responsive `390x760` al menos para `/privacy-requests`.
- Consola sin errores relevantes.

Documentacion:

- `README.md`, `ROADMAP`, `SECURITY_CHECKLIST`, `PRIVACY_DATA_PROTECTION_MODEL` y `SETUP_LOG` deben quedar alineados.
- `docs/VetLite_QA_Test_Cases.xlsx` debe incluir o actualizar casos relevantes de Hito 30.

## Busquedas de seguridad

Ejecutar busquedas para detectar fugas obvias:

```powershell
rg -n "passwordHash|tokenHash|jtiHash|storageKey|JWT|base64" README.md docs backend/src frontend/src
rg -n "cumple la ley|dato eliminado legalmente|supresion garantizada|cumplimiento automatico" README.md docs backend/src frontend/src
```

Si aparecen en prompts historicos como restricciones, documentarlo. Si aparecen en codigo funcional/respuestas/docs de producto, corregir o justificar.

## Verificaciones obligatorias

Prisma:

```powershell
npx.cmd prisma validate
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

No ejecutar commit.

## Criterio de cierre del Hito 30

El Hito 30 puede cerrarse si:

- suites obligatorias pasan;
- no hay fuga evidente de secretos;
- acciones sensibles requieren `ADMIN`;
- exportacion funciona y esta auditada;
- bloqueo/anonimizacion funcionan y preservan historicos;
- documentacion explica limites y validacion legal pendiente;
- no quedan bugs bloqueantes.

Si hay deuda no bloqueante, documentarla como backlog:

- enforcement transversal de clientes bloqueados;
- revision legal formal;
- exportaciones Excel/PDF;
- portal publico de solicitudes;
- notificaciones/email;
- clasificacion de campos personalizados por sensibilidad;
- anonimizacion mas profunda por preset/rubro.

## Documentacion

Actualizar:

- `README.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/PRIVACY_DATA_CATALOG.md` si corresponde
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_30_6_QA_INTEGRAL_PRIVACIDAD_HANDOFF.md
```

Formato:

```md
# Hito 30.6 - QA integral de privacidad

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_6_QA_INTEGRAL_PRIVACIDAD_HANDOFF.md

Resumen: <una frase corta>
```

