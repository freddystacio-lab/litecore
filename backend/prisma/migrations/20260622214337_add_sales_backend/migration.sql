-- CreateEnum
CREATE TYPE "SaleStatus" AS ENUM ('DRAFT', 'PENDING', 'CONFIRMED', 'CANCELLED', 'VOIDED');

-- CreateEnum
CREATE TYPE "SaleSourceType" AS ENUM ('DIRECT', 'QUOTE', 'WORK_SESSION');

-- CreateEnum
CREATE TYPE "SaleItemType" AS ENUM ('SERVICE', 'PRODUCT', 'MANUAL');

-- CreateEnum
CREATE TYPE "SaleItemSourceType" AS ENUM ('DIRECT', 'QUOTE_ITEM', 'WORK_SESSION_SERVICE', 'WORK_SESSION_PRODUCT');

-- CreateEnum
CREATE TYPE "SaleItemStockHandling" AS ENUM ('SALE_MOVES_STOCK', 'ALREADY_MOVED', 'NO_STOCK_CONTROL', 'NOT_STOCK_ITEM');

-- AlterEnum
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'SALE';

-- AlterTable
ALTER TABLE "BusinessSettings" ADD COLUMN     "salesModuleEnabled" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Sale" (
    "id" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "status" "SaleStatus" NOT NULL DEFAULT 'DRAFT',
    "sourceType" "SaleSourceType" NOT NULL,
    "sourceId" TEXT,
    "quoteId" TEXT,
    "workSessionId" TEXT,
    "tutorId" TEXT,
    "petId" TEXT,
    "createdById" TEXT NOT NULL,
    "confirmedById" TEXT,
    "cancelledById" TEXT,
    "voidedById" TEXT,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "voidedAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "voidReason" TEXT,
    "customerNameSnapshot" TEXT,
    "customerPhoneSnapshot" TEXT,
    "customerEmailSnapshot" TEXT,
    "subjectNameSnapshot" TEXT,
    "professionalNameSnapshot" TEXT,
    "currencyCode" TEXT NOT NULL DEFAULT 'CLP',
    "subtotalCents" INTEGER NOT NULL DEFAULT 0,
    "discountCents" INTEGER NOT NULL DEFAULT 0,
    "totalCents" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sale_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SaleItem" (
    "id" TEXT NOT NULL,
    "saleId" TEXT NOT NULL,
    "itemType" "SaleItemType" NOT NULL,
    "sourceType" "SaleItemSourceType" NOT NULL,
    "sourceId" TEXT,
    "serviceId" TEXT,
    "productId" TEXT,
    "quoteItemId" TEXT,
    "inventoryMovementId" TEXT,
    "stockHandling" "SaleItemStockHandling" NOT NULL,
    "description" TEXT NOT NULL,
    "productNameSnapshot" TEXT,
    "productInternalCodeSnapshot" TEXT,
    "productBarcodeSnapshot" TEXT,
    "productUnitOfMeasureSnapshot" "ProductUnitOfMeasure",
    "quantity" DECIMAL(12,3) NOT NULL,
    "unitPriceCents" INTEGER NOT NULL,
    "lineTotalCents" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SaleItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Sale_number_key" ON "Sale"("number");

-- CreateIndex
CREATE UNIQUE INDEX "Sale_quoteId_key" ON "Sale"("quoteId");

-- CreateIndex
CREATE UNIQUE INDEX "Sale_workSessionId_key" ON "Sale"("workSessionId");

-- CreateIndex
CREATE INDEX "Sale_status_issuedAt_idx" ON "Sale"("status", "issuedAt");

-- CreateIndex
CREATE INDEX "Sale_sourceType_issuedAt_idx" ON "Sale"("sourceType", "issuedAt");

-- CreateIndex
CREATE INDEX "Sale_tutorId_issuedAt_idx" ON "Sale"("tutorId", "issuedAt");

-- CreateIndex
CREATE INDEX "Sale_petId_issuedAt_idx" ON "Sale"("petId", "issuedAt");

-- CreateIndex
CREATE INDEX "Sale_createdById_issuedAt_idx" ON "Sale"("createdById", "issuedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SaleItem_inventoryMovementId_key" ON "SaleItem"("inventoryMovementId");

-- CreateIndex
CREATE INDEX "SaleItem_saleId_sortOrder_idx" ON "SaleItem"("saleId", "sortOrder");

-- CreateIndex
CREATE INDEX "SaleItem_productId_createdAt_idx" ON "SaleItem"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "SaleItem_serviceId_createdAt_idx" ON "SaleItem"("serviceId", "createdAt");

-- CreateIndex
CREATE INDEX "SaleItem_quoteItemId_createdAt_idx" ON "SaleItem"("quoteItemId", "createdAt");

-- CreateIndex
CREATE INDEX "SaleItem_sourceType_sourceId_idx" ON "SaleItem"("sourceType", "sourceId");

-- CreateIndex
CREATE INDEX "SaleItem_stockHandling_createdAt_idx" ON "SaleItem"("stockHandling", "createdAt");

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_workSessionId_fkey" FOREIGN KEY ("workSessionId") REFERENCES "WorkSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES "Tutor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_petId_fkey" FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_confirmedById_fkey" FOREIGN KEY ("confirmedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_voidedById_fkey" FOREIGN KEY ("voidedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_quoteItemId_fkey" FOREIGN KEY ("quoteItemId") REFERENCES "QuoteItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_inventoryMovementId_fkey" FOREIGN KEY ("inventoryMovementId") REFERENCES "InventoryMovement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
