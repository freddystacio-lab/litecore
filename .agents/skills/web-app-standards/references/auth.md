# Autenticacion y autorizacion

## Limite de confianza

- El backend decide autenticacion, autorizacion, roles y acceso a datos. Ocultar botones o proteger rutas frontend mejora UX, pero no es un control de seguridad suficiente.
- Reutiliza el JWT, guards, registry de permisos, rate limit, revocacion y auditoria existentes. No introduzcas un segundo sistema de sesion sin una decision aprobada.
- Trata email, tokens, reset tokens, hashes y metadata de seguridad como sensibles. No los copies a logs, errores, analytics, URLs ni handoffs.

## Flujos que deben quedar completos

- Login: validacion local util, error generico ante credenciales invalidas, rate limit visible y estado de API no disponible.
- Sesion: carga inicial estable, expiracion clara, logout local incluso si la API rechaza un token vencido y redireccion sin bucles.
- Recuperacion: respuesta que no permita enumerar cuentas, token de un uso, expiracion y confirmacion segura.
- Permisos: `401` para ausencia/invalidez de autenticacion, `403` para falta de permiso, controles backend y representacion frontend coherente.

## Implementacion

- Usa DTOs y esquemas cerrados; rechaza campos desconocidos en superficies sensibles.
- Valida el destino de redireccion tras login; no aceptes URLs externas o rutas ambiguas sin allowlist.
- Mantén secretos fuera del repositorio. Los `.env.example` contienen nombres y valores de desarrollo no sensibles.
- No declares cumplimiento legal o de OWASP solo por seguir esta checklist.

## Verificacion minima

- Caso feliz y al menos un fallo para login, sesion expirada y permisos.
- Prueba acceso directo a rutas protegidas, no solo navegacion por menus.
- Comprueba que respuestas, logs, eventos y UI no exponen `passwordHash`, tokens, `storageKey` ni metadata sensible.
- Ejecuta las verificaciones backend/frontend definidas en `AGENTS.md` y amplia Playwright cuando cambie UX de autenticacion.
