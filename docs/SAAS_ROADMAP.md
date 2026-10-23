# Roadmap hacia SaaS multi-rubro — LiteCore

Fecha: 2026-10-21. Plan hacia adelante; `docs/ROADMAP.md` es el historial de hitos ya realizados. Este documento ordena y amplía el backlog de `docs/MVP_FINAL_SCOPE_AND_BACKLOG.md` (sección 6) con lo necesario para operar como SaaS. Las decisiones duraderas de cada fase se registran en OpenSpec/ADR, no aquí.

**Objetivo de producto (decidido por el usuario, 2026-10-21):** LiteCore es un SaaS **multi-rubro**. Cada organización cliente usa un preset vertical (VetLite el primero; StockLite y Servicios anunciados en la landing) sobre el mismo núcleo. Todo el plan se ordena para no cerrar esa puerta: nada nuevo debe asumir que el cliente es una veterinaria.

## Punto de partida (verificado el 2026-10-20/21)

- MVP operable para **una** veterinaria en local: 31 tablas, integridad en base de datos (CHECK, triggers, exclusión de citas superpuestas), regresión 225/225 en `test:qa` y recorrido manual R01–R12 aprobado.
- Multi-rubro, hoy:
  - existe un solo preset, `VET` (`backend/src/presets/vet.preset.ts`, `frontend/src/config/presets.ts` con `id: 'VET'` fijo);
  - las etiquetas visibles salen del preset más las sobrescrituras de `BusinessSettings`;
  - hay unas 52 palabras de rubro escritas a mano en las páginas del frontend;
  - los modelos de Prisma siguen siendo `Tutor`, `Pet`, `Appointment` y `ClinicalRecord`, con campos veterinarios (`species`, `breed`, `sex`, `weightKg`);
  - los enums tienen pares legacy/LiteCore (`TUTOR`/`CUSTOMER`, `PET`/`SUBJECT`…).
- No es SaaS todavía:
  - no hay identificador de organización y `BusinessSettings` es una fila única;
  - las reglas únicas son globales;
  - el JWT vive en `localStorage`;
  - el límite de intentos de login está en memoria (`AuthRateLimitService` usa un `Map`);
  - adjuntos en disco local; sin CI, sin despliegue, sin respaldos programados, sin envío de mensajes.

## Orden y dependencias

```
F0 Orden ─► F1 Foco, deuda y base multi-rubro ─► F2 Multiempresa + preset por organización ─► F3 Producción ─► F5 Recordatorios ─► F6 Negocio SaaS ─► F7 Crecimiento
                  │                                     │
                  └─► Demo pública gratuita             └─► F4 Segunda vertical (StockLite) — puede avanzar en paralelo con F3
                      (después de la tarjeta 10)
```

Reglas:
- No abrir F5–F7 antes de cerrar F2.
- El renombre de modelos al vocabulario LiteCore y la multiempresa tocan todas las tablas: se diseñan juntos (spec en F1) y se migran juntos (F2), para no reescribir dos veces.
- La segunda vertical valida la arquitectura: si para StockLite hay que tocar el núcleo, se corrige el núcleo, no se crea una rama aparte.

## Fases

### F0 — Cierre de orden (en curso)

- **Objetivo:** proyecto ordenado y fácil de retomar.
- **Incluye:** tarjetas 05–09 de `docs/tasks/`.
- **Terminado cuando:** tablero 01–09 integrado; README entre 150 y 250 líneas; 0 enlaces rotos.
- **Tamaño:** S.

### F1 — Foco, deuda y base multi-rubro

- **Objetivo:** quitar ambigüedades del modelo y diseñar el multi-rubro antes de añadir `organizationId`.
- **Incluye** (tarjetas 10–18 de `docs/tasks/`):
  1. Terminar la migración de enums: los nombres LiteCore (`CUSTOMER`, `SUBJECT`, `BOOKING`, `SUBJECT_RECORD`) quedan como únicos y se quitan las opciones "(legacy)" de la interfaz.
  2. Retirar de `BusinessSettings` la bandera `paymentsModuleEnabled` (D2: pagos y caja quedan bajo Ventas) y `passwordResetEnabled`. 2FA y CAPTCHA se mantienen como "No disponible" hasta implementarlos (D8).
  3. Descuento real en cotizaciones y ventas (D9).
  4. Fecha del título de la ficha clínica al cerrar una atención, en la zona del negocio.
  5. Observaciones de UX del recorrido manual (selectores, caja, ventas, PDF).
  6. Auditoría de textos de rubro escritos a mano en el frontend.
  7. Spec OpenSpec multi-rubro: preset por organización, renombre de modelos y campos propios de cada rubro.
- **Terminado cuando:**
  - hay 0 valores legacy;
  - cada bandera visible tiene efecto real;
  - el descuento funciona con sus pruebas;
  - las observaciones de la QA están cerradas o descartadas con motivo;
  - la spec multi-rubro está aprobada.
- **Tamaño:** M–L.

### Demo — Demo pública gratuita (en paralelo con la F1, después de la tarjeta 10)

- **Objetivo:** una demo accesible por internet para mostrar el producto, sin costo, con **solo datos inventados**.
- **Stack (D4):** frontend estático en Cloudflare Pages; backend NestJS en Render Free; PostgreSQL en Neon Free; adjuntos y PDFs en Cloudflare R2.
- **Límites aceptados (verificados 2026-10-21):**
  - Render Free duerme tras 15 minutos sin tráfico, tarda cerca de 1 minuto en despertar y borra sus archivos locales;
  - Neon Free tiene 0,5 GB y unas 100 horas de cómputo al mes, y se suspende tras 5 minutos;
  - R2 tiene 10 GB gratis; Cloudflare puede pedir un medio de pago para activarlo;
  - sin respaldos útiles.
- **Incluye:**
  - almacenamiento de adjuntos y PDFs compatible con S3 (R2), detrás de una interfaz que mantenga el disco local como opción de desarrollo; es trabajo de la F3 adelantado;
  - variables de entorno por ambiente;
  - CORS y URL de API para el dominio de la demo;
  - seed demo con datos ficticios;
  - aviso visible de "entorno de demostración".
- **Fuera de alcance:** clientes reales, multiempresa y datos personales reales.
- **Terminado cuando:** la demo carga desde internet, permite el recorrido R01–R12 con datos ficticios y los adjuntos sobreviven a que el backend se duerma.
- **Requiere autorización:** crear cuentas o proyectos en Cloudflare, Render y Neon, y cada despliegue.

### F2 — Multiempresa + preset por organización (crítica)

- **Objetivo:** varias organizaciones, de distintos rubros, en la misma instalación, sin ver datos ajenos.
- **Modelo (D3, decidido):** base compartida con `organizationId` en cada tabla de negocio, más Row-Level Security de PostgreSQL; membresías usuario ↔ organización; selector de organización tras el login.
- **Incluye:**
  - modelos `Organization` (con su preset vertical) y membresía (usuario ↔ organización ↔ rol);
  - `BusinessSettings` por organización;
  - reglas únicas compuestas por organización;
  - políticas RLS;
  - adjuntos con prefijo por organización;
  - renombre de modelos y columnas según la spec de F1 (por ejemplo `Tutor` → `Customer`, `Pet` → `Subject`), con los campos veterinarios como atributos del preset o como campos personalizados;
  - etiquetas, módulos y navegación resueltos desde el preset de la organización;
  - migración de los datos demo a una organización VET inicial.
- **Terminado cuando:**
  - existe una suite de aislamiento entre organizaciones, que la base rechaza aunque falle el código;
  - una organización de un segundo preset de prueba funciona sin textos veterinarios;
  - `test:qa` en verde y ADR aprobado.
- **Tamaño:** L. **Ejecutor:** *codex-xhigh*.

### F3 — Plataforma de producción

- **Objetivo:** operar clientes reales con seguridad y recuperación.
- **Incluye:**
  - **Hosting y base de datos:** hosting de producción (D4, pendiente: presentar antes opciones con costos al usuario) y PostgreSQL administrado con restauración a un punto en el tiempo, **probada**.
  - **Almacenamiento:** externo para adjuntos y PDFs (R2 ya integrado en la demo; aquí se configura para producción).
  - **CI y ambientes:** CI con lint, build y `test:qa`; ambiente de staging.
  - **Observabilidad:** logs, métricas y alertas.
  - **Sesiones:** cookies `httpOnly` con renovación.
  - **Límite de intentos:** compartido entre instancias.
  - **Secretos y limpieza:** gestión de secretos; limpieza programada de tokens y logs.
  - **Trabajos programados:** ejecutor de jobs.
- **Terminado cuando:** se despliega `main` desde la CI, hay una restauración ensayada con su runbook y llega una alerta ante errores 5xx.
- **Tamaño:** L.

### F4 — Segunda vertical: StockLite (en paralelo con F3)

- **Objetivo:** demostrar el multi-rubro con un preset real distinto de veterinaria, tal como lo anuncia la landing.
- **Incluye:**
  - preset StockLite (etiquetas, módulos activos: productos, inventario, ventas, caja; sin fichas clínicas);
  - seed demo por rubro;
  - navegación y Dashboard según el preset;
  - pruebas de regresión por preset;
  - actualizar la landing de "en preparación" a "disponible" cuando esté listo.
- **Terminado cuando:** una organización StockLite completa su flujo (producto → stock → venta → pago → caja) sin una sola palabra veterinaria y sin cambios ad hoc en el núcleo.
- **Tamaño:** M.

### F5 — Recordatorios que salen de la app

- **Objetivo:** recordatorios por email para cualquier rubro (vacunas en VetLite, reposición o seguimiento en otros); WhatsApp en una etapa posterior (D5).
- **Incluye:** scheduler persistente, proveedor de email (D5: recomendado Resend), consentimiento y opt-out, plantillas por preset, registro de envíos y límites por organización. El diseño deja un canal "WhatsApp" previsto, sin implementarlo.
- **Terminado cuando:** un recordatorio vencido genera un único envío trazable, respeta el opt-out y los fallos se reintentan sin duplicar.
- **Tamaño:** M.

### F6 — Negocio SaaS

- **Objetivo:** que una organización elija su rubro, se registre, pruebe, pague y se vaya con sus datos.
- **Incluye:**
  - alta autoservicio **eligiendo rubro** (preset), con verificación de email, onboarding e invitación del equipo;
  - planes que activan módulos por organización;
  - período de prueba y cobro recurrente con suscripciones de Mercado Pago (D6);
  - términos, privacidad y acuerdo de tratamiento de datos;
  - exportación y baja por organización;
  - panel interno de administración con suplantación auditada.
- **Legal:** confirmar con un abogado las obligaciones de la Ley 21.719 y su fecha de vigencia.
- **Terminado cuando:** una organización nueva de cualquier preset completa alta → prueba → pago → uso → exportación → baja sin intervención manual.
- **Tamaño:** L.

### F7 — Crecimiento (según demanda)

- Importación desde Excel/CSV con plantillas por rubro.
- Agenda pública con confirmación.
- Boleta electrónica SII (D7).
- Inventario con lotes y vencimientos.
- 2FA TOTP para administradores (retoma D8).
- Tercer preset (Servicios).
- Reportes avanzados y PWA.

## Qué no hacer por ahora

- Un motor dinámico de entidades: los rubros se resuelven con presets, etiquetas, módulos y campos personalizados sobre un núcleo tipado.
- Automatizaciones que modifican datos, e IA sobre datos clínicos o personales.
- Reescribir el stack a Vite+/Void: NestJS + Prisma + PostgreSQL ya está probado (ADR 0001).
- Agregar módulos de negocio antes de cerrar F2.

## Decisiones

| ID | Decisión | Fase | Estado |
| --- | --- | --- | --- |
| D1 | Producto multi-rubro | Todas | **Decidido (2026-10-21):** multi-rubro sí o sí |
| D2 | Bandera del módulo "Pagos" | F1 | **Decidido:** eliminarla; pagos y caja quedan bajo Ventas |
| D3 | Modelo multiempresa | F2 | **Decidido (2026-10-21):** base compartida con `organizationId` en cada tabla + Row-Level Security obligatorio. Una cuenta (email único global) puede pertenecer a varias organizaciones mediante membresías con rol por organización. Acceso por la misma URL y selector de organización tras el login (subdominios, más adelante si hace falta). Sin bases dedicadas por ahora |
| D4 | Hosting y proveedor de base de datos | Demo / F3 | **Demo (decidido 2026-10-21):** gratis, con frontend en Cloudflare Pages, backend en Render Free y PostgreSQL en Neon Free; adjuntos en Cloudflare R2, adelantado de la F3. **Producción: pendiente**; el usuario pide opciones reales con costos antes de la F3 |
| D5 | Proveedor de WhatsApp y email | F5 | **Decidido (2026-10-21):** solo email primero (recomendado Resend; Amazon SES si crece el volumen); WhatsApp más adelante, cuando los clientes lo pidan |
| D6 | Proveedor de cobro recurrente | F6 | **Decidido (2026-10-21):** suscripciones de Mercado Pago Chile. Comisiones por confirmar con Mercado Pago; evaluar con `tool-adoption-audit` antes de integrar |
| D7 | Boleta electrónica SII | F7 | **Decidido (2026-10-21):** por ahora no. Solo comprobantes internos no tributarios; integrar un proveedor cuando las primeras organizaciones lo pidan |
| D8 | Columnas de 2FA y CAPTCHA | F1/F7 | **Decidido:** se mantienen como "No disponible" hasta implementar 2FA; se retira `passwordResetEnabled` |
| D9 | Descuento | F1 | **Decidido (2026-10-21):** descuento real en cotizaciones y ventas, monto fijo, solo ADMIN, tope = subtotal (tarjeta 12) |
| D10 | Renombre de modelos al vocabulario LiteCore | F1 (spec) / F2 (migración) | **Decidido (2026-10-23):** junto con la migración de la F2; alias de rutas antiguas solo durante la F2. Ver `openspec/changes/add-multi-vertical-presets/` y ADR 0004 |
