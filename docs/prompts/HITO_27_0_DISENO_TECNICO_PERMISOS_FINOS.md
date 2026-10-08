# Hito 27.0 - Diseno tecnico de usuarios, roles y permisos finos

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito toca seguridad, modelo de negocio, UX, presets LiteCore y compatibilidad con lo ya construido. No implementes codigo todavia. El objetivo es disenar bien antes de migrar o cambiar permisos reales.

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
- `docs/LITECORE_STRATEGY.md`
- `docs/LITECORE_MIGRATION_PLAN.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/DOMAIN_MODEL.md`
- `backend/prisma/schema.prisma`
- `backend/src/auth/`
- `backend/src/users/`
- `frontend/src/pages/UsersPage.tsx`
- `frontend/src/config/navigation-registry.ts`

## Contexto

Hoy el sistema tiene una base funcional con:

- Auth JWT.
- Roles iniciales `ADMIN` y `STAFF`.
- Guards globales.
- Hardening para no dejar el sistema sin ADMIN activo.
- Pantalla Equipo.
- Permisos por rol en usuarios, CRUDs, ventas, pagos, caja diaria, atenciones, inventario, cotizaciones y documentos.

Pero LiteCore necesita evolucionar hacia permisos mas finos y reutilizables para muchos rubros:

- veterinaria;
- minimarket;
- peluqueria/barberia;
- tatuajes;
- dentista;
- servicios profesionales;
- tiendas pequenas.

## Objetivo

Disenar una estrategia tecnica para permisos finos sin romper lo actual.

Queremos poder responder preguntas como:

- Que puede hacer un administrador?
- Que puede hacer un vendedor/cajero?
- Que puede hacer una persona de bodega?
- Que puede hacer un profesional que atiende?
- Que puede ver un contador?
- Que puede configurar el dueno del negocio?
- Que acciones requieren auditoria especial?
- Como se adaptan estos roles a cada preset sin cambiar codigo duro?

## Alcance

Este hito es documental y de arquitectura.

No modifiques Prisma.
No crees migraciones.
No cambies backend funcional.
No cambies frontend funcional.
No instales dependencias.
No ejecutes servidores salvo que sea estrictamente necesario para inspeccion.

Puedes actualizar documentacion y Excel QA.

## Analisis requerido

### 1. Estado actual

Identifica:

- Roles actuales.
- Guards/decoradores actuales.
- Endpoints protegidos por `ADMIN`.
- Endpoints protegidos por `ADMIN/STAFF`.
- Acciones sensibles ya auditadas.
- Lugares donde el frontend solo bloquea visualmente pero el backend tambien debe proteger.

### 2. Modelo objetivo reusable

Propone un modelo incremental para LiteCore:

- Mantener `ADMIN` y `STAFF` como compatibilidad inicial.
- Agregar una capa futura de permisos por accion, por ejemplo:
  - `customers.read`
  - `customers.write`
  - `subjects.read`
  - `bookings.manage`
  - `inventory.manage`
  - `inventory.adjust`
  - `sales.create`
  - `sales.confirm`
  - `payments.create`
  - `payments.void`
  - `cash.open`
  - `cash.close`
  - `cash.movement`
  - `quotes.manage`
  - `documents.generate`
  - `users.manage`
  - `settings.manage`
  - `reports.view`
  - `exports.personal_data`

No tienes que usar exactamente estos nombres; define una convencion clara.

### 3. Roles base sugeridos

Propone roles base genericos para LiteCore, por ejemplo:

- `OWNER`
- `ADMIN`
- `MANAGER`
- `STAFF`
- `PROFESSIONAL`
- `SALES`
- `CASHIER`
- `WAREHOUSE`
- `ACCOUNTANT`
- `READ_ONLY`

Analiza cuales deberian existir en MVP y cuales dejar para futuro.

Importante: evita sobreingenieria. Si conviene mantener solo `ADMIN/STAFF` y preparar permisos sin exponerlos aun, dilo claramente.

### 4. Presets por rubro

Propone matriz de roles por preset:

- `VET`
- `RETAIL`
- `SERVICES`
- `BEAUTY`
- `DENTAL`
- `TATTOO`

Ejemplo: en `VET`, `PROFESSIONAL` podria ser veterinario; en `BEAUTY`, estilista; en `TATTOO`, tatuador; en `DENTAL`, dentista.

La idea es que el usuario final vea nombres adaptados, pero el backend mantenga permisos genericos.

### 5. Matriz de permisos por modulo

Crear una matriz documental para:

- Clientes/Customers.
- Sujetos/Subjects.
- Reservas/Bookings.
- Registros/SubjectRecords.
- Atenciones/WorkSessions.
- Servicios.
- Productos/Inventario.
- Cotizaciones.
- Ventas.
- Pagos.
- Caja diaria.
- Documentos/PDF.
- Adjuntos.
- Campos personalizados.
- Configuracion.
- Usuarios.
- Reportes/exportaciones futuras.

### 6. Auditoria y privacidad

Indica que acciones deben registrar `SystemEvent` o `ActivityLog`, especialmente:

- cambios de rol/permisos;
- activacion/desactivacion de usuario;
- exportacion de datos;
- anulacion de pago;
- cierre de caja;
- ajuste de inventario;
- cambios de configuracion;
- cambios en campos personalizados;
- acceso a reportes sensibles.

No guardar secretos ni datos sensibles completos en metadata.

### 7. Plan incremental

Propone hitos siguientes:

- Hito 27.1: backend base de permisos finos o hardening incremental.
- Hito 27.2: frontend de roles/permisos o mejoras pantalla Equipo.
- Hito 27.3: QA de permisos.

Incluye que NO deberia hacerse todavia si es demasiado grande.

## Documentos a crear o actualizar

Crea:

- `docs/ROLE_PERMISSION_MODEL.md`

Actualiza si corresponde:

- `README.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/DOMAIN_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/LITECORE_STRATEGY.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx` solo si agregas casos manuales utiles.

## Verificaciones

Ejecuta al menos:

```powershell
rg --files docs
rg -n "ADMIN|STAFF|RolesGuard|@Roles|JwtAuthGuard|AUTH_ROLE_DENIED|users.manage|cash.close|inventory.adjust|exports.personal_data" README.md docs backend/src frontend/src
git diff --check
git status --short
```

No ejecutes suites largas salvo que modifiques codigo, cosa que este hito no deberia requerir.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_27_0_DISENO_TECNICO_PERMISOS_FINOS_HANDOFF.md
```

Formato del handoff:

```md
# Hito 27.0 - Diseno tecnico de usuarios, roles y permisos finos

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_27_0_DISENO_TECNICO_PERMISOS_FINOS_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

```text
docs: design fine grained roles and permissions
```
