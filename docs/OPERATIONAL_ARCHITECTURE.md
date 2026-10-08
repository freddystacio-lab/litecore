# Operational Architecture

## Purpose

This document separates two ideas that must not be confused:

- A technical platform provides reusable foundations such as Auth, audit,
  configuration, files, custom fields and error handling.
- An operational product helps a business complete daily work from beginning
  to end.

VetLite already has a strong technical platform and several useful records.
The next phase must connect those records through real workflows.

Since Hito 26.2, this operational architecture is framed as LiteCore: the
reusable core for multiple Lite presets. VetLite remains the first vertical
preset (`VET`) and keeps veterinary labels in the UI. The strategic contract
is in `docs/LITECORE_STRATEGY.md`.

Since Hito 26.3, the executable migration contract is in
`docs/LITECORE_MIGRATION_PLAN.md`. Operationally, the migration must preserve
current VetLite workflows while internal names move toward Customer, Subject,
Booking and SubjectRecord.

## Honest current state

| Area | Current state |
| --- | --- |
| Technical foundation | Strong and tested |
| Business records | Tutors, pets, appointments, services, clinical records and reminders exist |
| Reusable systems | Auth, roles, settings, custom fields, attachments, documents, activity and audit exist |
| Daily operational workflows | Partial |
| Commercial workflows | Quotes MVP implemented with non-tax PDF; sales backend base, internal payment backend and cash register backend MVP implemented |
| Inventory and payments | Products, inventory, sales, internal payments and backend cash sessions implemented; cash frontend remains pending |
| Production operation | Backups, deploy, monitoring and legal work remain pending |

The current application is not merely a prototype, but it is not yet a
complete commercial veterinary operation system.

## Product layers

### 1. Platform foundation

Reusable in every Lite product:

- Auth and account recovery.
- Roles and future fine-grained permissions.
- Business settings and module flags.
- Audit, technical events and visible activity.
- Attachments and generated documents.
- Custom fields.
- Standard API errors and application recovery states.
- Typed navigation registry.

### 2. Master data

Records that feed daily work:

- Customer or responsible person. VetLite currently uses `Tutor`.
- Subject, patient or managed asset. VetLite currently uses `Pet`.
- Service catalog. VetLite currently uses `Service`.
- Product catalog and stock. Backend base implemented with products,
  categories, suppliers and stock movements.
- Users and professionals. Partially represented by `User`.

### 3. Operational workflows

Actions performed during daily work:

- Booking or appointment. VetLite uses `Appointment`.
- Work session. Database foundation, start/list/detail API, performed-service
  management, controlled cancellation and clinical-closure integrity
  implemented, including the explicit completion endpoint that creates or
  associates the principal clinical record; workspace remains future work.
  VetLite will display it as Consulta or Atencion. `WorkSession` is a LiteCore
  core concept, not a veterinary-only module.
- Quote or proposal. MVP implemented with quick and standard creation modes.
- Sale backend base. Internal payments exist; cash register remains future.
- Follow-up and reminders. VetLite uses `Reminder`.

### 4. Control and administration

- Dashboard and reports.
- Configuration.
- Module administration.
- Labels and branding.
- Custom fields.
- Document templates.
- Users and permissions.
- Audit and support tools.

## Generic operational concepts

The platform should reuse patterns without pretending every business has the
same workflow.

| Generic concept | VetLite | Tattoo / salon | Technical service | Retail |
| --- | --- | --- | --- | --- |
| Customer | Tutor | Client | Client | Customer |
| Subject or asset | Pet | Person/profile | Device/vehicle | Optional |
| Booking | Appointment | Session booking | Visit booking | Usually unused |
| Work session | Consultation | Session/service | Work order | Usually unused |
| Quote | Estimate | Proposal | Estimate | Optional |
| Sale | Internal charge | Charge | Charge | Direct sale |
| History record | Clinical record | Session notes | Technical report | Sale history |

A retail flow may go directly to Sale. It must not be forced through a
consultation. A veterinary flow normally connects Appointment, WorkSession,
ClinicalRecord, Quote, Consumption and Follow-up.

## Central operational entity: WorkSession

Internal reusable name: `WorkSession`.

The database foundation and backend API now exist with controlled status, real
timestamps, required pet/tutor/professional relations, historical snapshots,
safe start/list/detail responses, performed-service management and prepared
links. Controlled cancellation is terminal and traceable. Clinical closure
integrity now requires one principal ClinicalRecord for the same pet before a
WorkSession can become completed and protects that record after terminal
closure. The explicit completion endpoint now creates or associates that
principal record, marks a linked scheduled/confirmed appointment as completed
when applicable, and records safe audit/activity metadata. The consultation
workspace remains future work.

Visible labels by vertical:

- VetLite: Consulta or Atencion.
- TattooLite: Sesion.
- SalonLite: Atencion.
- ServiceLite: Orden de trabajo.

It is different from existing entities:

- `Appointment` reserves time.
- `WorkSession` represents work that actually occurs.
- `ClinicalRecord` stores sensitive clinical content produced during a
  veterinary WorkSession.
- `Quote` proposes future services or manual commercial items.
- `Sale` and `Payment` record the commercial result.

Initial VetLite flow:

```text
Appointment optional
  -> Start consultation
  -> Review tutor and pet
  -> Record clinical information
  -> Add performed services and used products
  -> Generate prescription or other document
  -> Create quote when future work is recommended
  -> Register follow-up
  -> Close consultation
```

## Quote architecture

Quotes are the first reusable commercial module. The detailed technical
contract for Hito 23 lives in `docs/QUOTATION_MODEL.md`; this section keeps the
architectural rules visible in the broader operational map.

### Decisions to keep

- Quick Quote and standard Quote are creation modes of the same entity,
  `Quote`.
- `Quote.creationMode=QUICK|STANDARD` may support metrics and UI behavior, but
  must not create divergent business rules.
- Quotes optionally relate to customer, subject and WorkSession.
- Quote items can be services, products or manual items. Product items require
  `QuoteItem.productId?` at the API boundary and keep product snapshots.
- Validity, conditions and status use controlled fields and explicit
  transitions.
- PDF output is implemented in Hito 23.2 and clearly states it is not a
  receipt, invoice or payment proof.
- Creating, printing or accepting a quote never decreases stock.
- Accepting a quote does not register money and does not touch caja.
- Accepted, rejected, expired, converted and cancelled quotes preserve history.
- All totals are calculated by the backend from saved item snapshots.

### Decisions to postpone

- Do not add `businessId` to every table until real multi-business support is
  designed.
- Do not build stock reservations in the first inventory iteration.
- Do not build a tax engine or SII integration in the Lite MVP.
- Do not allow arbitrary status changes; use an explicit state machine.
- Do not hard-delete sent or accepted quotes; archive or version them.
- Do not implement Quotes, Inventory, WorkSession and Payments in one hito.

### Money and quantity rules

- Money uses integer cents, following current `Service.priceCents`.
- Quantities may require decimals for units such as ml or kg.
- Item descriptions and prices must be snapshotted so catalog changes do not
  rewrite old quotes.
- The backend calculates subtotal, discounts and total.
- Sent quotes should become immutable or create a new revision when edited.

### MVP boundary

- Do not depend on inventory models that do not exist yet.
- Do not reserve or decrease stock from a quote.
- Do not create payments, deposits, balances, sales or cash movements.
- Do not implement tax documents or SII integration.
- Use `SystemEvent` and `ActivityLog` with IDs, status, counts and flags, never
  full item descriptions, terms, notes, clinical content or document snapshots.

## Independent but connectable workflows

Reusable modules must orchestrate when useful without forcing an artificial
sequence.

- A WorkSession may exist without an Appointment.
- A Quote may exist without a WorkSession and may later be associated with
  one when the business context requires it.
- A WorkSession may finish without creating a Quote.
- A prescription or other structured document may be generated from a
  WorkSession or directly from an allowed business entity.
- A draft Quote or prescription does not create a Sale, Payment or stock
  movement.
- A Product can exist without being quoted, sold or consumed.
- An InventoryMovement can exist for manual stock entry, adjustment, product
  use in WorkSessions, direct/quote sale confirmation and sale void.
- A Quote can reference Products; quote creation, acceptance and PDF generation
  must not move stock.
- A WorkSession records used Products only through product-use lines, separate
  from performed services. Those lines create inventory movements according to
  the contract in `docs/OPERATIONAL_LINKS_MODEL.md`.

Relationships must use real IDs and explicit optional foreign keys where the
domain relationship is real. Generic polymorphic references remain reserved
for systems that genuinely need them, such as Attachments, ActivityLog and
Custom Fields. They must not replace clear business relationships.

Historical records preserve snapshots of public names, descriptions and
prices needed to understand the past even when catalogs or relationships
change later.

## Quick creation is a user experience mode

Quick Quote and Quick Prescription are creation modes, not separate business
entities or reduced-quality records.

The quick composer should allow:

- Search and add catalog Services and future quote-enabled Products.
- Add structured text or manual items when allowed.
- Save a draft, print immediately or continue in the full editor.
- Reuse templates, recent items and favorites in future iterations.
- Associate the result with customer, subject or WorkSession only when
  relevant.

Saving or printing produces the same validated record and immutable generated
document used by the complete flow. A field such as `creationMode` may record
`QUICK` or `STANDARD` for metrics and support, but must not create parallel
tables or divergent rules.

## Operational traceability

Every meaningful action must be attributable without leaking sensitive
content.

- `SystemEvent` records secure technical and audit events such as quick
  creation, printing, status transitions, association changes and rejected
  actions.
- `ActivityLog` records user-facing history on the relevant business entity.
- Events store actor ID, entity IDs, action, timestamp, request ID and safe
  metadata such as counts, status and creation mode.
- Events never store full prescription text, clinical content, custom field
  values, document snapshots or other sensitive payloads.
- Printing or downloading may be audited when it matters for clinical,
  commercial or support traceability.

Example actions:

- `prescription.quick_created`
- `prescription.generated`
- `quote.quick_created`
- `quote.updated`
- `quote.sent`
- `quote.associated_to_work_session`

## Inventory architecture

The detailed technical contract for Hito 24 lives in
`docs/INVENTORY_MODEL.md`. This section keeps the broader operational rule
visible: inventory is a catalog plus stock ledger, not a hidden side effect of
editing a product.

### Decisions to keep

- `Product` stores commercial/catalog data and may store `currentStock`
  denormalized for fast screens and alerts.
- `Product.currentStock` is protected. It changes only inside backend
  inventory operations that also create an `InventoryMovement`.
- `InventoryMovement` is the source of operational history for stock changes.
- Stock entry increases stock with a positive quantity.
- Stock adjustment MVP accepts physical final stock in the UI; backend
  calculates the signed delta.
- Products with `controlsStock=false` can exist as catalog items and do not
  appear in low-stock alerts.
- Barcode is a local identifier compatible with USB keyboard scanners. External
  barcode APIs are optional future helpers, never a dependency.
- No stock reservations in the first inventory iteration.
- No negative stock by default; a future `allowNegativeStock` setting must be
  explicit.

### Decisions to postpone

- Stock reservations.
- Payment and cash register integration.
- Lots, expiration dates, serial numbers and multi-warehouse.
- FIFO, weighted average cost and accounting valuation.

### MVP boundary

- Do not implement Inventory, Quotes, Sales and Payments in one hito.
- Do not let product CRUD edit stock directly.
- Do not use payment status as the moment that changes stock.
- Do not make the barcode scanner require a special hardware integration; treat
  it as keyboard input ending in Enter.

### Operational orchestration

Sale confirmation creates `SALE_OUT` movements for direct or quote product
items that control stock. Sale voids create `SALE_VOID` only for items that
created a sale movement. WorkSession product use creates separate stock
movements when the product is added or corrected, with idempotency to avoid
duplicate decrements.

Hito 25.0 defines the detailed connection contract in
`docs/OPERATIONAL_LINKS_MODEL.md`: product quote items keep snapshots and never
move stock; WorkSession product-use lines stay separate from services; the MVP
preference is to decrease stock when a product is added to an in-progress
WorkSession, using an idempotent inventory movement.

## Sales, payments and cash architecture

The detailed technical contract for Hito 26.0 lives in
`docs/SALES_PAYMENTS_CASH_MODEL.md`; the specific cash-register design from
Hito 26.10 lives in `docs/CASH_REGISTER_MODEL.md`. This section keeps the broader
architectural rules visible: Sale records the internal commercial charge,
Payment records money received, and CashSession groups daily cash operation.

### Decisions to keep

- `Sale` is a separate business entity from `Quote`, `WorkSession` and
  `Payment`.
- A direct sale can exist without an appointment or WorkSession. Retail
  verticals must be able to go straight to sale.
- A sale from an accepted quote copies quote items into sale items and then can
  mark the quote as converted in the same transaction.
- A sale from a completed WorkSession copies performed services and used
  products, but products already moved by `WorkSessionProduct` must not create
  another stock decrement.
- Direct or quote-origin product sale items move stock at sale confirmation
  with `SALE_OUT`, not when the payment is registered.
- Pending sales do not decrease or reserve stock in MVP.
- `Payment` is separate from `Sale` so partial payments, outstanding balances
  and payment voids are traceable.
- `CashSession` groups payments and administrative cash movements. Caja does
  not move inventory.
- MVP cash register uses one open cash session per business, requires an open
  session to receive payments, counts only `CASH` in physical expected cash and
  reports non-cash methods separately.
- Initial receipts are internal and non-tax. SII/tax documents remain a
  separate design.

### MVP boundary

- Do not integrate payment gateways.
- Do not store card PAN, CVV, track data, gateway tokens or full acquirer
  payloads.
- Do not implement tax documents, invoices, receipts with fiscal validity or
  SII.
- Do not add stock reservations.
- Do not implement advanced accounting, cost of goods sold, FIFO or margin.
- Do not delete sales or payments; void with reason and actor.

### Future orchestration

Future UI may offer "Confirm and charge" as one user action, but backend should
still create a `Sale` and one or more `Payment` records separately inside a
transaction. The same rule applies to cash: a cash payment may require an open
cash session, but caja remains a financial grouping mechanism, not the source
of stock changes.

Closed cash sessions are terminal in the MVP. Hito 26.11 blocks late payment
voids against a closed session until a future adjustment flow exists, so daily
reports do not change retroactively.

## Information architecture

The product navigation must reflect user intentions instead of database
tables.

### Trabajo diario

High-frequency actions and work queues:

- Inicio.
- Agenda.
- Recordatorios.
- Future: Nueva atencion.
- Cotizacion rapida.
- Future: Atenciones en curso.

### Gestion

Records and catalogs:

- Tutors or customers.
- Pets or managed subjects.
- Services.
- Clinical records or history.
- Documents.
- Quotes.
- Future: Products and inventory.
- Sales.
- Future: Payments and cash.

### Administracion

Less frequent configuration:

- Business settings.
- Custom fields.
- Future: Users and permissions.
- Future: Document templates.
- Future: Module and navigation preferences.

### Control

Future decision support:

- Reports.
- Commercial metrics.
- Inventory alerts.
- Audit/support views.

## Navigation registry decision

The frontend menu is generated from a typed TypeScript registry instead of
being written directly inside the visual component.

The registry declares:

- Stable item ID.
- Route.
- Section.
- Icon.
- Business label key.
- Required module flag.
- Required roles when needed.

TypeScript is preferred over raw XML or JSON because routes, roles, modules
and icons are checked during build. Business settings may control labels,
visibility and future ordering, but must never be the only security control.
Backend guards remain authoritative.

## Configuration architecture

The current Settings screen should evolve into an administration area with
separate tabs or routes:

- General.
- Branding.
- Terminology and labels.
- Modules.
- Security.
- Custom fields.
- Document templates.
- Users and permissions.

This prevents unrelated configuration tools from appearing as one long form.
The first navigation reorganization does not yet split the Settings form.

## Ordered functional roadmap

### Hito 21: operational architecture foundation

- Document the operational model.
- Introduce typed and sectioned navigation registry.
- Separate daily work, management and administration visually.
- Do not show planned features before they work.

### Hito 22: WorkSession / consultations

- Add the reusable work-session model.
- Implement initial direct/from-appointment start and safe lookup API.
- Manage performed services while a WorkSession is in progress.
- Cancel an in-progress WorkSession with a required reason and derived actor.
- Protect clinical closure integrity before adding the final completion
  endpoint.
- Complete an in-progress WorkSession by creating or associating a protected
  principal ClinicalRecord and closing the related appointment when applicable.
- Implement later remaining in-progress workspace updates.
- Connect appointment, tutor, pet, service, clinical record, documents and
  reminders.
- Build a focused consultation workspace, not another CRUD table only.

### Hito 23: quotes foundation

- Implement standard and quick quotes from `docs/QUOTATION_MODEL.md`.
- Start with service and manual items.
- Add validity, controlled status transitions and non-tax PDF generation.
- Relate quotes to tutor, pet and optional WorkSession.
- Keep inventory, sales, payments and caja outside this hito.

### Hito 24: product catalog and simple inventory

- Products, units of measure and stock movements backend base.
- Manual stock in and adjustment by physical final stock.
- Minimum stock alerts remain pending for Hito 24.3.
- No reservations yet.

### Hito 25: connect operations and inventory

- Hito 25.0: document the technical contract between WorkSessions, Quotes,
  Products and InventoryMovements.
- Hito 25.1: add products to quotes with snapshots and no stock movement.
- Hito 25.2: add products used in WorkSessions through a separate
  `WorkSessionProduct` model and idempotent inventory movements.
- Hito 25.3: QA the operational connection, audit, permissions and regression.
- Evaluate reservations only after simple stock is proven.

### Hito 26: sales, payments and balances

- Hito 26.0: design-only contract in
  `docs/SALES_PAYMENTS_CASH_MODEL.md`.
- Hito 26.1: backend base for internal sales without payments, cash, SII or
  frontend.
- Hito 26.8: backend base for internal payments and partial payments, with
  derived balances, overpayment blocking, controlled voiding and safe audit;
  no cash register, payment gateway, cards, SII or payment frontend.
- Hito 26.2: LiteCore strategy and VetLite preset documented.
- Hito 26.3: technical migration plan documented in
  `docs/LITECORE_MIGRATION_PLAN.md`.
- Hito 26.4/26.5: planned migration of names, routes, enums, backend and
  frontend by blocks before resuming larger commercial features.
- Convert accepted quotes or completed work into an internal charge without
  double decrementing stock.
- Implemented: payments, partial payments, outstanding balances, payment
  voids and backend daily cash sessions with opening, closing, administrative
  movements and differences.
- Future: cash frontend, financial dashboard and broader payment queries.

### Hito 27: users and fine-grained permissions

- Hito 27.0 documents the target model in `docs/ROLE_PERMISSION_MODEL.md`.
- Keep `ADMIN` and `STAFF` as the implemented MVP contract.
- Prepare future action permissions for users, inventory adjustments, cash
  closing, payment/sale voiding, reports, exports and sensitive records.
- Use presets to adapt visible role names by vertical without changing backend
  authorization rules.
- Do not add dynamic roles, Prisma migrations or a visual permission editor
  before backend permission checks and QA are designed.

### Hito 28: notifications and automations

- Hito 28.0 documents the target model in
  `docs/NOTIFICATIONS_AUTOMATIONS_MODEL.md`.
- Hito 28.1 implements the backend MVP for internal in-app notifications with
  `Notification`, safe metadata, read/dismiss states, role/user visibility and
  dedupe by `dedupeKey`.
- Initial rules: low/out-of-stock products, overdue reminders, upcoming
  unconfirmed appointments and old pending sales remain future work.
- External email, WhatsApp, SMS or webhooks only through explicit integrations
  and business-level configuration.
- Automations that mutate data must be separated from notifications, be
  idempotent and write audit events.

### Hito 29: reports and operational dashboard

- Work queues and daily metrics.
- Quote conversion and revenue estimates.
- Inventory movements and low stock.
- Follow-up and no-show metrics.

## Architectural guardrails

- Solve VetLite well before extracting a shared package.
- Use generic internal patterns, but clear veterinary labels in VetLite.
- Do not turn every feature into a polymorphic generic table.
- Do not trust frontend totals, permissions or module visibility.
- Keep generated documents and commercial snapshots immutable.
- Use explicit transactions and idempotency for stock and payments.
- Add one operational workflow at a time and verify it end to end.
