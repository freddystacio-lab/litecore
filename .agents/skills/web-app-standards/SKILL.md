---
name: web-app-standards
description: Disenar o revisar interfaces web, flujos de autenticacion y entornos Docker de VetLite/LiteCore con criterios de producto mantenibles. Usar al crear o cambiar paginas, estilos, login/sesion/permisos, Dockerfile o Compose. No usar para cambios backend o documentales sin impacto en esas superficies.
---

# Web app standards

Aplica solo la referencia correspondiente; no cargues las tres por defecto:

- Para UI, layout, componentes, responsive o una interfaz que parece generica/"hecha por IA", lee [references/human-ui.md](references/human-ui.md).
- Para login, sesion, recuperacion, permisos o rutas protegidas, lee [references/auth.md](references/auth.md) y las secciones pertinentes de `docs/SECURITY_CHECKLIST.md`.
- Para Dockerfile, Compose, contenedores, puertos, volumenes o healthchecks, lee [references/docker.md](references/docker.md) y el archivo de infraestructura que se modificara.

## Principios compartidos

- Empieza por los patrones y fuentes de verdad existentes; no reemplaces una arquitectura funcional por una plantilla generica.
- Distingue requisito, preferencia visual, hipotesis y recomendacion.
- No agregues servicios, dependencias, imagenes remotas ni secretos sin autorizacion.
- Valida el comportamiento observable. Para UI usa `verify-change` y Playwright; para auth valida tambien controles backend; para Docker valida configuracion y salud del servicio.
- Si una decision cambia comportamiento, seguridad o varias capas, crea o actualiza el cambio OpenSpec antes de implementarla.
