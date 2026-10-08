-- Add password storage for future authentication without enabling login yet.
-- Existing users receive an unknown placeholder hash, then demo seed can replace it.
ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;
ALTER TABLE "User" ADD COLUMN "lastLoginAt" TIMESTAMP(3);

UPDATE "User"
SET "passwordHash" = '$argon2id$v=19$m=65536,t=3,p=4$VuvYtzptnMX04l+I+SqFdg$BEOdV5wqv0zLrdfH2nPprHHjy8bimCVFet6rUZwmB34'
WHERE "passwordHash" IS NULL;

ALTER TABLE "User" ALTER COLUMN "passwordHash" SET NOT NULL;
