# Hito 30.1 - Catalogo tecnico de finalidades de datos personales

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito transforma el diagnostico de privacidad en una matriz tecnica operable por entidad/campo. Hay que ser preciso, prudente y no inventar conclusiones legales definitivas.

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
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/GUIA_PRIVACIDAD_DATOS_LITECORE.docx`
- `backend/prisma/schema.prisma`
- `backend/src/users/`
- `backend/src/tutors/`
- `backend/src/pets/`
- `backend/src/work-sessions/`
- `backend/src/clinical-records/`
- `backend/src/sales/`
- `backend/src/payments/`
- `backend/src/cash-sessions/`
- `backend/src/custom-fields/`
- `backend/src/attachments/`
- `backend/src/documents/`

## Objetivo

Crear un catalogo tecnico de datos personales para LiteCore/VetLite.

El catalogo debe responder por cada entidad/campo relevante:

- que dato es;
- si es personal directo, indirecto, sensible/potencialmente sensible, financiero/comercial, operacional o secreto tecnico;
- finalidad tecnica del tratamiento;
- origen del dato;
- obligatoriedad;
- roles que lo ven;
- si se puede exportar;
- estrategia de retencion;
- estrategia de bloqueo/anonimizacion;
- riesgos;
- notas de validacion legal.

No implementar backend/frontend funcional.
No modificar Prisma.
No crear migraciones.
No cambiar permisos.
No tocar `.env`.

## Entregables

Crear:

```text
docs/PRIVACY_DATA_CATALOG.md
```

El documento debe incluir:

1. Criterios de clasificacion.
2. Tabla por entidad/campo.
3. Reglas de obligatoriedad/minimizacion.
4. Reglas para exportacion futura.
5. Reglas para bloqueo/anonimizacion futura.
6. Campos que requieren validacion legal.
7. Campos que deben quedar fuera de logs/reportes/exportaciones normales.
8. Checklist para nuevas features.

Actualizar tambien el Excel:

```text
docs/VetLite_QA_Test_Cases.xlsx
```

Agregar bloque u hoja:

```text
Hito 30 Privacidad
```

Casos manuales minimos:

- revisar que datos personales no aparezcan en logs;
- revisar que secretos tecnicos no aparezcan en API/frontend;
- revisar que campos personalizados tengan clasificacion futura;
- revisar exportacion futura por titular;
- revisar bloqueo/anonimizacion futura;
- revisar que adjuntos/documentos no expongan `storageKey`;
- revisar que reportes/dashboard no expongan datos sensibles.

## Campos/entidades minimas a cubrir

Cubrir al menos:

- `User`
- `PasswordResetToken`
- `AuthRevokedToken`
- `Tutor` / `Customer`
- `Pet` / `Subject`
- `Appointment` / `Booking`
- `WorkSession`
- `WorkSessionService`
- `WorkSessionProduct`
- `ClinicalRecord` / `SubjectRecord`
- `Reminder`
- `Quote`
- `QuoteItem`
- `Sale`
- `SaleItem`
- `Payment`
- `CashSession`
- `CashMovement`
- `Product`
- `Supplier`
- `InventoryMovement`
- `CustomFieldDefinition`
- `CustomFieldValue`
- `Attachment`
- `DocumentTemplate`
- `GeneratedDocument`
- `SystemEvent`
- `ActivityLog`
- `Notification`
- `BusinessSettings`

No necesitas listar absolutamente cada campo si se vuelve inmanejable, pero si debes cubrir todos los campos con riesgo o datos personales.

## Criterio de privacidad

Usa criterios tecnicos, no promesas legales:

- `requiere validacion legal` para bases de tratamiento, plazos, supresion, bloqueo, retencion contable/clinica y texto de politica.
- `no exportar normalmente` para secretos tecnicos como hashes/tokens/storage keys.
- `exportar con permiso especial` para datos personales de titular.
- `no incluir en auditoria` para notas, diagnostico, tratamiento, snapshots completos, documentos y valores completos de campos personalizados.
- `anonimizar o bloquear` para identidad visible en historicos cuando proceda.

## Documentacion a actualizar

Actualizar:

- `README.md`
- `docs/PRIVACY_DATA_PROTECTION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Verificaciones obligatorias

Como no hay codigo funcional:

```powershell
rg --files docs
rg -n "PRIVACY_DATA_CATALOG|privacy|privacidad|datos personales|requiere validacion legal|passwordHash|storageKey|snapshot|CustomFieldValue|SystemEvent|ActivityLog" README.md docs backend/prisma backend/src frontend/src
git diff --check
git status --short
```

No ejecutar tests largos salvo que toques codigo funcional, cosa que este hito no deberia hacer.

## Entrega obligatoria

No pegues resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_30_1_CATALOGO_FINALIDADES_DATOS_PERSONALES_HANDOFF.md
```

Formato:

```md
# Hito 30.1 - Catalogo tecnico de finalidades de datos personales

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_30_1_CATALOGO_FINALIDADES_DATOS_PERSONALES_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
docs: add personal data purpose catalog
```
