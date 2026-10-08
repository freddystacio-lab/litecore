-- Prevent a service mutation that raced with cancellation or completion from
-- changing terminal operational history after the application status check.
CREATE FUNCTION "require_in_progress_work_session_service"()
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
            MESSAGE = 'Services cannot change after a WorkSession becomes terminal.';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER "WorkSessionService_require_in_progress"
BEFORE INSERT OR UPDATE OR DELETE ON "WorkSessionService"
FOR EACH ROW
EXECUTE FUNCTION "require_in_progress_work_session_service"();
