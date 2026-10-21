-- Database-level guards for sales, payments and the daily cash register, plus
-- agenda indexes and a per-pet overlap guard for appointments.
-- Every CHECK mirrors a rule the services already enforce; run
-- `npm run preflight:integrity-constraints` on an existing database before
-- applying this migration to list rows that would block it.

-- CreateIndex
CREATE INDEX "Pet_tutorId_idx" ON "Pet"("tutorId");

-- CreateIndex
CREATE INDEX "Appointment_startAt_idx" ON "Appointment"("startAt");

-- CreateIndex
CREATE INDEX "Appointment_petId_startAt_idx" ON "Appointment"("petId", "startAt");

-- CreateIndex
CREATE INDEX "ClinicalRecord_petId_createdAt_idx" ON "ClinicalRecord"("petId", "createdAt");

-- CreateIndex
CREATE INDEX "Reminder_status_dueAt_idx" ON "Reminder"("status", "dueAt");

-- CreateIndex
CREATE INDEX "Reminder_petId_dueAt_idx" ON "Reminder"("petId", "dueAt");

-- Appointments: valid range and no overlapping active appointments per pet.
-- CANCELLED and NO_SHOW do not block the slot, matching nonBlockingStatuses
-- in appointments.service.ts.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Appointment"
ADD CONSTRAINT "Appointment_time_range_check" CHECK ("endAt" > "startAt");

ALTER TABLE "Appointment"
ADD CONSTRAINT "Appointment_pet_no_overlap"
EXCLUDE USING gist (
    "petId" WITH =,
    tsrange("startAt", "endAt", '[)') WITH &&
)
WHERE ("status" NOT IN ('CANCELLED', 'NO_SHOW'));

-- Sales.
ALTER TABLE "Sale"
ADD CONSTRAINT "Sale_amounts_non_negative_check" CHECK ("subtotalCents" >= 0 AND "discountCents" >= 0 AND "totalCents" >= 0),
ADD CONSTRAINT "Sale_total_consistency_check" CHECK ("totalCents" = "subtotalCents" - "discountCents"),
ADD CONSTRAINT "Sale_confirmation_fields_check" CHECK (("confirmedAt" IS NULL) = ("confirmedById" IS NULL)),
ADD CONSTRAINT "Sale_confirmed_status_check" CHECK ("status" <> 'CONFIRMED' OR "confirmedAt" IS NOT NULL),
ADD CONSTRAINT "Sale_cancellation_fields_check" CHECK (
    ("status" = 'CANCELLED' AND "cancelledAt" IS NOT NULL AND "cancelledById" IS NOT NULL AND "cancellationReason" IS NOT NULL)
    OR ("status" <> 'CANCELLED' AND "cancelledAt" IS NULL AND "cancelledById" IS NULL AND "cancellationReason" IS NULL)
),
ADD CONSTRAINT "Sale_void_fields_check" CHECK (
    ("status" = 'VOIDED' AND "voidedAt" IS NOT NULL AND "voidedById" IS NOT NULL AND "voidReason" IS NOT NULL)
    OR ("status" <> 'VOIDED' AND "voidedAt" IS NULL AND "voidedById" IS NULL AND "voidReason" IS NULL)
),
ADD CONSTRAINT "Sale_source_consistency_check" CHECK (
    ("sourceType" = 'DIRECT' AND "sourceId" IS NULL AND "quoteId" IS NULL AND "workSessionId" IS NULL)
    OR ("sourceType" = 'QUOTE' AND "quoteId" IS NOT NULL AND "sourceId" = "quoteId")
    OR ("sourceType" = 'WORK_SESSION' AND "workSessionId" IS NOT NULL AND "sourceId" = "workSessionId" AND "quoteId" IS NULL)
);

ALTER TABLE "SaleItem"
ADD CONSTRAINT "SaleItem_quantity_positive_check" CHECK ("quantity" > 0),
ADD CONSTRAINT "SaleItem_amounts_non_negative_check" CHECK ("unitPriceCents" >= 0 AND "lineTotalCents" >= 0),
ADD CONSTRAINT "SaleItem_service_type_check" CHECK (
    ("itemType" = 'SERVICE' AND "serviceId" IS NOT NULL)
    OR ("itemType" IN ('MANUAL', 'PRODUCT') AND "serviceId" IS NULL)
);

-- Payments.
ALTER TABLE "Payment"
ADD CONSTRAINT "Payment_amount_positive_check" CHECK ("amountCents" > 0),
ADD CONSTRAINT "Payment_void_fields_check" CHECK (
    ("voidedAt" IS NULL AND "voidedById" IS NULL AND "voidReason" IS NULL)
    OR ("voidedAt" IS NOT NULL AND "voidedById" IS NOT NULL AND "voidReason" IS NOT NULL)
);

-- Daily cash register. expectedCashCents may legitimately be negative when
-- outflows exceed the float, so only its consistency is enforced.
ALTER TABLE "CashSession"
ADD CONSTRAINT "CashSession_opening_float_non_negative_check" CHECK ("openingFloatCents" >= 0),
ADD CONSTRAINT "CashSession_closing_fields_check" CHECK (
    ("status" = 'OPEN' AND "closedAt" IS NULL AND "closedById" IS NULL
        AND "expectedCashCents" IS NULL AND "countedCashCents" IS NULL AND "differenceCents" IS NULL)
    OR ("status" = 'CLOSED' AND "closedAt" IS NOT NULL AND "closedById" IS NOT NULL
        AND "expectedCashCents" IS NOT NULL AND "countedCashCents" IS NOT NULL AND "differenceCents" IS NOT NULL
        AND "countedCashCents" >= 0
        AND "differenceCents" = "countedCashCents" - "expectedCashCents"
        AND "closedAt" >= "openedAt")
);

ALTER TABLE "CashMovement"
ADD CONSTRAINT "CashMovement_amount_positive_check" CHECK ("amountCents" > 0),
ADD CONSTRAINT "CashMovement_void_fields_check" CHECK (
    ("voidedAt" IS NULL AND "voidedById" IS NULL AND "voidReason" IS NULL)
    OR ("voidedAt" IS NOT NULL AND "voidedById" IS NOT NULL AND "voidReason" IS NOT NULL)
);
