-- Retira los valores legacy VetLite (TUTOR, PET, APPOINTMENT, CLINICAL_RECORD)
-- de los enums polimorficos. Los valores LiteCore (CUSTOMER, SUBJECT, BOOKING,
-- SUBJECT_RECORD) quedan como unicos.
--
-- PostgreSQL no permite borrar valores de un enum: se crea el tipo nuevo, se
-- convierten las columnas y se reemplaza el tipo viejo. La conversion mapea
-- cualquier fila legacy restante a su par LiteCore, de modo que la migracion
-- equivale al backfill (`npm run backfill:litecore-enum -- --apply`).
-- Solo cambian columnas consultables: ActivityLog.action, metadata y
-- GeneratedDocument.snapshot conservan su historia.
-- Si existe un par legacy/LiteCore que choca con un indice unico
-- (CustomFieldDefinition por key, CustomFieldValue por entidad), la migracion
-- falla completa: resolverlo antes con `npm run preflight:litecore-enum-backfill`.

-- CustomFieldEntityType
CREATE TYPE "CustomFieldEntityType_new" AS ENUM ('CUSTOMER', 'SUBJECT', 'BOOKING', 'SERVICE', 'SUBJECT_RECORD', 'REMINDER');

ALTER TABLE "CustomFieldDefinition"
  ALTER COLUMN "entityType" TYPE "CustomFieldEntityType_new"
  USING (
    CASE "entityType"::text
      WHEN 'TUTOR' THEN 'CUSTOMER'
      WHEN 'PET' THEN 'SUBJECT'
      WHEN 'APPOINTMENT' THEN 'BOOKING'
      WHEN 'CLINICAL_RECORD' THEN 'SUBJECT_RECORD'
      ELSE "entityType"::text
    END
  )::"CustomFieldEntityType_new";

ALTER TABLE "CustomFieldValue"
  ALTER COLUMN "entityType" TYPE "CustomFieldEntityType_new"
  USING (
    CASE "entityType"::text
      WHEN 'TUTOR' THEN 'CUSTOMER'
      WHEN 'PET' THEN 'SUBJECT'
      WHEN 'APPOINTMENT' THEN 'BOOKING'
      WHEN 'CLINICAL_RECORD' THEN 'SUBJECT_RECORD'
      ELSE "entityType"::text
    END
  )::"CustomFieldEntityType_new";

DROP TYPE "CustomFieldEntityType";
ALTER TYPE "CustomFieldEntityType_new" RENAME TO "CustomFieldEntityType";

-- AttachmentEntityType
CREATE TYPE "AttachmentEntityType_new" AS ENUM ('CUSTOMER', 'SUBJECT', 'BOOKING', 'SERVICE', 'SUBJECT_RECORD', 'REMINDER', 'DOCUMENT_TEMPLATE', 'PRESCRIPTION', 'CONSENT', 'EXAM', 'DOCUMENT', 'WORK_SESSION');

ALTER TABLE "Attachment"
  ALTER COLUMN "entityType" TYPE "AttachmentEntityType_new"
  USING (
    CASE "entityType"::text
      WHEN 'TUTOR' THEN 'CUSTOMER'
      WHEN 'PET' THEN 'SUBJECT'
      WHEN 'APPOINTMENT' THEN 'BOOKING'
      WHEN 'CLINICAL_RECORD' THEN 'SUBJECT_RECORD'
      ELSE "entityType"::text
    END
  )::"AttachmentEntityType_new";

DROP TYPE "AttachmentEntityType";
ALTER TYPE "AttachmentEntityType_new" RENAME TO "AttachmentEntityType";

-- DocumentEntityType
CREATE TYPE "DocumentEntityType_new" AS ENUM ('CUSTOMER', 'SUBJECT', 'BOOKING', 'SERVICE', 'SUBJECT_RECORD', 'REMINDER', 'WORK_SESSION', 'QUOTE');

ALTER TABLE "GeneratedDocument"
  ALTER COLUMN "entityType" TYPE "DocumentEntityType_new"
  USING (
    CASE "entityType"::text
      WHEN 'TUTOR' THEN 'CUSTOMER'
      WHEN 'PET' THEN 'SUBJECT'
      WHEN 'APPOINTMENT' THEN 'BOOKING'
      WHEN 'CLINICAL_RECORD' THEN 'SUBJECT_RECORD'
      ELSE "entityType"::text
    END
  )::"DocumentEntityType_new";

ALTER TABLE "GeneratedDocument"
  ALTER COLUMN "relatedEntityType" TYPE "DocumentEntityType_new"
  USING (
    CASE "relatedEntityType"::text
      WHEN 'TUTOR' THEN 'CUSTOMER'
      WHEN 'PET' THEN 'SUBJECT'
      WHEN 'APPOINTMENT' THEN 'BOOKING'
      WHEN 'CLINICAL_RECORD' THEN 'SUBJECT_RECORD'
      ELSE "relatedEntityType"::text
    END
  )::"DocumentEntityType_new";

DROP TYPE "DocumentEntityType";
ALTER TYPE "DocumentEntityType_new" RENAME TO "DocumentEntityType";

-- ActivityLogEntityType
CREATE TYPE "ActivityLogEntityType_new" AS ENUM ('CUSTOMER', 'SUBJECT', 'BOOKING', 'SERVICE', 'SUBJECT_RECORD', 'REMINDER', 'CUSTOM_FIELD', 'PRESCRIPTION', 'CONSENT', 'EXAM', 'DOCUMENT', 'WORK_SESSION', 'QUOTE', 'PRODUCT', 'SALE', 'CASH_SESSION');

ALTER TABLE "ActivityLog"
  ALTER COLUMN "entityType" TYPE "ActivityLogEntityType_new"
  USING (
    CASE "entityType"::text
      WHEN 'TUTOR' THEN 'CUSTOMER'
      WHEN 'PET' THEN 'SUBJECT'
      WHEN 'APPOINTMENT' THEN 'BOOKING'
      WHEN 'CLINICAL_RECORD' THEN 'SUBJECT_RECORD'
      ELSE "entityType"::text
    END
  )::"ActivityLogEntityType_new";

DROP TYPE "ActivityLogEntityType";
ALTER TYPE "ActivityLogEntityType_new" RENAME TO "ActivityLogEntityType";
