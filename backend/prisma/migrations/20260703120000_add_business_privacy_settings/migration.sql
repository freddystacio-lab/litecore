ALTER TABLE "BusinessSettings"
ADD COLUMN "privacySettings" JSONB NOT NULL DEFAULT '{}'::jsonb;
