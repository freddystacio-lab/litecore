-- CreateEnum
CREATE TYPE "AttachmentEntityType" AS ENUM ('TUTOR', 'PET', 'APPOINTMENT', 'SERVICE', 'CLINICAL_RECORD', 'REMINDER', 'PRESCRIPTION', 'CONSENT', 'EXAM', 'DOCUMENT');

-- CreateEnum
CREATE TYPE "AttachmentCategory" AS ENUM ('PHOTO', 'DOCUMENT', 'PRESCRIPTION', 'CONSENT', 'EXAM', 'OTHER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ActivityLogEntityType" ADD VALUE 'PRESCRIPTION';
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'CONSENT';
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'EXAM';
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'DOCUMENT';

-- CreateTable
CREATE TABLE "Attachment" (
    "id" TEXT NOT NULL,
    "entityType" "AttachmentEntityType" NOT NULL,
    "entityId" TEXT NOT NULL,
    "category" "AttachmentCategory" NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attachment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Attachment_storageKey_key" ON "Attachment"("storageKey");

-- CreateIndex
CREATE INDEX "Attachment_entityType_entityId_createdAt_idx" ON "Attachment"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "Attachment_entityType_entityId_category_isPrimary_idx" ON "Attachment"("entityType", "entityId", "category", "isPrimary");

-- CreateIndex
CREATE INDEX "Attachment_category_createdAt_idx" ON "Attachment"("category", "createdAt");
