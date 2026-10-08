-- CreateEnum
CREATE TYPE "DocumentTemplateType" AS ENUM ('PRESCRIPTION', 'CONSENT', 'REPORT', 'INSTRUCTIONS', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentEntityType" AS ENUM ('TUTOR', 'PET', 'APPOINTMENT', 'SERVICE', 'CLINICAL_RECORD', 'REMINDER');

-- AlterEnum
ALTER TYPE "AttachmentEntityType" ADD VALUE 'DOCUMENT_TEMPLATE';

-- CreateTable
CREATE TABLE "DocumentTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "DocumentTemplateType" NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "definition" JSONB NOT NULL,
    "backgroundAttachmentId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneratedDocument" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "templateType" "DocumentTemplateType" NOT NULL,
    "entityType" "DocumentEntityType" NOT NULL,
    "entityId" TEXT NOT NULL,
    "relatedEntityType" "DocumentEntityType",
    "relatedEntityId" TEXT,
    "snapshot" JSONB NOT NULL,
    "attachmentId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GeneratedDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DocumentTemplate_backgroundAttachmentId_key" ON "DocumentTemplate"("backgroundAttachmentId");

-- CreateIndex
CREATE INDEX "DocumentTemplate_type_active_name_idx" ON "DocumentTemplate"("type", "active", "name");

-- CreateIndex
CREATE INDEX "DocumentTemplate_createdById_createdAt_idx" ON "DocumentTemplate"("createdById", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "GeneratedDocument_attachmentId_key" ON "GeneratedDocument"("attachmentId");

-- CreateIndex
CREATE INDEX "GeneratedDocument_entityType_entityId_createdAt_idx" ON "GeneratedDocument"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "GeneratedDocument_relatedEntityType_relatedEntityId_created_idx" ON "GeneratedDocument"("relatedEntityType", "relatedEntityId", "createdAt");

-- CreateIndex
CREATE INDEX "GeneratedDocument_templateId_createdAt_idx" ON "GeneratedDocument"("templateId", "createdAt");

-- CreateIndex
CREATE INDEX "GeneratedDocument_createdById_createdAt_idx" ON "GeneratedDocument"("createdById", "createdAt");

-- AddForeignKey
ALTER TABLE "DocumentTemplate" ADD CONSTRAINT "DocumentTemplate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "DocumentTemplate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneratedDocument" ADD CONSTRAINT "GeneratedDocument_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
