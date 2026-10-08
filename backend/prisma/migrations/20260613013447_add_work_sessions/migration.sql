-- CreateEnum
CREATE TYPE "WorkSessionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- AlterEnum
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'WORK_SESSION';

-- AlterEnum
ALTER TYPE "AttachmentEntityType" ADD VALUE 'WORK_SESSION';

-- AlterEnum
ALTER TYPE "DocumentEntityType" ADD VALUE 'WORK_SESSION';

-- AlterTable
ALTER TABLE "ClinicalRecord" ADD COLUMN     "workSessionId" TEXT;

-- AlterTable
ALTER TABLE "Reminder" ADD COLUMN     "workSessionId" TEXT;

-- CreateTable
CREATE TABLE "WorkSession" (
    "id" TEXT NOT NULL,
    "status" "WorkSessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "appointmentId" TEXT,
    "petId" TEXT NOT NULL,
    "tutorId" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "petNameSnapshot" TEXT NOT NULL,
    "petSpeciesSnapshot" TEXT NOT NULL,
    "tutorNameSnapshot" TEXT NOT NULL,
    "tutorPhoneSnapshot" TEXT NOT NULL,
    "tutorEmailSnapshot" TEXT,
    "professionalNameSnapshot" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkSession_closedAt_after_startedAt_check" CHECK ("closedAt" IS NULL OR "closedAt" >= "startedAt"),
    CONSTRAINT "WorkSession_status_closedAt_check" CHECK (
        ("status" = 'IN_PROGRESS' AND "closedAt" IS NULL)
        OR ("status" IN ('COMPLETED', 'CANCELLED') AND "closedAt" IS NOT NULL)
    ),
    CONSTRAINT "WorkSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkSessionService" (
    "id" TEXT NOT NULL,
    "workSessionId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkSessionService_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WorkSession_appointmentId_key" ON "WorkSession"("appointmentId");

-- CreateIndex
CREATE INDEX "WorkSession_status_startedAt_idx" ON "WorkSession"("status", "startedAt");

-- CreateIndex
CREATE INDEX "WorkSession_petId_startedAt_idx" ON "WorkSession"("petId", "startedAt");

-- CreateIndex
CREATE INDEX "WorkSession_tutorId_startedAt_idx" ON "WorkSession"("tutorId", "startedAt");

-- CreateIndex
CREATE INDEX "WorkSession_professionalId_startedAt_idx" ON "WorkSession"("professionalId", "startedAt");

-- CreateIndex
CREATE INDEX "WorkSessionService_serviceId_createdAt_idx" ON "WorkSessionService"("serviceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WorkSessionService_workSessionId_serviceId_key" ON "WorkSessionService"("workSessionId", "serviceId");

-- CreateIndex
CREATE INDEX "ClinicalRecord_workSessionId_createdAt_idx" ON "ClinicalRecord"("workSessionId", "createdAt");

-- CreateIndex
CREATE INDEX "Reminder_workSessionId_dueAt_idx" ON "Reminder"("workSessionId", "dueAt");

-- AddForeignKey
ALTER TABLE "WorkSession" ADD CONSTRAINT "WorkSession_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSession" ADD CONSTRAINT "WorkSession_petId_fkey" FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSession" ADD CONSTRAINT "WorkSession_tutorId_fkey" FOREIGN KEY ("tutorId") REFERENCES "Tutor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSession" ADD CONSTRAINT "WorkSession_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSessionService" ADD CONSTRAINT "WorkSessionService_workSessionId_fkey" FOREIGN KEY ("workSessionId") REFERENCES "WorkSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkSessionService" ADD CONSTRAINT "WorkSessionService_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClinicalRecord" ADD CONSTRAINT "ClinicalRecord_workSessionId_fkey" FOREIGN KEY ("workSessionId") REFERENCES "WorkSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_workSessionId_fkey" FOREIGN KEY ("workSessionId") REFERENCES "WorkSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Protect completed operational history from physical deletion or status rollback.
CREATE FUNCTION "protect_completed_work_session"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' AND OLD."status" = 'COMPLETED' THEN
        RAISE EXCEPTION USING
            ERRCODE = '23514',
            MESSAGE = 'Completed WorkSessions cannot be physically deleted.';
    END IF;

    IF TG_OP = 'UPDATE' AND OLD."status" = 'COMPLETED' AND NEW."status" <> 'COMPLETED' THEN
        RAISE EXCEPTION USING
            ERRCODE = '23514',
            MESSAGE = 'Completed WorkSessions cannot leave COMPLETED status.';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "WorkSession_protect_completed"
BEFORE UPDATE OF "status" OR DELETE ON "WorkSession"
FOR EACH ROW
EXECUTE FUNCTION "protect_completed_work_session"();
