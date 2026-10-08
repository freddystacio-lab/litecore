# Manual Testing Guide

## Para que sirve

Esta guia es para probar VetLite con tus propias manos, entendiendo que comando ejecutas, que deberias ver y que significa cada resultado.

La idea no es memorizar todo. La idea es saber donde mirar si algo se cae.

## Regla de seguridad personal

Mientras estes aprendiendo, no ejecutes comandos Git destructivos sin revisarlos antes.

Comandos que requieren cuidado:

```powershell
git reset --hard
git clean -fdx
git checkout -- .
git restore .
npx prisma migrate reset
npx prisma db push --force-reset
docker compose down -v
docker system prune --volumes
npm audit fix --force
```

Antes de un cambio riesgoso, mirar:

```powershell
git status --short
git diff
git diff --cached
```

Si quieres guardar una copia temporal de cambios antes de experimentar:

```powershell
git stash push -u -m "backup before risky test"
```

## Ruta del proyecto

Abrir esta carpeta en VS Code:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te
```

Backend:

```text
C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te\backend
```

## Archivos que conviene mirar

- `README.md`: comandos principales.
- `docs/ROADMAP.md`: hitos y estado del proyecto.
- `docs/SECURITY_CHECKLIST.md`: seguridad completada y pendiente.
- `backend/src/auth/`: login, roles, reset, logout y rate limit.
- `backend/src/tutors/`: CRUD de tutores.
- `backend/src/pets/`: CRUD de mascotas.
- `backend/src/appointments/`: CRUD de citas.
- `backend/prisma/schema.prisma`: modelos de base de datos.

## Preparar una prueba local

Entrar al backend:

```powershell
cd C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te\backend
```

Verificar TypeScript:

```powershell
npm.cmd run lint
```

Compilar:

```powershell
npm.cmd run build
```

Probar conexion a PostgreSQL:

```powershell
npm.cmd run db:check
```

Crear datos demo con una password local temporal:

```powershell
$env:DEMO_ADMIN_PASSWORD="TuClaveLocal123!"
npm.cmd run db:seed
Remove-Item Env:DEMO_ADMIN_PASSWORD
```

Esta password no queda escrita en `.env`; solo se usa para generar el hash del admin demo.

## Ejecutar la revision automatizada completa

Desde `backend/`:

```powershell
npm.cmd run test:qa
```

Este comando revisa TypeScript, PostgreSQL, Prisma, lint/build del frontend, 46 contratos funcionales y 5 reglas de configuracion segura. La suite usa datos QA unicos y los elimina al terminar.

Un resultado correcto termina con:

```text
46 passed, 0 failed
5 passed, 0 failed
```

El reporte JSON tecnico queda en `backend/test-results/latest-regression.json`; la carpeta esta ignorada por Git.

Para ejecutar y comentar pruebas con tus propias manos, abrir:

```text
docs/VetLite_QA_Test_Cases.xlsx
```

La hoja `Casos Manuales` contiene pasos, resultado esperado, estado, comentarios y evidencia. La hoja `Riesgos y Pendientes` distingue fallos actuales de mejoras necesarias antes de produccion.

## Levantar la API

Modo protegido:

```powershell
$env:AUTH_ENABLED="1"
$env:RATE_LIMIT_ENABLED="1"
npm.cmd run start:prod
```

Modo demo local:

```powershell
$env:AUTH_ENABLED="0"
$env:RATE_LIMIT_ENABLED="0"
npm.cmd run start:prod
```

Abrir Swagger:

```text
http://localhost:3000/api/docs
```

## Respuestas esperadas

Exito:

```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "...",
    "path": "...",
    "method": "...",
    "requestId": "..."
  }
}
```

Error:

```json
{
  "success": false,
  "error": {
    "code": "...",
    "message": "..."
  },
  "meta": {
    "timestamp": "...",
    "path": "...",
    "method": "...",
    "requestId": "..."
  }
}
```

## Pruebas manuales recomendadas

### Health

Objetivo: comprobar que la API esta viva.

```text
GET /health
```

Esperado:

```text
200
```

### Ruta protegida sin token

Objetivo: comprobar que Auth esta activo.

```text
GET /tutors
```

Esperado con `AUTH_ENABLED=1`:

```text
401 AUTH_TOKEN_REQUIRED
```

### Login

Objetivo: obtener un JWT.

```text
POST /auth/login
```

Body:

```json
{
  "email": "admin@vetlite.local",
  "password": "TuClaveLocal123!"
}
```

Esperado:

```text
200
accessToken presente
tokenType Bearer
user.role ADMIN
```

### Ruta protegida con token

Objetivo: comprobar que el token sirve.

```text
GET /tutors
Authorization: Bearer <accessToken>
```

Esperado:

```text
200
```

### Roles

Objetivo: comprobar que borrar requiere `ADMIN`.

Con usuario `ADMIN`, un `DELETE` sensible debe llegar a la logica normal del endpoint.

Con usuario `STAFF`, un `DELETE` sensible debe responder:

```text
403 AUTH_ROLE_DENIED
```

### Reset de password

Objetivo: cambiar password sin guardar password plano.

1. Pedir reset:

```text
POST /auth/password-reset/request
```

Body:

```json
{
  "email": "admin@vetlite.local"
}
```

En desarrollo/test puede venir `devResetToken`.

2. Confirmar reset:

```text
POST /auth/password-reset/confirm
```

Body:

```json
{
  "token": "<devResetToken>",
  "newPassword": "NuevaClaveLocal123!"
}
```

Esperado:

```text
200
```

Luego:

- Login con password antigua debe fallar.
- Login con password nueva debe funcionar.
- Reusar el mismo token debe fallar.

### Logout

Objetivo: invalidar el JWT actual.

```text
POST /auth/logout
Authorization: Bearer <accessToken>
```

Esperado:

```text
200
```

Luego usar el mismo token en una ruta protegida:

```text
401 AUTH_TOKEN_REVOKED
```

### Rate limit

Objetivo: comprobar proteccion anti abuso.

Repetir login fallido con el mismo email:

```text
POST /auth/login
```

Esperado:

```text
intentos 1-5: 401 AUTH_INVALID_CREDENTIALS
intento 6: 429 RATE_LIMIT_EXCEEDED
header Retry-After presente
```

## Que mirar en la base de datos

En Adminer:

```text
http://localhost:8080
```

Tablas importantes:

- `User`: debe tener `passwordHash`, no `password`.
- `PasswordResetToken`: debe tener `tokenHash`, no `token`.
- `AuthRevokedToken`: debe tener `jtiHash`, no JWT plano.
- `SystemEvent`: debe mostrar eventos de seguridad sin passwords ni tokens.

## Como saber si algo esta mal

Senales comunes:

- `401 AUTH_TOKEN_REQUIRED`: falta token.
- `401 AUTH_INVALID_CREDENTIALS`: email/password incorrectos.
- `401 AUTH_INVALID_TOKEN`: token invalido o expirado.
- `401 AUTH_TOKEN_REVOKED`: token ya usado despues de logout.
- `403 AUTH_ROLE_DENIED`: usuario logueado, pero sin permiso.
- `409 ...`: conflicto de datos o relacion protegida.
- `429 RATE_LIMIT_EXCEEDED`: demasiados intentos.
- `500 INTERNAL_SERVER_ERROR`: revisar logs y `SystemEvent`.

## Cierre de una prueba

Al terminar:

1. Apagar la API.
2. Confirmar que el puerto quedo libre:

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
```

Si no muestra nada, el puerto esta libre.

3. Mirar estado Git:

```powershell
git status --short
```

No hacer commit hasta revisar que archivos cambiaron y elegir un mensaje claro.
