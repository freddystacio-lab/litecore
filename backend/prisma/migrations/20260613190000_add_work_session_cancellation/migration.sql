-- AlterTable
ALTER TABLE "WorkSession"
ADD COLUMN "cancellationReason" TEXT,
ADD COLUMN "cancelledById" TEXT,
ADD COLUMN "cancelledByNameSnapshot" TEXT;

-- Cancellation data exists only for CANCELLED WorkSessions and is complete,
-- trimmed and bounded when that terminal state is used.
ALTER TABLE "WorkSession"
ADD CONSTRAINT "WorkSession_cancellation_fields_check" CHECK (
    (
        "status" = 'CANCELLED'
        AND "cancellationReason" IS NOT NULL
        AND BTRIM("cancellationReason") <> ''
        AND "cancellationReason" = BTRIM("cancellationReason")
        AND CHAR_LENGTH("cancellationReason") <= 500
        AND "cancelledById" IS NOT NULL
        AND "cancelledByNameSnapshot" IS NOT NULL
        AND BTRIM("cancelledByNameSnapshot") <> ''
    )
    OR (
        "status" <> 'CANCELLED'
        AND "cancellationReason" IS NULL
        AND "cancelledById" IS NULL
        AND "cancelledByNameSnapshot" IS NULL
    )
);

-- CreateIndex
CREATE INDEX "WorkSession_cancelledById_closedAt_idx" ON "WorkSession"("cancelledById", "closedAt");

-- AddForeignKey
ALTER TABLE "WorkSession"
ADD CONSTRAINT "WorkSession_cancelledById_fkey"
FOREIGN KEY ("cancelledById") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- Completed and cancelled WorkSessions both preserve terminal history.
CREATE OR REPLACE FUNCTION "protect_completed_work_session"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' AND OLD."status" IN ('COMPLETED', 'CANCELLED') THEN
        RAISE EXCEPTION USING
            ERRCODE = '23514',
            MESSAGE = 'Terminal WorkSessions cannot be physically deleted.';
    END IF;

    IF TG_OP = 'UPDATE'
        AND OLD."status" IN ('COMPLETED', 'CANCELLED')
        AND NEW."status" <> OLD."status" THEN
        RAISE EXCEPTION USING
            ERRCODE = '23514',
            MESSAGE = 'Terminal WorkSessions cannot change status.';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;
