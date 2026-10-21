# 22 · Despliegue de la demo pública

- Estado: pendiente (requiere autorización y acciones del usuario)
- Fase: demo pública (cierre)
- Ejecutor: codex-high
- Depende de: 19, 20, 21
- Rama: no aplica (despliegue desde `main` integrado)
- SHA base: (el commit de `main` que se despliega)
- Asignada a:

## Objetivo
La demo queda publicada en internet (Cloudflare Pages + Render Free + Neon Free + R2) con datos ficticios y verificada de punta a punta.

## Alcance
- **Pasos que hace el usuario** (el agente no crea cuentas ni maneja credenciales):
  1. Crear o usar sus cuentas de Cloudflare, Render y Neon.
  2. Crear el bucket R2 y su token de acceso.
  3. Cargar los secretos en el panel de cada servicio: `DATABASE_URL`, la URL directa, `JWT_SECRET`, las variables S3/R2 y las claves de los usuarios demo.
  4. Autorizar cada despliegue.
- **Pasos que hace el agente**, guiado por `docs/DEMO_DEPLOY.md` (tarjeta 20):
  - revisar la configuración;
  - aplicar las migraciones en Neon (`prisma migrate deploy`);
  - ejecutar `db:seed:demo --confirm-demo`;
  - compilar el frontend con la URL de la API;
  - configurar CORS;
  - verificar.
- Registrar URL pública, SHA desplegado y fecha en `docs/SESSION_HANDOFF.md`.

## Fuera de alcance (no tocar)
- Dominio propio y hosting de producción.
- Datos reales de clientes.
- Monitoreo y alertas (F3).

## Criterios de aceptación
- [ ] La demo carga desde la URL pública en escritorio y en móvil, con el aviso "Entorno de demostración".
- [ ] El login con el ADMIN demo funciona.
- [ ] El recorrido R01–R12 funciona con los datos sembrados.
- [ ] Un adjunto subido sigue disponible después de que el backend se duerma y despierte (más de 15 minutos sin tráfico).
- [ ] La consola del navegador no muestra errores ni solicitudes fallidas inesperadas.
- [ ] No hay secretos en el repositorio, en los logs ni en el handoff.

## Pruebas requeridas
- Recorrido manual en la demo publicada (escritorio y 375 px) con informe breve en `docs/handoffs/`.
- Prueba de que el adjunto sobrevive al reposo del backend.

## Recursos exclusivos
- Proyectos de la demo en Cloudflare, Render y Neon (cuentas del usuario).

## Contexto
- `docs/SAAS_ROADMAP.md` (Demo, D4).
- Límites aceptados:
  - el backend se duerme a los 15 minutos y tarda cerca de 1 minuto en despertar;
  - Neon Free tiene 0,5 GB y unas 100 horas de cómputo al mes;
  - no hay respaldos útiles.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
