# Hito 27.3 - QA integral de permisos

## RAZONAMIENTO RECOMENDADO

ALTO.

Este hito valida seguridad y autorizacion. No debe agregar funcionalidades nuevas salvo correcciones pequenas de bugs detectados.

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
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/handoffs/HITO_27_1_BACKEND_REGISTRY_PERMISOS_HANDOFF.md`
- `docs/handoffs/HITO_27_2_EQUIPO_MATRIZ_PERMISOS_READONLY_HANDOFF.md`
- `backend/src/auth/`
- `backend/src/users/`
- `frontend/src/pages/UsersPage.tsx`
- `backend/scripts/regression-suite.ts`

## Objetivo

Validar integralmente que el sistema de roles/permisos actual sigue seguro:

- `ADMIN` conserva acciones administrativas.
- `STAFF` conserva acciones operativas permitidas.
- `STAFF` no accede a acciones sensibles.
- El registry canonico no contradice el comportamiento real.
- `GET /users/role-permissions` es read-only y solo `ADMIN`.
- La pantalla Equipo muestra matriz informativa sin editar permisos.
- La auditoria de rechazos y acciones sensibles sigue sin exponer secretos.

## Alcance

Este hito es QA.

No agregues roles nuevos.
No modifiques Prisma.
No crees migraciones.
No implementes editor de permisos.
No migres controladores desde `@Roles(...)` a permisos por accion.

Puedes corregir bugs acotados si una prueba demuestra una inconsistencia real.

## Casos a validar

### 1. Base automatizada

Ejecutar:

```powershell
npx.cmd prisma validate
npx.cmd prisma migrate status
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

### 2. Registry de permisos

Validar:

- `ADMIN` tiene permisos canonicos criticos.
- `STAFF` no tiene permisos administrativos.
- todo permiso asignado existe en `CANONICAL_PERMISSIONS`.
- la metadata de presentacion cubre todos los permisos canonicos.
- no hay permisos duplicados.

### 3. Endpoint read-only

Validar por HTTP:

- `GET /users/role-permissions` con `ADMIN`: `200`.
- `GET /users/role-permissions` con `STAFF`: `403 AUTH_ROLE_DENIED`.
- sin token: `401`.
- respuesta no tiene secretos, hashes, tokens, `.env`, `storageKey` ni datos personales innecesarios.
- endpoint no acepta mutacion ni payload relevante.

### 4. Endpoints sensibles

Validar al menos estos rechazos para `STAFF`:

- crear usuario;
- editar rol/estado de usuario;
- editar business settings;
- crear/editar definiciones de campos personalizados;
- ajustar inventario;
- abrir/cerrar caja;
- anular pago;
- borrar registros sensibles donde aplique.

Validar acciones operativas que `STAFF` si puede realizar:

- leer clientes/sujetos/reservas;
- crear o editar registros operativos permitidos;
- crear cotizacion;
- crear venta permitida;
- registrar pago permitido si reglas de caja lo permiten;
- gestionar atencion asignada.

### 5. UI Equipo

Validar en navegador:

- Login `ADMIN`.
- Abrir `/users`.
- Ver tarjetas `ADMIN` y `STAFF`.
- Ver matriz agrupada por modulo.
- Ver estados `Incluido` y `Restringido`.
- Confirmar que no existe boton para editar permisos.
- Responsive `390x760`.
- Consola sin errores.

Si es viable:

- Login `STAFF` y confirmar que no accede a `/users` o recibe bloqueo claro.

### 6. Auditoria

Revisar eventos de rechazo:

- `auth.role_denied` o equivalentes.
- metadata sin JWT plano, passwordHash, storageKey, tokens ni payload sensible.

## Excel QA

Actualizar `docs/VetLite_QA_Test_Cases.xlsx` si falta cobertura manual de permisos.

Si agregas casos, usa ids:

```text
H27.3-001
H27.3-002
...
```

Columnas esperadas:

- Modulo.
- Caso de uso.
- Precondiciones.
- Pasos.
- Resultado esperado.
- Resultado obtenido.
- Estado.
- Comentarios.

## Documentacion

Actualizar:

- `README.md`
- `docs/ROLE_PERMISSION_MODEL.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/SETUP_LOG.md`
- `docs/CHAT_HANDOFF.md`

Si no corriges codigo, documenta el cierre QA.

## Entrega obligatoria

No pegues un resumen largo en el chat principal.

Crea un handoff en:

```text
docs/handoffs/HITO_27_3_QA_PERMISOS_HANDOFF.md
```

Formato:

```md
# Hito 27.3 - QA integral de permisos

## Que hizo

## Archivos modificados

## Comandos ejecutados

## Resultados/pruebas

## Problemas o dudas

## Commit sugerido
```

En el chat principal responde solo:

```text
Handoff creado: docs/handoffs/HITO_27_3_QA_PERMISOS_HANDOFF.md

Resumen: <una frase corta>
```

## Commit sugerido

Si solo hubo QA/documentacion:

```text
test: validate role permissions model
```

Si hubo fix acotado:

```text
fix(auth): align role permission behavior
```
