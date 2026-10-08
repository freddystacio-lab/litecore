# WorkSession Model

## Decision

`WorkSession` is the reusable database record for work that actually happened.
VetLite will display it as Consulta or Atencion.

It is intentionally separate from:

- `Appointment`, which reserves time and is optional for a WorkSession.
- `ClinicalRecord`, which stores sensitive clinical content produced during
  the attention.

## Smallest useful model

`WorkSession` stores:

- Controlled status: `IN_PROGRESS`, `COMPLETED` or `CANCELLED`.
- Real start time and optional close time.
- Optional source appointment, limited to one WorkSession per appointment.
- Required pet, responsible tutor and professional relations.
- Explicit identity/contact snapshots for pet, tutor and professional.
- Optional cancellation fields that become required together only for
  `CANCELLED`: trimmed reason, authenticated actor relation and actor-name
  snapshot.
- Created and updated timestamps.

The explicit snapshot fields are preferred over a free JSON snapshot because
they make the historical contract visible and reduce the risk of storing
clinical content accidentally.

## Prepared relationships

- `ClinicalRecord.workSessionId` optionally connects one principal clinical
  record while the attention is in progress. The field is unique when present,
  so a WorkSession can have at most one principal clinical record.
- `Reminder.workSessionId` optionally connects follow-up.
- `WorkSessionService` records each performed service with the catalog relation,
  historical name, optional historical description, optional historical unit
  price in cents, positive decimal quantity and creation time.
- `WorkSessionProduct` records products used or consumed during the attention.
  It stays separate from `WorkSessionService`, keeps product snapshots and
  connects to inventory movements when stock is decreased.
- `WORK_SESSION` is added to document, attachment and activity entity enums so
  those reusable systems can reference a WorkSession by `entityType` and
  `entityId`.

The detailed connection contract with quotes and inventory lives in
`docs/OPERATIONAL_LINKS_MODEL.md`. Payments, sales and cash remain outside this
hito.

## Integrity and history

- Required foreign keys use restricted deletion so source records cannot be
  removed while a WorkSession depends on them.
- Database checks keep close time after start time, require a close time for
  `COMPLETED` or `CANCELLED` sessions and require complete cancellation fields
  only for `CANCELLED`.
- A database trigger rejects physical deletion of a `COMPLETED` or `CANCELLED`
  WorkSession and prevents either terminal status from changing later.
- A database trigger rejects performed-service inserts, updates and deletes
  after the parent WorkSession becomes terminal, including mutations that race
  with cancellation.
- A database trigger rejects changing a WorkSession to `COMPLETED` unless it
  already has exactly one principal `ClinicalRecord` for the same pet.
- A database trigger rejects attaching a `ClinicalRecord` to a WorkSession from
  another pet, rejects late attachment to terminal WorkSessions, and blocks
  normal updates or physical deletion of linked clinical records after the
  WorkSession is terminal.
- Snapshot fields do not change when Tutor, Pet or User data changes later.
- Performed-service snapshots do not change when the Service catalog changes
  later.
- Product-use snapshots must not change when the Product catalog changes later.
- Database checks require a positive performed-service quantity and reject a
  negative historical unit price.
- One service can appear only once inside a WorkSession; its quantity represents
  repetitions or a decimal unit amount.
- WorkSessionService stores no subtotal or total. Future totals must be
  calculated by trusted backend logic when a use case requires them.
- WorkSession contains no notes, diagnosis, treatment or other sensitive
  clinical content.
- API events for WorkSession keep `SystemEvent` and `ActivityLog`
  metadata limited to IDs, status, timestamps, flags and counts.

## Application rules

The database establishes the reusable foundation. The initial WorkSession API
already validates:

- Snapshot values are copied from the selected records when the WorkSession is
  created and are not accepted as arbitrary client content.
- A direct attention derives its tutor from the selected pet.
- A linked appointment is `SCHEDULED` or `CONFIRMED`, supplies the selected pet
  and can originate only one WorkSession.
- The authenticated actor is the default professional. ADMIN may assign another
  active user; STAFF may only assign themselves.
- Performed services can be added, have their quantity updated or be removed
  only while the WorkSession is `IN_PROGRESS`.
- ADMIN may manage services for any in-progress WorkSession. STAFF may manage
  services only when assigned as its professional.
- Adding a performed service accepts only an active Service ID and a positive
  decimal quantity. Name, description and unit-price snapshots are copied
  exclusively from Service.
- Updating quantity preserves the original snapshots, and removing a performed
  service leaves the Service catalog unchanged.
- SystemEvent and ActivityLog metadata for performed-service mutations is
  limited to IDs, quantity, status and safe authorization flags.
- Only an `IN_PROGRESS` WorkSession can be cancelled. ADMIN may cancel any;
  STAFF may cancel only when assigned as its professional.
- Cancellation accepts only a trimmed reason of at most 500 characters.
  `cancelledById`, the actor-name snapshot and `closedAt` are derived in the
  backend.
- Cancellation preserves the related appointment and all existing services,
  clinical records, reminders, documents and attachments.
- Summary responses expose only `hasCancellationReason`; authenticated detail
  may expose the reason, actor ID and actor-name snapshot.
- Cancellation audit uses `work_session.cancelled` with IDs, previous/new
  state, close time, reason-presence flag and actor, never the full reason.
- Only an `IN_PROGRESS` WorkSession can be completed. ADMIN may complete any;
  STAFF may complete only when assigned as its professional.
- Completion derives `closedAt`, actor and relationships in the backend. The
  client cannot set status, close time, actor or WorkSession relation fields.
- Completion creates a principal clinical record, associates an existing
  independent clinical record from the same pet, or uses the clinical record
  already linked while the WorkSession is still in progress.
- Creating a clinical record during completion requires clinical notes because
  `ClinicalRecord.notes` is required by the current model. Diagnosis and
  treatment remain optional.
- A linked appointment in `SCHEDULED` or `CONFIRMED` is marked `COMPLETED` in
  the same Prisma transaction as the WorkSession closure.
- Completion audit uses `work_session.completed` with IDs, previous/new state,
  close time, clinical-record flags, appointment-completed flag and actor,
  never notes, diagnosis or treatment.
- WorkSession responses may expose `clinicalRecordId` as a safe identifier, but
  never expose clinical content.
- A linked clinical record or reminder belongs to the same pet.
- The clinical-record CRUD can create, associate, update or unlink a linked
  clinical record only while the WorkSession is `IN_PROGRESS`; independent
  clinical records still behave as ordinary records.
- A `CANCELLED` WorkSession does not require a clinical record.
- Product-use lines can be added, corrected or voided only while the
  WorkSession is `IN_PROGRESS`. Products with `controlsStock=true` create
  `WORK_SESSION_USE` movements on add and movement deltas/reversals on
  correction or void; products without stock control keep only the historical
  line. Existing movements are never edited or deleted.
- Hito 25.3 confirmed by regression and directed QA that these product-use
  lines stay separate from performed services, terminal sessions block product
  mutations, assigned STAFF permissions are enforced and audit metadata remains
  safe.
- Hito 25.4 exposes these product-use lines in `/work-sessions` as a separate
  frontend section from performed services. The UI lists snapshots, movement
  reference and active/voided state, allows add/correct/void only for
  `IN_PROGRESS`, blocks terminal or already-voided lines visually, and keeps
  `403 WORK_SESSION_MANAGEMENT_DENIED` readable for unassigned STAFF.

The following application rules remain for later API increments:

- Detailed workspace updates beyond services, products and completion.
