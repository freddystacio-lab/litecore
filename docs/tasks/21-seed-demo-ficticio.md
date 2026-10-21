# 21 · Seed de demo con datos ficticios

- Estado: pendiente
- Fase: demo pública (paralela a la 19 y la 20)
- Ejecutor: free
- Depende de: 11
- Rama: feat/demo-seed
- SHA base: (lo completa el coordinador al asignarla)
- Asignada a:

## Objetivo
Una base nueva de la demo queda con datos creíbles e inventados que permiten recorrer R01–R12 de `docs/QA_MANUAL_ESTABILIZACION.md` sin crear nada a mano.

## Alcance
- Script nuevo `backend/prisma/seed-demo.ts` y su comando `npm run db:seed:demo`. No reemplaza el seed actual.
- **Idempotente:** se puede ejecutar dos veces sin duplicar.
- **Protegido:** se niega a correr si la base ya tiene datos que no son de la demo, o si no se pasa `--confirm-demo`.
- **Datos (todos ficticios, con emails `@example.test` y teléfonos de prueba):**
  - configuración del negocio "Veterinaria Demo";
  - un ADMIN y un STAFF demo, con claves tomadas de `DEMO_ADMIN_PASSWORD` y `DEMO_STAFF_PASSWORD` (nunca escritas en el código);
  - unos 8 tutores, 12 mascotas y servicios del catálogo;
  - citas de la semana en curso, una atención completada con su ficha y otra en curso;
  - recordatorios pendientes y vencidos;
  - productos con stock, uno bajo el mínimo, y sus movimientos;
  - una cotización en borrador y otra aceptada;
  - ventas confirmadas, una pendiente con abono, una caja cerrada con arqueo y ninguna caja abierta.
- Fechas relativas al día de ejecución, en la zona horaria del negocio, para que el Dashboard muestre actividad.
- Los datos respetan las restricciones de la base (CHECK de ventas, pagos y caja; exclusión de citas).

## Fuera de alcance (no tocar)
- Adjuntos binarios: si hacen falta, como mucho una imagen generada sin datos reales, y solo después de la tarjeta 19.
- El seed actual (`prisma/seed.ts`) y los datos de la base demo local.

## Criterios de aceptación
- [ ] Sobre una base vacía (por ejemplo una base temporal de `test:qa` o un contenedor local), el seed termina sin errores y una segunda ejecución no duplica.
- [ ] Con los datos sembrados, el recorrido R01–R12 se puede hacer sin crear registros previos.
- [ ] Ningún email, RUT o teléfono real; ninguna clave en el código.
- [ ] `npm run lint` y `npm run build` en verde.

## Pruebas requeridas
- Ejecución doble del seed sobre una base vacía local y conteos esperados por tabla, documentados en la entrega.

## Recursos exclusivos
- `backend/prisma/seed-demo.ts` y el script en `backend/package.json` (coordinar con el integrador por ser archivo compartido).

## Contexto
- `backend/prisma/seed.ts` (patrones existentes); informe `docs/handoffs/QA_MANUAL_RECORRIDO_INICIAL_2026_10_20.md`.

## Entrega (la completa el trabajador)
- SHA final:
- Archivos tocados:
- Comandos ejecutados y resultado:
- Riesgos, dudas y decisiones pendientes:
