# 0001. Use NestJS, Prisma and PostgreSQL for the backend

## Status

Accepted

## Date

2026-05-29

## Context

VetLite necesita una base tecnica que permita aprender stack moderno, construir una API mantenible y crecer desde un MVP hacia una demo profesional. El sistema gestiona datos relacionales: usuarios, tutores, mascotas, servicios, citas, fichas clinicas y recordatorios.

El proyecto tambien debe ser entendible para portafolio laboral. Por eso importa que la arquitectura tenga contratos claros, migraciones, documentacion API y una forma local reproducible de ejecutar la base de datos.

## Decision

Usaremos:

- NestJS para estructurar la API en modulos, controladores y servicios.
- Prisma como cliente tipado y herramienta de migraciones.
- PostgreSQL como base de datos relacional.
- Docker Compose para levantar PostgreSQL y Adminer en desarrollo local.
- Swagger/OpenAPI para documentar endpoints.

## Opciones consideradas

| Opcion | Ventajas | Motivos para no elegirla ahora |
| --- | --- | --- |
| Express/Fastify directo | Menos estructura inicial, muy flexible. | Requiere definir mas convenciones propias desde el inicio. |
| NestJS | Modulos, inyeccion de dependencias, testing y Swagger integrables. | Mas conceptos al comienzo, pero utiles para aprendizaje profesional. |
| TypeORM | ORM conocido en Node.js. | Prisma ofrece mejor experiencia tipada y migraciones simples para este proyecto. |
| SQLite | Muy simple para prototipos. | El dominio apunta a datos relacionales persistentes y entorno mas cercano a produccion. |
| PostgreSQL | Robusto, ampliamente usado, buen soporte en Prisma y Docker. | Requiere contenedor o instalacion local, aceptable para el objetivo del proyecto. |

## Consecuencias positivas

- La API queda organizada desde temprano.
- El modelo de datos se expresa en un schema legible.
- Las migraciones permiten evolucionar la base con historial.
- PostgreSQL acerca el proyecto a un escenario laboral real.
- Swagger facilita pruebas, documentacion y futura integracion frontend.
- Docker Compose hace reproducible el entorno local.

## Consecuencias negativas o costos

- NestJS agrega curva de aprendizaje.
- Prisma requiere generar cliente despues de cambios de schema.
- PostgreSQL local necesita Docker funcionando.
- Se deben cuidar migraciones, seeds y variables de entorno.
- El proyecto debe evitar sobredisenar modulos antes del CRUD real.

## Reglas derivadas

- Nuevas entidades deben partir desde `backend/prisma/schema.prisma`.
- Cambios de estructura deben pasar por migraciones Prisma.
- Endpoints publicos deben aparecer en Swagger/OpenAPI.
- La logica de negocio no debe quedar mezclada directamente en controladores.
- Las decisiones arquitectonicas relevantes deben registrarse como ADRs.

## Referencias

- ADR: https://adr.github.io/
- NestJS: https://nestjs.com/
- Prisma: https://www.prisma.io/
- PostgreSQL: https://www.postgresql.org/

