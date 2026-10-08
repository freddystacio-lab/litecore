-- Prisma schema cannot express a PostgreSQL partial unique index.
-- This enforces the MVP invariant: only one OPEN cash session can exist.
CREATE UNIQUE INDEX "CashSession_single_open_unique"
ON "CashSession" ("status")
WHERE "status" = 'OPEN';
