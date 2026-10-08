# Hito 26.10 - Diseño tecnico de Caja diaria

**RAZONAMIENTO RECOMENDADO: MEDIO**

## Instruccion corta

Lee este archivo completo y diseña tecnicamente el modulo de caja diaria antes
de implementar Prisma/backend/frontend.

Este hito es documental: no codear funcionalidad, no crear migraciones, no tocar
backend/frontend salvo documentacion y QA Excel.

## Workspace obligatorio

`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te`

No usar como raiz:

`C:\Users\jorge\OneDrive\Documentos`

Ni:

`C:\Users\jorge\OneDrive\Documentos\LitePage Flutter`

Antes de hacer cualquier cosa:

```powershell
Get-Location
Test-Path docs/CHAT_HANDOFF.md
Test-Path docs/SALES_PAYMENTS_CASH_MODEL.md
Test-Path backend/prisma/schema.prisma
```

Si `Get-Location` no apunta al workspace obligatorio, cambia primero a esa ruta.
No hagas busquedas amplias por todo `C:\Users\jorge`.

## Lectura minima requerida

- `docs/CHAT_HANDOFF.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/DOMAIN_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/ROADMAP.md`
- `docs/SECURITY_CHECKLIST.md`
- `backend/prisma/schema.prisma`
- `backend/src/payments/payments.service.ts`
- `backend/src/sales/sales.service.ts`

## Contexto actual

Ya existe:

- ventas backend/frontend;
- pagos backend/frontend;
- pagos internos con metodos `CASH`, `CARD`, `BANK_TRANSFER`, `OTHER`;
- pagos no mueven inventario;
- caja diaria no existe.

Ahora necesitamos diseñar caja diaria para:

- abrir caja;
- asociar pagos recibidos durante una jornada;
- registrar movimientos administrativos;
- cerrar caja con conteo real;
- calcular diferencia;
- auditar apertura/cierre/anulaciones.

## Objetivo

Crear un documento tecnico claro para implementar caja diaria en hitos
posteriores sin sobreingenieria.

Archivo sugerido:

```text
docs/CASH_REGISTER_MODEL.md
```

## Preguntas que debe responder el diseño

### Conceptos

Definir:

- `CashSession` / Caja diaria o turno de caja.
- `CashMovement` / Movimiento administrativo de caja.
- relacion con `Payment`.
- usuario que abre.
- usuario que cierra.
- monto inicial.
- monto contado al cierre.
- monto esperado.
- diferencia.
- estado.

### Estados de caja

Proponer estados:

- `OPEN`
- `CLOSED`
- `CANCELLED` si aplica o descartar.

Definir reglas:

- solo una caja abierta por negocio/local en MVP;
- o una caja abierta por usuario;
- justificar decision MVP.

### Pagos y caja

Definir si:

- todos los pagos se asocian a caja;
- solo pagos `CASH` se asocian a caja;
- pagos no efectivo quedan visibles en resumen pero no afectan efectivo contado.

Recomendacion esperada:

- pagos `CASH` afectan efectivo esperado;
- `CARD`, `BANK_TRANSFER`, `OTHER` se reportan pero no alteran efectivo fisico;
- si no hay caja abierta, decidir si bloquear pago en efectivo o permitirlo como
  pago sin caja.

Proponer decision MVP y razon.

### Movimientos administrativos

Definir tipos:

- ingreso manual;
- retiro manual;
- gasto menor;
- correccion administrativa.

Campos:

- monto;
- tipo;
- motivo;
- observacion;
- usuario;
- fecha;
- anulacion logica.

### Cierre

Definir calculo:

- efectivo inicial;
- pagos efectivo activos;
- movimientos administrativos activos;
- efectivo esperado;
- efectivo contado;
- diferencia.

Reglas:

- cierre terminal;
- no editar caja cerrada;
- pagos anulados despues del cierre: definir si se bloquea o si queda como
  ajuste futuro.

### Seguridad

Definir permisos:

- `ADMIN` puede abrir/cerrar/anular movimientos.
- `STAFF` puede registrar pagos solo si caja abierta y segun permisos actuales.
- caja/cierre probablemente ADMIN o rol futuro `CASHIER`.

No implementar nuevo rol todavia salvo que el diseño lo recomiende muy fuerte.

### Auditoria

Definir eventos:

- `cash_session.opened`
- `cash_session.closed`
- `cash_movement.created`
- `cash_movement.voided`
- `payment.linked_to_cash_session` si aplica.

Metadata segura: IDs, montos, metodo, estado, diferencia, flags; sin notas
completas si pueden contener datos sensibles.

### Endpoints futuros

Proponer endpoints:

```text
GET /cash-sessions/current
GET /cash-sessions
GET /cash-sessions/:id
POST /cash-sessions/open
POST /cash-sessions/:id/close
POST /cash-sessions/:id/movements
POST /cash-movements/:id/void
GET /cash-sessions/:id/report
```

### Pantallas futuras

Proponer pantallas:

- Caja actual;
- abrir caja;
- cierre de caja;
- historial de cajas;
- reporte de caja.

### Dashboard

Definir alertas o KPIs:

- caja abierta;
- caja no cerrada del dia anterior;
- diferencia de caja;
- ventas/pagos del dia;
- efectivo esperado;
- pagos por metodo.

## Comparacion y criterio practico

Contrastar brevemente con sistemas POS/gestion pequenos:

- apertura con fondo inicial;
- entradas/retiros;
- cierre con conteo real;
- diferencia visible;
- historial inmutable.

No hace falta navegar internet en este hito salvo que tengas duda concreta; si
navegas, usa fuentes primarias o documentacion de producto confiable y resume
sin copiar.

## QA Excel

Actualizar:

- `docs/VetLite_QA_Test_Cases.xlsx`

Agregar casos H26.10 de diseño/criterio para caja:

- abrir caja;
- registrar pago efectivo;
- registrar pago transferencia;
- movimiento administrativo;
- cerrar con diferencia cero;
- cerrar con diferencia;
- bloquear doble caja abierta;
- bloquear edicion de caja cerrada;
- auditoria segura.

## Documentacion a actualizar

- `docs/CASH_REGISTER_MODEL.md` nuevo.
- `README.md`
- `docs/ROADMAP.md`
- `docs/DOMAIN_MODEL.md`
- `docs/OPERATIONAL_ARCHITECTURE.md`
- `docs/SALES_PAYMENTS_CASH_MODEL.md`
- `docs/REUSABLE_SYSTEMS.md`
- `docs/SECURITY_CHECKLIST.md`
- `docs/CHAT_HANDOFF.md`
- `docs/SETUP_LOG.md`
- `docs/VetLite_QA_Test_Cases.xlsx`

## Verificaciones obligatorias

Como es documental:

```powershell
rg --files docs
rg -n "CashSession|CashMovement|cash_session|cash_movement|Payment|Sale" docs backend/prisma backend/src frontend/src
git diff --check
git status --short
```

Si editas Excel, verificar estructura de la hoja actualizada. Si puedes render,
hazlo; si no, documenta validacion estructural.

## Reglas estrictas

- No modificar Prisma.
- No crear migraciones.
- No modificar backend funcional.
- No modificar frontend funcional.
- No instalar dependencias.
- No tocar `.env`.
- No hacer commit.
- No hacer busquedas amplias fuera del workspace obligatorio.

## Criterios de exito

- Documento `docs/CASH_REGISTER_MODEL.md` creado.
- Modelo futuro de caja queda claro y acotado.
- Se separa caja diaria de pagos y ventas.
- Se documentan reglas MVP.
- QA Excel actualizado.
- Handoff creado.

## Formato de respuesta obligatorio

Al terminar:

1. Crear el handoff en esta ruta:

```text
docs/handoffs/HITO_26_10_DISENO_TECNICO_CAJA_DIARIA_HANDOFF.md
```

2. El handoff debe usar este formato:

```md
# Hito 26.10 - Diseño tecnico de Caja diaria

## Que hizo
- ...

## Archivos modificados
- ...

## Comandos ejecutados
- ...

## Resultados/pruebas
- ...

## Problemas o dudas
- ...

## Commit sugerido
`docs: design cash register model`
```

3. Responder al usuario solo con:

```md
Handoff creado:
`docs/handoffs/HITO_26_10_DISENO_TECNICO_CAJA_DIARIA_HANDOFF.md`

Resumen: una o dos lineas maximo.
```
