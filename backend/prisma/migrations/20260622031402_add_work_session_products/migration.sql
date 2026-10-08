-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "InventoryMovementType" ADD VALUE 'WORK_SESSION_USE';
ALTER TYPE "InventoryMovementType" ADD VALUE 'WORK_SESSION_USE_VOID';

-- CreateTable
CREATE TABLE "WorkSessionProduct" (
    "id" TEXT NOT NULL,
    "workSessionId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "inventoryMovementId" TEXT,
    "productNameSnapshot" TEXT NOT NULL,
    "productInternalCodeSnapshot" TEXT,
    "productBarcodeSnapshot" TEXT,
    "productUnitOfMeasureSnapshot" "ProductUnitOfMeasure" NOT NULL,
    "unitPriceCentsSnapshot" INTEGER,
    "quantity" DECIMAL(12,3) NOT NULL,
    "createdById" TEXT NOT NULL,
    "lastCorrectedAt" TIMESTAMP(3),
    "lastCorrectedById" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkSessionProduct_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WorkSessionProduct_inventoryMovementId_key" ON "WorkSessionProduct"("inventoryMovementId");

-- CreateIndex
CREATE INDEX "WorkSessionProduct_workSessionId_createdAt_idx" ON "WorkSessionProduct"("workSessionId", "createdAt");

-- CreateIndex
CREATE INDEX "WorkSessionProduct_productId_createdAt_idx" ON "WorkSessionProduct"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "WorkSessionProduct_createdById_createdAt_idx" ON "WorkSessionProduct"("createdById", "createdAt");

-- CreateIndex
CREATE INDEX "WorkSessionProduct_lastCorrectedById_lastCorrectedAt_idx" ON "WorkSessionProduct"("lastCorrectedById", "lastCorrectedAt");

-- CreateIndex
CREATE INDEX "WorkSessionProduct_voidedById_voidedAt_idx" ON "WorkSessionProduct"("voidedById", "voidedAt");

-- AddForeignKey
ALTER TABLE "WorkSessionProduct" ADD CONSTRAINT "WorkSessionProduct_workSessionId_fkey" FOREIGN KEY ("workSessionId") REFERENCES "WorkSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSessionProduct" ADD CONSTRAINT "WorkSessionProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSessionProduct" ADD CONSTRAINT "WorkSessionProduct_inventoryMovementId_fkey" FOREIGN KEY ("inventoryMovementId") REFERENCES "InventoryMovement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSessionProduct" ADD CONSTRAINT "WorkSessionProduct_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSessionProduct" ADD CONSTRAINT "WorkSessionProduct_lastCorrectedById_fkey" FOREIGN KEY ("lastCorrectedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSessionProduct" ADD CONSTRAINT "WorkSessionProduct_voidedById_fkey" FOREIGN KEY ("voidedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
