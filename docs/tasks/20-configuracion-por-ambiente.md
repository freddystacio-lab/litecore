# 20 · Configuración por ambiente para la demo

- Estado: pendiente
- Fase: demo pública (secuencial dentro de la demo)
- Ejecutor: codex-high (configuración y seguridad)
- Depende de: 19
- Rama: feat/demo-environment-config
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
El mismo código corre en desarrollo local y en la demo pública (Render + Neon + Cloudflare Pages) cambiando solo variables de entorno, con valores seguros por defecto en la demo.

## Alcance
- `.node-version` ya existe en la raíz (Node 22, alineado con `@types/node` y la landing; `test:qa` verde con Node 22.23.4 el 2026-10-21). Confirmar que Render lo respeta.
- Backend:
  - conexión a Neon: `DATABASE_URL` con pooling para la app y una URL directa para migraciones (`directUrl` en el `datasource` de Prisma), documentadas en `.env.example`;
  - la demo corre con `APP_ENV=production`, `AUTH_ENABLED=1`, `RATE_LIMIT_ENABLED=1`, `SWAGGER_ENABLED=0` y `JWT_SECRET` obligatorio; añadir un indicador `DEMO_MODE=1` que la API exponga en `/health` o en la configuración pública;
  - `CORS_ORIGINS` con el dominio de Cloudflare Pages;
  - el comando de inicio en Render aplica `prisma migrate deploy` antes de arrancar.
- Frontend:
  - `VITE_API_BASE_URL` apuntando a la API de Render;
  - aviso visible y permanente "Entorno de demostración: datos ficticios" cuando `DEMO_MODE` esté activo;
  - un mensaje amable mientras el backend despierta (hasta ~1 minuto), en vez de un error.
- Documentación: `docs/DEMO_DEPLOY.md` con las variables de cada servicio (sin valores secretos) y el orden de despliegue.
- Opcional: `render.yaml` (blueprint) si simplifica el despliegue, sin secretos.

## Fuera de alcance (no tocar)
- Crear cuentas o desplegar (tarjeta 22).
- Hosting de producción (D4 de producción pendiente).

## Criterios de aceptación
- [ ] Con las variables de la demo, el backend no arranca si falta `JWT_SECRET`, `DATABASE_URL` o las variables de almacenamiento S3.
- [ ] En local todo sigue funcionando igual (`test:qa` en verde).
- [ ] El aviso de demo aparece en escritorio y en 375 px sin tapar contenido; la espera de arranque se muestra bien.
- [ ] Ningún secreto en el repositorio; `.env*` reales ignorados.
- [ ] Frontend y backend: lint y build en verde.

## Pruebas requeridas
- `config-safety-check` ampliado con el perfil de demo (variables obligatorias y valores seguros).
- Revisión en navegador del aviso de demo.

## Recursos exclusivos
- `.node-version`, `backend/prisma/schema.prisma` (solo `datasource`), `app.config.ts`, `backend/.env.example`, `frontend/.env.example`, `frontend/src/api/client.ts`, el layout del frontend, `docs/DEMO_DEPLOY.md`.

## Contexto
- `docs/SAAS_ROADMAP.md` (Demo, D4). `backend/src/config/app.config.ts` ya valida combinaciones peligrosas en producción.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
