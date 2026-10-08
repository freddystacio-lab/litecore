-- WorkSessionProduct stores operational history. PostgreSQL guards the same
-- invariants as the application so races with completion/cancellation cannot
-- mutate terminal attentions.
ALTER TABLE "WorkSessionProduct"
ADD CONSTRAINT "WorkSessionProduct_quantity_positive_check" CHECK ("quantity" > 0),
ADD CONSTRAINT "WorkSessionProduct_unitPriceCentsSnapshot_non_negative_check" CHECK (
    "unitPriceCentsSnapshot" IS NULL OR "unitPriceCentsSnapshot" >= 0
),
ADD CONSTRAINT "WorkSessionProduct_correction_fields_check" CHECK (
    (
        "lastCorrectedAt" IS NULL
        AND "lastCorrectedById" IS NULL
    )
    OR (
        "lastCorrectedAt" IS NOT NULL
        AND "lastCorrectedById" IS NOT NULL
    )
),
ADD CONSTRAINT "WorkSessionProduct_void_fields_check" CHECK (
    (
        "voidedAt" IS NULL
        AND "voidedById" IS NULL
    )
    OR (
        "voidedAt" IS NOT NULL
        AND "voidedById" IS NOT NULL
    )
);

CREATE FUNCTION "require_in_progress_work_session_product"()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    "parentStatus" "WorkSessionStatus";
    "parentId" TEXT;
BEGIN
    IF TG_OP = 'DELETE' THEN
        "parentId" := OLD."workSessionId";
    ELSE
        "parentId" := NEW."workSessionId";
    END IF;

    SELECT "status"
    INTO "parentStatus"
    FROM "WorkSession"
    WHERE "id" = "parentId";

    IF "parentStatus" <> 'IN_PROGRESS' THEN
        RAISE EXCEPTION USING
            ERRCODE = '23514',
            MESSAGE = 'Products cannot change after a WorkSession becomes terminal.';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "WorkSessionProduct_require_in_progress"
BEFORE INSERT OR UPDATE OR DELETE ON "WorkSessionProduct"
FOR EACH ROW
EXECUTE FUNCTION "require_in_progress_work_session_product"();
