-- CreateEnum
CREATE TYPE "ProductUnitOfMeasure" AS ENUM ('UNIT', 'BOX', 'ML', 'L', 'G', 'KG', 'DOSE', 'PACKAGE', 'OTHER');

-- CreateEnum
CREATE TYPE "InventoryMovementType" AS ENUM ('STOCK_IN', 'ADJUSTMENT', 'SALE_OUT', 'SALE_VOID', 'RETURN_IN');

-- CreateEnum
CREATE TYPE "InventoryMovementReason" AS ENUM ('PURCHASE', 'INITIAL_STOCK', 'PHYSICAL_COUNT', 'LOSS', 'DAMAGE', 'EXPIRATION', 'RETURN', 'REGISTRATION_ERROR', 'ADMIN_CORRECTION', 'OTHER');

-- CreateEnum
CREATE TYPE "InventoryMovementSourceType" AS ENUM ('SALE', 'SALE_ITEM', 'WORK_SESSION', 'QUOTE', 'MANUAL', 'ADJUSTMENT');

-- AlterEnum
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'PRODUCT';

-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductCategory_name_trimmed_check" CHECK (BTRIM("name") = "name" AND "name" <> ''),
    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contactName" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Supplier_name_trimmed_check" CHECK (BTRIM("name") = "name" AND "name" <> ''),
    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "internalCode" TEXT,
    "barcode" TEXT,
    "name" TEXT NOT NULL,
    "brand" TEXT,
    "categoryId" TEXT,
    "supplierId" TEXT,
    "description" TEXT,
    "salePriceCents" INTEGER NOT NULL,
    "unitCostCents" INTEGER,
    "controlsStock" BOOLEAN NOT NULL DEFAULT true,
    "currentStock" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "minimumStock" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "unitOfMeasure" "ProductUnitOfMeasure" NOT NULL DEFAULT 'UNIT',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_name_trimmed_check" CHECK (BTRIM("name") = "name" AND "name" <> ''),
    CONSTRAINT "Product_money_non_negative_check" CHECK ("salePriceCents" >= 0 AND ("unitCostCents" IS NULL OR "unitCostCents" >= 0)),
    CONSTRAINT "Product_stock_non_negative_check" CHECK ("currentStock" >= 0 AND "minimumStock" >= 0),
    CONSTRAINT "Product_code_trimmed_check" CHECK (
        ("internalCode" IS NULL OR (BTRIM("internalCode") = "internalCode" AND "internalCode" <> ''))
        AND ("barcode" IS NULL OR (BTRIM("barcode") = "barcode" AND "barcode" <> ''))
    ),
    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryMovement" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "type" "InventoryMovementType" NOT NULL,
    "quantityDelta" DECIMAL(12,3) NOT NULL,
    "stockBefore" DECIMAL(12,3) NOT NULL,
    "stockAfter" DECIMAL(12,3) NOT NULL,
    "unitCostCents" INTEGER,
    "reason" "InventoryMovementReason" NOT NULL,
    "documentNumber" TEXT,
    "supplierId" TEXT,
    "sourceType" "InventoryMovementSourceType",
    "sourceId" TEXT,
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryMovement_stock_consistency_check" CHECK ("stockAfter" = "stockBefore" + "quantityDelta"),
    CONSTRAINT "InventoryMovement_stock_non_negative_check" CHECK ("stockBefore" >= 0 AND "stockAfter" >= 0),
    CONSTRAINT "InventoryMovement_cost_non_negative_check" CHECK ("unitCostCents" IS NULL OR "unitCostCents" >= 0),
    CONSTRAINT "InventoryMovement_stock_in_positive_check" CHECK ("type" <> 'STOCK_IN' OR "quantityDelta" > 0),
    CONSTRAINT "InventoryMovement_adjustment_non_zero_check" CHECK ("type" <> 'ADJUSTMENT' OR "quantityDelta" <> 0),
    CONSTRAINT "InventoryMovement_notes_trimmed_check" CHECK ("notes" IS NULL OR BTRIM("notes") = "notes"),
    CONSTRAINT "InventoryMovement_document_trimmed_check" CHECK ("documentNumber" IS NULL OR BTRIM("documentNumber") = "documentNumber"),
    CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY ("id")
);

-- Partial unique indexes. Prisma schema cannot express these PostgreSQL
-- constraints, so they intentionally live in SQL: only active products reserve
-- barcode/internalCode, allowing inactive history to keep old identifiers.
CREATE UNIQUE INDEX "Product_active_barcode_unique_idx"
ON "Product"("barcode")
WHERE "active" = true AND "barcode" IS NOT NULL;

CREATE UNIQUE INDEX "Product_active_internalCode_unique_idx"
ON "Product"("internalCode")
WHERE "active" = true AND "internalCode" IS NOT NULL;

CREATE UNIQUE INDEX "ProductCategory_active_name_unique_idx"
ON "ProductCategory"("name")
WHERE "active" = true;

-- CreateIndex
CREATE INDEX "ProductCategory_active_name_idx" ON "ProductCategory"("active", "name");

-- CreateIndex
CREATE INDEX "Supplier_active_name_idx" ON "Supplier"("active", "name");

-- CreateIndex
CREATE INDEX "Product_active_name_idx" ON "Product"("active", "name");

-- CreateIndex
CREATE INDEX "Product_categoryId_active_idx" ON "Product"("categoryId", "active");

-- CreateIndex
CREATE INDEX "Product_supplierId_active_idx" ON "Product"("supplierId", "active");

-- CreateIndex
CREATE INDEX "Product_controlsStock_active_currentStock_idx" ON "Product"("controlsStock", "active", "currentStock");

-- CreateIndex
CREATE INDEX "InventoryMovement_productId_occurredAt_idx" ON "InventoryMovement"("productId", "occurredAt");

-- CreateIndex
CREATE INDEX "InventoryMovement_supplierId_occurredAt_idx" ON "InventoryMovement"("supplierId", "occurredAt");

-- CreateIndex
CREATE INDEX "InventoryMovement_createdById_occurredAt_idx" ON "InventoryMovement"("createdById", "occurredAt");

-- CreateIndex
CREATE INDEX "InventoryMovement_type_occurredAt_idx" ON "InventoryMovement"("type", "occurredAt");

-- CreateIndex
CREATE INDEX "InventoryMovement_sourceType_sourceId_idx" ON "InventoryMovement"("sourceType", "sourceId");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
