-- AlterTable
ALTER TABLE "QuoteItem" ADD COLUMN     "productBarcodeSnapshot" TEXT,
ADD COLUMN     "productId" TEXT,
ADD COLUMN     "productInternalCodeSnapshot" TEXT,
ADD COLUMN     "productNameSnapshot" TEXT,
ADD COLUMN     "productUnitOfMeasureSnapshot" "ProductUnitOfMeasure";

-- CreateIndex
CREATE INDEX "QuoteItem_productId_createdAt_idx" ON "QuoteItem"("productId", "createdAt");

-- AddForeignKey
ALTER TABLE "QuoteItem" ADD CONSTRAINT "QuoteItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
