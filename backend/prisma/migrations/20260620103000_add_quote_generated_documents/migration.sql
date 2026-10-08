-- AlterEnum
ALTER TYPE "DocumentEntityType" ADD VALUE 'QUOTE';

-- AlterTable
ALTER TABLE "GeneratedDocument" ALTER COLUMN "templateId" DROP NOT NULL;
