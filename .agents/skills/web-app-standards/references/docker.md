# Docker local mantenible

## Antes de cambiar Compose

- Inspecciona `docker compose config`, servicios existentes, puertos escuchando, nombres, redes, volumenes y healthchecks.
- No asumas que un contenedor parado puede eliminarse ni que un volumen es descartable.
- Si existe una colision de puerto, informa el proceso/servicio y parametriza el puerto. No lo cambies silenciosamente.

## Imagenes y reproducibilidad

- No uses `latest`. Fija una version compatible; usa digest cuando el riesgo o la reproducibilidad lo justifiquen.
- Revisa identidad, procedencia, plataforma y notas de la imagen antes de introducirla o actualizarla.
- Mantén lockfiles y builds reproducibles. No instales herramientas globales dentro de la imagen sin version.

## Datos y secretos

- Conserva volumenes nombrados para datos persistentes. Un entorno efimero debe declararlo expresamente.
- No incluyas secretos en Dockerfile, Compose, argumentos de build, imagenes o repositorio. Usa variables/secret stores adecuados al entorno.
- Separa valores de desarrollo de configuracion productiva y no publiques puertos innecesarios.

## Salud y operacion

- Define healthchecks que prueben disponibilidad real y usa dependencias por salud solo cuando eviten una carrera concreta.
- Configura reinicio, shutdown y logs de forma proporcional; evita loops infinitos y logs con datos sensibles.
- Antes de entregar, ejecuta `docker compose config`, levanta solo servicios necesarios, verifica `docker compose ps` y revisa logs de error.
- No ejecutes `down -v`, prune ni eliminaciones masivas sin autorizacion explicita y targets verificados.
