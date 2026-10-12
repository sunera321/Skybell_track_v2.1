-- Branches: each business (Skybell, Havelock - Telecom, ...) only sees its own
-- data. Everything that exists today belongs to the original "Skybell" branch.

-- CreateTable
CREATE TABLE "Branch" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Branch_name_key" ON "Branch"("name");

INSERT INTO "Branch" ("id", "name") VALUES ('skybell', 'Skybell');

-- AlterTable: add, backfill, then require
ALTER TABLE "User" ADD COLUMN "branchId" TEXT;
UPDATE "User" SET "branchId" = 'skybell';
ALTER TABLE "User" ALTER COLUMN "branchId" SET NOT NULL;

ALTER TABLE "Site" ADD COLUMN "branchId" TEXT;
UPDATE "Site" SET "branchId" = 'skybell';
ALTER TABLE "Site" ALTER COLUMN "branchId" SET NOT NULL;

ALTER TABLE "TravelExpense" ADD COLUMN "branchId" TEXT;
UPDATE "TravelExpense" SET "branchId" = 'skybell';
ALTER TABLE "TravelExpense" ALTER COLUMN "branchId" SET NOT NULL;

ALTER TABLE "AuditLog" ADD COLUMN "branchId" TEXT;
UPDATE "AuditLog" SET "branchId" = 'skybell';

-- CreateIndex
CREATE INDEX "AuditLog_branchId_idx" ON "AuditLog"("branchId");

-- CreateIndex
CREATE INDEX "Site_branchId_idx" ON "Site"("branchId");

-- CreateIndex
CREATE INDEX "TravelExpense_branchId_idx" ON "TravelExpense"("branchId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Site" ADD CONSTRAINT "Site_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TravelExpense" ADD CONSTRAINT "TravelExpense_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
