-- CreateEnum
CREATE TYPE "TutorPrivacyStatus" AS ENUM ('ACTIVE', 'BLOCKED', 'ANONYMIZED');

-- AlterTable
ALTER TABLE "Tutor" ADD COLUMN     "privacyActionSourceRequestId" TEXT,
ADD COLUMN     "privacyAnonymizedAt" TIMESTAMP(3),
ADD COLUMN     "privacyAnonymizedById" TEXT,
ADD COLUMN     "privacyBlockedAt" TIMESTAMP(3),
ADD COLUMN     "privacyBlockedById" TEXT,
ADD COLUMN     "privacyStatus" "TutorPrivacyStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateIndex
CREATE INDEX "Tutor_privacyStatus_updatedAt_idx" ON "Tutor"("privacyStatus", "updatedAt");

-- CreateIndex
CREATE INDEX "Tutor_privacyBlockedById_privacyBlockedAt_idx" ON "Tutor"("privacyBlockedById", "privacyBlockedAt");

-- CreateIndex
CREATE INDEX "Tutor_privacyAnonymizedById_privacyAnonymizedAt_idx" ON "Tutor"("privacyAnonymizedById", "privacyAnonymizedAt");

-- CreateIndex
CREATE INDEX "Tutor_privacyActionSourceRequestId_idx" ON "Tutor"("privacyActionSourceRequestId");

-- AddForeignKey
ALTER TABLE "Tutor" ADD CONSTRAINT "Tutor_privacyBlockedById_fkey" FOREIGN KEY ("privacyBlockedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tutor" ADD CONSTRAINT "Tutor_privacyAnonymizedById_fkey" FOREIGN KEY ("privacyAnonymizedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tutor" ADD CONSTRAINT "Tutor_privacyActionSourceRequestId_fkey" FOREIGN KEY ("privacyActionSourceRequestId") REFERENCES "PrivacyRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
