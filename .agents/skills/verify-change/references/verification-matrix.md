# Matriz de verificacion

Selecciona todas las filas afectadas. Ejecuta primero la comprobacion mas barata y detente si falla.

| Superficie | Minimo | Ampliar cuando |
| --- | --- | --- |
| Documentacion o ADR | enlaces, rutas y coherencia con fuentes de verdad | cambia un contrato o comando operativo |
| Frontend TypeScript | `npm.cmd run lint`, luego `npm.cmd run build` en `frontend/` | cambia navegacion, permisos, formularios o responsive |
| Backend TypeScript | `npm.cmd run lint`, luego `npm.cmd run build` en `backend/` | cambia API, auth, privacidad, pagos o persistencia |
| Prisma | `npx.cmd prisma validate` y revision de migracion | requiere migracion; solo un propietario puede aplicarla |
| API funcional | prueba focalizada y contrato HTTP | cambia reglas transaccionales o seguridad; considerar `test:regression` |
| Integracion amplia | verificaciones de ambos paquetes | antes de integrar un cambio transversal; considerar `test:qa` aislado |
| UI observable | Playwright Chromium, viewport desktop y `390x760` | cambia un flujo critico; revisar consola, errores y overflow |

## Playwright

Cuando exista configuracion, usa el servidor definido por el proyecto. No codifiques credenciales reales en tests; leelas del entorno o usa datos demo locales documentados. Configura Chromium solamente en el piloto, ejecución headless por defecto, traza en el primer reintento y captura solo ante fallo.

## Resultado

- `PASS`: comando ejecutado y condicion comprobada.
- `FAIL`: fallo reproducible; incluye la primera causa util.
- `SKIP`: no ejecutado; explica dependencia o autorizacion faltante.
- `N/A`: superficie no afectada.
