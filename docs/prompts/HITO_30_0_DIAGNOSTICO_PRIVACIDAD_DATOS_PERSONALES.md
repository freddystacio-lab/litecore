# Hito 30.0 - Diagnostico tecnico de privacidad y datos personales

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito cruza dominio, seguridad, auditoria, permisos, exportaciones y retencion. No es asesoria legal definitiva; es preparacion tecnica con privacidad desde el diseno.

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
- `docs/DOMAIN_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `backend/prisma/schema.prisma`
- `backend/src/auth/`
- `backend/src/users/`
- `backend/src/system-events/`
- `backend/src/activity-logs/`
- `backend/src/attachments/`
- `backend/src/documents/`
- `frontend/src/pages/UsersPage.tsx`

## Contexto legal-tecnico

El usuario quiere preparar LiteCore/VetLite para buenas practicas de proteccion de datos personales en Chile, considerando especialmente la Ley N° 21.719.

No inventes obligaciones legales si no estas seguro.
Marca como `requiere validacion legal` todo lo que dependa de interpretacion juridica.

Fuentes de referencia sugeridas:

- Biblioteca del Congreso Nacional, Ley 21.719:
  `https://www.bcn.cl/leychile/navegar?idNorma=1209272`
- Guia practica de Gobierno Digital:
  `https://wikiguias.digital.gob.cl/datos-personales/guia-practica-implementacion-nueva-ley-datos-personales`

Si usas informacion legal especifica, verifica fuentes oficiales o institucionales y cita en la documentacion.

## Objetivo

Crear un diagnostico tecnico y plan MVP de privacidad para LiteCore.

No implementar backend/frontend funcional en este hito.
No modificar Prisma.
No crear migraciones.
No cambiar permisos existentes.
No tocar `.env`.

## Entregable principal

Crear:

```text
docs/PRIVACY_DATA_PROTECTION_MODEL.md
```

Debe incluir:

1. Inventario de datos personales.
2. Clasificacion por entidad/modelo.
3. Riesgos actuales.
4. Cambios recomendados MVP.
5. Mejoras futuras.
6. Mapa de pantallas/endpoints que tratan datos personales.
7. Estrategia de minimizacion.
8. Estrategia de auditoria.
9. Estrategia de derechos de titulares.
10. Estrategia de bloqueo, eliminacion logica, anonimimizacion y retencion.
11. Proveedores externos e integraciones.
12. Politica de privacidad configurable por negocio.
13. Criterios de QA y seguridad.

## Inventario minimo a revisar

Revisar si tratan datos personales:

- Usuarios internos (`User`): nombre, email, rol, estado, login.
- Clientes/tutores/customer alias (`Tutor`/`Customer`): nombre, telefono, email, direccion.
- Sujetos/mascotas (`Pet`/`Subject`): puede contener datos personales indirectos si se vincula a cliente.
- Citas/bookings.
- Atenciones/work sessions.
- Fichas clinicas/subject records.
- Ventas, pagos, caja.
- Cotizaciones.
- Productos/proveedores.
- Adjuntos.
- Documentos generados.
- Campos personalizados.
- Auditoria tecnica (`SystemEvent`).
- Historial visible (`ActivityLog`).
- Notificaciones.
- Reportes/dashboard.

Clasificar campos por nivel:

- dato personal directo;
- dato personal indirecto;
- dato operacional no personal;
- dato sensible o potencialmente sensible;
- secreto tecnico;
- dato financiero/comercial.

## Riesgos a evaluar

Evaluar, al menos:

- logs con datos personales de mas;
- metadata excesiva en auditoria;
- campos personalizados usados para guardar datos sensibles sin control;
- adjuntos con documentos personales;
- documentos PDF generados con snapshots;
- exportaciones futuras;
- permisos `STAFF` demasiado amplios;
- falta de retencion/anonimizacion;
- borrado fisico que rompa historial contable/operativo;
- reportes que agregan datos sensibles;
- integraciones futuras con correo, WhatsApp, pagos, IA o analytics.

## Plan MVP esperado

Proponer hitos posteriores pequenos, por ejemplo:

- `30.1`: catalogo tecnico de finalidades/base/origen por entidad.
- `30.2`: privacy settings por negocio.
- `30.3`: solicitud de derechos de titulares.
- `30.4`: exportacion JSON/CSV de datos de persona.
- `30.5`: bloqueo/anonimizacion controlada.
- `30.6`: registro de incidentes de seguridad.
- `30.7`: QA privacidad y seguridad.

Puedes ajustar nombres si encuentras una mejor division.

## Documentacion a actualizar

Actualizar:

- `README.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/DOMAIN_MODEL.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`

Actualizar `docs/VetLite_QA_Test_Cases.xlsx` solo si agregas casos manuales concretos. Para este hito documental no es obligatorio.

## Verificaciones obligatorias

Como no hay codigo funcional, ejecutar:

```powershell
rg --files docs
rg -n "personal|privacidad|privacy|datos personales|passwordHash|metadata|storageKey|snapshot|SystemEvent|ActivityLog|Attachment|CustomField" README.md docs backend/prisma backend/src frontend/src
git diff --check
git status --short
```

No ejecutar tests largos salvo que hayas tocado codigo funcional, cosa que este hito no deberia hacer.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_30_0_DIAGNOSTICO_PRIVACIDAD_DATOS_PERSONALES_HANDOFF.md
```

Formato:

```md
# Hito 30.0 - Diagnostico tecnico de privacidad y datos personales

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_0_DIAGNOSTICO_PRIVACIDAD_DATOS_PERSONALES_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
docs: add privacy and data protection diagnosis
```
