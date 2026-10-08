-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CONVERTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "QuoteCreationMode" AS ENUM ('QUICK', 'STANDARD');

-- CreateEnum
CREATE TYPE "QuoteItemType" AS ENUM ('SERVICE', 'PRODUCT', 'MANUAL');

-- AlterEnum
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'QUOTE';

-- AlterTable
ALTER TABLE "BusinessSettings" ADD COLUMN "quotesModuleEnabled" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Quote" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "status" "QuoteStatus" NOT NULL DEFAULT 'DRAFT',
    "creationMode" "QuoteCreationMode" NOT NULL,
    "tutorId" TEXT,
    "petId" TEXT,
    "workSessionId" TEXT,
    "createdById" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "customerNameSnapshot" TEXT,
    "customerPhoneSnapshot" TEXT,
    "customerEmailSnapshot" TEXT,
    "subjectNameSnapshot" TEXT,
    "professionalNameSnapshot" TEXT NOT NULL,
    "currencyCode" TEXT NOT NULL DEFAULT 'CLP',
    "subtotalCents" INTEGER NOT NULL DEFAULT 0,
    "discountCents" INTEGER NOT NULL DEFAULT 0,
    "totalCents" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "terms" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quote_amounts_non_negative_check" CHECK ("subtotalCents" >= 0 AND "discountCents" >= 0 AND "totalCents" >= 0),
    CONSTRAINT "Quote_total_consistency_check" CHECK ("totalCents" = "subtotalCents" - "discountCents"),
    CONSTRAINT "Quote_transition_timestamps_check" CHECK (
        ("status" = 'DRAFT' AND "sentAt" IS NULL AND "acceptedAt" IS NULL AND "rejectedAt" IS NULL AND "cancelledAt" IS NULL)
        OR ("status" = 'SENT' AND "sentAt" IS NOT NULL AND "acceptedAt" IS NULL AND "rejectedAt" IS NULL AND "cancelledAt" IS NULL)
        OR ("status" = 'ACCEPTED' AND "sentAt" IS NOT NULL AND "acceptedAt" IS NOT NULL AND "rejectedAt" IS NULL AND "cancelledAt" IS NULL)
        OR ("status" = 'REJECTED' AND "sentAt" IS NOT NULL AND "acceptedAt" IS NULL AND "rejectedAt" IS NOT NULL AND "cancelledAt" IS NULL)
        OR ("status" = 'CANCELLED' AND "acceptedAt" IS NULL AND "rejectedAt" IS NULL AND "cancelledAt" IS NOT NULL)
        OR ("status" IN ('EXPIRED', 'CONVERTED'))
    ),
    CONSTRAINT "Quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteItem" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "itemType" "QuoteItemType" NOT NULL,
    "serviceId" TEXT,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(12,3) NOT NULL,
    "unitPriceCents" INTEGER NOT NULL,
    "lineTotalCents" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuoteItem_quantity_positive_check" CHECK ("quantity" > 0),
    CONSTRAINT "QuoteItem_amounts_non_negative_check" CHECK ("unitPriceCents" >= 0 AND "lineTotalCents" >= 0),
    CONSTRAINT "QuoteItem_service_type_check" CHECK (
        ("itemType" = 'SERVICE' AND "serviceId" IS NOT NULL)
        OR ("itemType" IN ('MANUAL', 'PRODUCT') AND "serviceId" IS NULL)
    ),
    CONSTRAINT "QuoteItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Quote_number_key" ON "Quote"("number");

-- CreateIndex
CREATE INDEX "Quote_status_issuedAt_idx" ON "Quote"("status", "issuedAt");

-- CreateIndex
CREATE INDEX "Quote_creationMode_issuedAt_idx" ON "Quote"("creationMode", "issuedAt");

-- CreateIndex
CREATE INDEX "Quote_tutorId_issuedAt_idx" ON "Quote"("tutorId", "issuedAt");

-- CreateIndex
CREATE INDEX "Quote_petId_issuedAt_idx" ON "Quote"("petId", "issuedAt");

-- CreateIndex
CREATE INDEX "Quote_workSessionId_issuedAt_idx" ON "Quote"("workSessionId", "issuedAt");

-- CreateIndex
CREATE INDEX "Quote_createdById_issuedAt_idx" ON "Quote"("createdById", "issuedAt");

-- CreateIndex
CREATE INDEX "QuoteItem_quoteId_sortOrder_idx" ON "QuoteItem"("quoteId", "sortOrder");

-- CreateIndex
CREATE INDEX "QuoteItem_serviceId_createdAt_idx" ON "QuoteItem"("serviceId", "createdAt");

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES "Tutor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_petId_fkey" FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_workSessionId_fkey" FOREIGN KEY ("workSessionId") REFERENCES "WorkSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteItem" ADD CONSTRAINT "QuoteItem_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteItem" ADD CONSTRAINT "QuoteItem_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
