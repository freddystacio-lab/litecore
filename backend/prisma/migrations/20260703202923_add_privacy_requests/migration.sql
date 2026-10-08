-- CreateEnum
CREATE TYPE "PrivacyRequestType" AS ENUM ('ACCESS', 'RECTIFICATION', 'ERASURE', 'OPPOSITION', 'PORTABILITY', 'BLOCKING', 'OTHER');

-- CreateEnum
CREATE TYPE "PrivacyRequestStatus" AS ENUM ('RECEIVED', 'IN_REVIEW', 'COMPLETED', 'REJECTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "PrivacyRequest" (
    "id" TEXT NOT NULL,
    "type" "PrivacyRequestType" NOT NULL,
    "status" "PrivacyRequestStatus" NOT NULL DEFAULT 'RECEIVED',
    "requesterName" TEXT NOT NULL,
    "requesterEmail" TEXT NOT NULL,
    "requesterPhone" TEXT,
    "subjectName" TEXT NOT NULL,
    "subjectEmail" TEXT,
    "subjectPhone" TEXT,
    "customerId" TEXT,
    "description" TEXT,
    "internalNotes" TEXT,
    "resolutionSummary" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "resolvedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrivacyRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PrivacyRequest_status_receivedAt_idx" ON "PrivacyRequest"("status", "receivedAt");

-- CreateIndex
CREATE INDEX "PrivacyRequest_type_receivedAt_idx" ON "PrivacyRequest"("type", "receivedAt");

-- CreateIndex
CREATE INDEX "PrivacyRequest_customerId_receivedAt_idx" ON "PrivacyRequest"("customerId", "receivedAt");

-- CreateIndex
CREATE INDEX "PrivacyRequest_createdById_createdAt_idx" ON "PrivacyRequest"("createdById", "createdAt");

-- CreateIndex
CREATE INDEX "PrivacyRequest_resolvedById_resolvedAt_idx" ON "PrivacyRequest"("resolvedById", "resolvedAt");

-- AddForeignKey
ALTER TABLE "PrivacyRequest" ADD CONSTRAINT "PrivacyRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Tutor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivacyRequest" ADD CONSTRAINT "PrivacyRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivacyRequest" ADD CONSTRAINT "PrivacyRequest_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
