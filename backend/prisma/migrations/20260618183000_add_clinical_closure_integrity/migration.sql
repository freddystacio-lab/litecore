-- A WorkSession represents one principal clinical closure record. PostgreSQL
-- allows multiple NULL values in this unique index, so independent clinical
-- records remain supported.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "ClinicalRecord"
        WHERE "workSessionId" IS NOT NULL
        GROUP BY "workSessionId"
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = '23505',
            MESSAGE = 'Each WorkSession can have only one principal ClinicalRecord.';
    END IF;
END;
$$;

CREATE UNIQUE INDEX "ClinicalRecord_workSessionId_key" ON "ClinicalRecord"("workSessionId");

-- Clinical records can be prepared while the attention is in progress. Once
-- the parent attention is terminal, normal CRUD cannot rewrite that history.
CREATE FUNCTION "enforce_clinical_record_work_session_integrity"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    "parentStatus" "WorkSessionStatus";
    "parentPetId" TEXT;
    "oldParentStatus" "WorkSessionStatus";
BEGIN
    IF TG_OP = 'DELETE' THEN
        IF OLD."workSessionId" IS NOT NULL THEN
            SELECT "status"
            INTO "oldParentStatus"
            FROM "WorkSession"
            WHERE "id" = OLD."workSessionId";

            IF "oldParentStatus" IN ('COMPLETED', 'CANCELLED') THEN
                RAISE EXCEPTION USING
                    ERRCODE = '23514',
                    MESSAGE = 'Clinical records linked to terminal WorkSessions cannot be physically deleted.';
            END IF;
        END IF;

        RETURN OLD;
    END IF;

    IF TG_OP = 'UPDATE' AND OLD."workSessionId" IS NOT NULL THEN
        SELECT "status"
        INTO "oldParentStatus"
        FROM "WorkSession"
        WHERE "id" = OLD."workSessionId";

        IF "oldParentStatus" IN ('COMPLETED', 'CANCELLED') THEN
            RAISE EXCEPTION USING
                ERRCODE = '23514',
                MESSAGE = 'Clinical records linked to terminal WorkSessions cannot be updated by normal CRUD.';
        END IF;
    END IF;

    IF NEW."workSessionId" IS NOT NULL THEN
        SELECT "status", "petId"
        INTO "parentStatus", "parentPetId"
        FROM "WorkSession"
        WHERE "id" = NEW."workSessionId";

        IF NOT FOUND THEN
            RETURN NEW;
        END IF;

        IF "parentPetId" <> NEW."petId" THEN
            RAISE EXCEPTION USING
                ERRCODE = '23514',
                MESSAGE = 'ClinicalRecord and WorkSession must belong to the same pet.';
        END IF;

        IF "parentStatus" <> 'IN_PROGRESS' THEN
            RAISE EXCEPTION USING
                ERRCODE = '23514',
                MESSAGE = 'Clinical records can only be attached while a WorkSession is in progress.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "ClinicalRecord_enforce_work_session_integrity"
BEFORE INSERT OR UPDATE OR DELETE ON "ClinicalRecord"
FOR EACH ROW
EXECUTE FUNCTION "enforce_clinical_record_work_session_integrity"();

-- Completion is not implemented yet, but any future transition to COMPLETED
-- must already have exactly one clinical record for the same pet.
CREATE FUNCTION "require_completed_work_session_clinical_record"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    "clinicalRecordCount" INTEGER;
BEGIN
    IF TG_OP = 'UPDATE'
        AND NEW."petId" IS DISTINCT FROM OLD."petId"
        AND EXISTS (
            SELECT 1
            FROM "ClinicalRecord"
            WHERE "workSessionId" = NEW."id"
            AND "petId" <> NEW."petId"
        ) THEN
        RAISE EXCEPTION USING
            ERRCODE = '23514',
            MESSAGE = 'WorkSession pet cannot diverge from its ClinicalRecord pet.';
    END IF;

    IF NEW."status" = 'COMPLETED' THEN
        SELECT COUNT(*)
        INTO "clinicalRecordCount"
        FROM "ClinicalRecord"
        WHERE "workSessionId" = NEW."id"
        AND "petId" = NEW."petId";

        IF "clinicalRecordCount" <> 1 THEN
            RAISE EXCEPTION USING
                ERRCODE = '23514',
                MESSAGE = 'Completed WorkSessions require one ClinicalRecord for the same pet.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "WorkSession_require_completed_clinical_record"
BEFORE INSERT OR UPDATE OF "status", "petId" ON "WorkSession"
FOR EACH ROW
EXECUTE FUNCTION "require_completed_work_session_clinical_record"();
