-- DropForeignKey
ALTER TABLE "MessageThread" DROP CONSTRAINT "MessageThread_patentId_fkey";

-- DropIndex
DROP INDEX "Patent_searchVector_idx";
