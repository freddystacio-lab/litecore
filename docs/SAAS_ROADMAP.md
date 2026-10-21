# Roadmap hacia SaaS — VetLite sobre LiteCore

Fecha: 2026-10-21. Plan hacia adelante; `docs/ROADMAP.md` es el historial de hitos ya realizados. Este documento ordena y amplía el backlog de `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md` (sección 6) con lo necesario para operar como SaaS. Las decisiones duraderas de cada fase se registran en OpenSpec/ADR, no aquí.

## Punto de partida (verificado el 2026-10-20/21)

- MVP operable para **una** veterinaria en local: 31 tablas, integridad en base de datos (CHECK, triggers, exclusión de citas superpuestas), regresión 225/225 en `test:qa` y recorrido manual R01–R12 aprobado.
- No es SaaS todavía:
  - no hay identificador de organización en ninguna tabla y `BusinessSettings` es una fila única;
  - las reglas únicas son globales (`Service.name`, `Tutor.email`, una caja abierta, números de venta y cotización);
  - el JWT vive en `localStorage`;
  - el límite de intentos de login está en memoria (`AuthRateLimitService` usa un `Map`);
  - adjuntos en disco local; sin CI, sin despliegue, sin respaldos programados, sin envío de mensajes.

## Orden y dependencias

```
F0 Cierre de orden ─► F1 Foco y deuda ─► F2 Multiempresa ─► F3 Plataforma de producción ─► F4 Recordatorios ─► F5 Negocio SaaS ─► F6 Crecimiento
                                              (crítica)          (puede solaparse con F2 al final)
```

Regla: no abrir F4–F6 antes de cerrar F2. Cada módulo nuevo antes de la multiempresa encarece esa migración.

## Fases

### F0 — Cierre de orden (en curso)

- **Objetivo:** proyecto ordenado y fácil de retomar por cualquier agente.
- **Incluye:** tarjetas 05–09 de `docs/tasks/` (retiro de la copia original, `PROJECT_CONTEXT.md`, README corto, archivo de hitos, `AGENTS.md` para WSL).
- **Terminado cuando:** tablero 01–09 integrado; README entre 150 y 250 líneas; 0 enlaces rotos.
- **Tamaño:** S. **Ejecutor:** mixto, según cada tarjeta.

### F1 — Foco y deuda que encarece la multiempresa

- **Objetivo:** quitar ambigüedades del modelo antes de añadir `organizationId`.
- **Incluye:**
  1. Terminar la migración de enums LiteCore: aplicar el backfill, retirar los valores legacy (`TUTOR`, `PET`, `APPOINTMENT`, `CLINICAL_RECORD`) y las opciones "(legacy)" de la interfaz. *codex-xhigh* (esquema).
  2. Banderas que no se aplican: decidir el comportamiento del módulo "Pagos" (hoy apagado, pero los pagos funcionan) y retirar las columnas de 2FA, CAPTCHA y `passwordResetEnabled` mientras no existan. *codex-high*.
  3. Fecha del cierre de atenciones en la zona del negocio (`work-sessions.service.ts`). *free*.
  4. Observaciones de UX del recorrido manual:
     - selectores preseleccionados con el primer registro;
     - ID crudo y "Efectivo esperado $0" en la caja;
     - decimales en CLP;
     - "DRAFT" y "UNIT" en el PDF;
     - venta confirmada sin diálogo;
     - texto obsoleto de "caja en un hito posterior".

     *free*.
  5. "Descuento MVP": implementarlo o quitarlo del PDF y de la interfaz. *free*.
  6. Posicionamiento: la landing vende solo VetLite (sin "StockLite en preparación"). **Decisión del usuario.**
- **Terminado cuando:** 0 valores legacy en la base y en la interfaz; cada bandera visible tiene efecto real; observaciones de la QA cerradas o descartadas con motivo.
- **Tamaño:** M.

### F2 — Multiempresa (crítica)

- **Objetivo:** que varias veterinarias usen la misma instalación sin ver datos ajenas.
- **Recomendación:** base compartida con `organizationId` en cada tabla de negocio, más Row-Level Security de PostgreSQL como segunda barrera. **Decisión del usuario** frente a la alternativa de una base por cliente.
- **Incluye:**
  - modelos `Organization` y membresía (usuario ↔ organización ↔ rol);
  - `BusinessSettings` por organización;
  - reglas únicas compuestas por organización (servicios, email de tutor, números, una caja abierta por organización);
  - políticas RLS y contexto de organización en cada request;
  - adjuntos con prefijo por organización;
  - migración de los datos demo a una organización inicial.
- **Terminado cuando:**
  - existe una suite de aislamiento: un usuario de la organización A no puede leer ni escribir datos de B por ninguna ruta, y la base lo rechaza aunque falle el código;
  - `test:qa` en verde;
  - hay un ADR aprobado.
- **Tamaño:** L. **Ejecutor:** *codex-xhigh*, con spec OpenSpec previa.

### F3 — Plataforma de producción

- **Objetivo:** poder operar clientes reales con seguridad y recuperación.
- **Incluye:**
  - **Hosting:** elegirlo (**decisión del usuario**); PostgreSQL administrado con respaldo y restauración a un punto en el tiempo, con la restauración **probada**.
  - **Almacenamiento:** externo para adjuntos y PDFs.
  - **CI y ambientes:** CI con lint, build y `test:qa`; ambiente de staging.
  - **Observabilidad:** logs centralizados, métricas y alertas.
  - **Sesiones:** cookies `httpOnly` con renovación.
  - **Límite de intentos:** compartido entre instancias, en PostgreSQL o Redis.
  - **Secretos y limpieza:** gestión de secretos; limpieza programada de tokens, logs y auditoría técnica.
  - **Trabajos programados:** un ejecutor de jobs, que también se usará en F4.
- **Terminado cuando:**
  - se puede desplegar `main` a staging y producción desde la CI;
  - hay una restauración ensayada y documentada en un runbook;
  - se recibe una alerta ante errores 5xx.
- **Tamaño:** L. **Ejecutor:** *codex-high*; la autenticación y los secretos, *codex-xhigh*.

### F4 — Recordatorios que salen de la app (valor central)

- **Objetivo:** cumplir la promesa "menos dependencia de WhatsApp".
- **Incluye:**
  - scheduler persistente para recordatorios y citas;
  - proveedor de email y de WhatsApp (**decisión del usuario**: proveedor y costo por mensaje);
  - consentimiento y opt-out por titular;
  - plantillas y registro de cada envío y su estado;
  - límites por organización.
- **Terminado cuando:** un recordatorio vencido genera un único envío con trazabilidad, respeta el opt-out y los fallos se reintentan sin duplicar.
- **Tamaño:** M.

### F5 — Negocio SaaS

- **Objetivo:** que una veterinaria se registre, pruebe, pague y se vaya con sus datos.
- **Incluye:**
  - alta autoservicio con verificación de email, onboarding e invitación del equipo;
  - planes que activan módulos por organización (las banderas actuales pasan a ser derechos del plan);
  - período de prueba y cobro recurrente con un proveedor que funcione en Chile (evaluar con `tool-adoption-audit`);
  - términos, política de privacidad y acuerdo de tratamiento de datos;
  - exportación y baja por organización;
  - panel interno de administración (clientes, uso, soporte con suplantación auditada).
- **Legal:** confirmar con un abogado las obligaciones de la Ley 21.719 de protección de datos personales y su fecha de vigencia.
- **Terminado cuando:** una organización nueva completa alta → prueba → pago → uso → exportación → baja sin intervención manual.
- **Tamaño:** L.

### F6 — Crecimiento (según demanda)

- Importación desde Excel/CSV de tutores, mascotas y vacunas (clave para que una clínica migre en un día).
- Agenda pública para que los dueños reserven, con confirmación.
- Boleta electrónica SII mediante un proveedor (**decisión comercial**: integrar o excluir explícitamente).
- Inventario con lotes y vencimientos (vacunas y fármacos).
- 2FA TOTP para administradores, reportes avanzados, PWA o móvil.
- Segunda vertical (StockLite u otra) solo con demanda real; recién entonces retomar la generalización de LiteCore.

## Qué no hacer por ahora

- Nuevos rubros, motor dinámico de presets o automatizaciones que modifican datos.
- IA o analítica sobre datos clínicos.
- Reescribir el stack a Vite+/Void: NestJS + Prisma + PostgreSQL ya está probado (ADR 0001).
- Agregar módulos de negocio antes de cerrar F2.

## Decisiones pendientes del usuario

| ID | Decisión | Fase | Recomendación |
| --- | --- | --- | --- |
| D1 | Vender solo VetLite y congelar multi-rubro | F1 | Sí |
| D2 | Comportamiento del módulo "Pagos" | F1 | Que la bandera bloquee los pagos, o eliminarla |
| D3 | Modelo multiempresa | F2 | Base compartida + `organizationId` + RLS |
| D4 | Hosting y proveedor de base de datos | F3 | Evaluar 2–3 opciones por costo, respaldos y región |
| D5 | Proveedor de WhatsApp y email | F4 | Evaluar costo por mensaje y aprobación de plantillas |
| D6 | Proveedor de cobro recurrente | F5 | Evaluar con `tool-adoption-audit` |
| D7 | Boleta electrónica SII | F6 | Decidir según las primeras clínicas interesadas |
