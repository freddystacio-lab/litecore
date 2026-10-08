-- AlterTable
ALTER TABLE "WorkSessionService" ADD COLUMN     "quantity" DECIMAL(12,3) NOT NULL DEFAULT 1,
ADD COLUMN     "serviceDescriptionSnapshot" TEXT,
ADD COLUMN     "serviceNameSnapshot" TEXT,
ADD COLUMN     "unitPriceCentsSnapshot" INTEGER;

-- Backfill existing bridge rows from the catalog state visible at migration time.
UPDATE "WorkSessionService" AS "performedService"
SET
    "serviceNameSnapshot" = "catalogService"."name",
    "serviceDescriptionSnapshot" = "catalogService"."description",
    "unitPriceCentsSnapshot" = "catalogService"."priceCents"
FROM "Service" AS "catalogService"
WHERE "performedService"."serviceId" = "catalogService"."id";

-- Make the historical name mandatory after the safe backfill.
ALTER TABLE "WorkSessionService"
ALTER COLUMN "serviceNameSnapshot" SET NOT NULL;

-- Quantities are positive decimals; optional historical prices cannot be negative.
ALTER TABLE "WorkSessionService"
ADD CONSTRAINT "WorkSessionService_quantity_positive_check" CHECK ("quantity" > 0),
ADD CONSTRAINT "WorkSessionService_unitPriceCentsSnapshot_non_negative_check" CHECK (
    "unitPriceCentsSnapshot" IS NULL OR "unitPriceCentsSnapshot" >= 0
);
