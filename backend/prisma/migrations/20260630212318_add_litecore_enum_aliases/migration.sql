-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ActivityLogEntityType" ADD VALUE 'CUSTOMER';
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'SUBJECT';
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'BOOKING';
ALTER TYPE "ActivityLogEntityType" ADD VALUE 'SUBJECT_RECORD';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AttachmentEntityType" ADD VALUE 'CUSTOMER';
ALTER TYPE "AttachmentEntityType" ADD VALUE 'SUBJECT';
ALTER TYPE "AttachmentEntityType" ADD VALUE 'BOOKING';
ALTER TYPE "AttachmentEntityType" ADD VALUE 'SUBJECT_RECORD';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "CustomFieldEntityType" ADD VALUE 'CUSTOMER';
ALTER TYPE "CustomFieldEntityType" ADD VALUE 'SUBJECT';
ALTER TYPE "CustomFieldEntityType" ADD VALUE 'BOOKING';
ALTER TYPE "CustomFieldEntityType" ADD VALUE 'SUBJECT_RECORD';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DocumentEntityType" ADD VALUE 'CUSTOMER';
ALTER TYPE "DocumentEntityType" ADD VALUE 'SUBJECT';
ALTER TYPE "DocumentEntityType" ADD VALUE 'BOOKING';
ALTER TYPE "DocumentEntityType" ADD VALUE 'SUBJECT_RECORD';
