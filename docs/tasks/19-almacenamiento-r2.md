# 19 · Almacenamiento de adjuntos y PDFs en Cloudflare R2

- Estado: pendiente
- Fase: demo pública (secuencial dentro de la demo)
- Ejecutor: codex-high (infraestructura y archivos de clientes)
- Depende de: 10
- Rama: feat/object-storage-r2
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
Adjuntos y PDFs se guardan en un almacenamiento externo compatible con S3 (Cloudflare R2) y sobreviven a que el backend de la demo se duerma o se reinicie. En desarrollo se puede seguir usando el disco local.

## Alcance
- Interfaz de almacenamiento (por ejemplo `backend/src/storage/`) con dos implementaciones: disco local (comportamiento actual de `uploads/`) y S3/R2. Se elige con `STORAGE_DRIVER=local|s3`.
- `attachments.service.ts`, que es el único servicio que hoy usa `fs`:
  - escritura, lectura (buffer y stream), borrado y validación de `storageKey` a través de la interfaz;
  - mantener la protección actual contra rutas fuera de la raíz.
- Variables nuevas en `backend/.env.example` (sin valores reales): `STORAGE_DRIVER`, `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`. Validación en `app.config.ts`: con `STORAGE_DRIVER=s3` todas son obligatorias.
- Claves de objeto con prefijo previsto para multiempresa (por ejemplo `default/attachments/…`), sin implementar organizaciones.
- Dependencia nueva (por ejemplo `@aws-sdk/client-s3`): **requiere aprobación del usuario** y evaluación con `tool-adoption-audit` antes de instalarla.

## Fuera de alcance (no tocar)
- Migrar archivos existentes de `uploads/` a R2 (la demo parte con datos nuevos).
- URLs firmadas públicas: los archivos se siguen sirviendo a través de la API con su control de permisos.
- Despliegue y cuentas (tarjeta 22).

## Criterios de aceptación
- [ ] Con `STORAGE_DRIVER=local`, `test:qa` en verde sin cambios de comportamiento.
- [ ] Con `STORAGE_DRIVER=s3`, contra un almacenamiento S3 de prueba local (por ejemplo MinIO en Docker, solo para pruebas y sin datos reales): subir, listar, descargar, cambiar imagen principal y borrar adjuntos; generar y descargar un PDF.
- [ ] Ninguna credencial en el repositorio ni en logs; errores del proveedor responden 502/503 sin detalles internos.
- [ ] `npm run lint` y `npm run build` en verde.

## Pruebas requeridas
- Regresión existente de adjuntos y documentos con el driver local.
- Pruebas del driver S3 contra el almacenamiento de prueba local, incluido el borrado y la ruta inválida.

## Recursos exclusivos
- `attachments.service.ts`, `backend/src/storage/`, `app.config.ts`, `backend/.env.example`, `package.json` y lockfile del backend (dependencia nueva).

## Contexto
- `docs/SAAS_ROADMAP.md` (sección "Demo — Demo pública gratuita", D4).
- Límites verificados: Render Free borra el disco local al dormirse; R2 tiene 10 GB gratis.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
