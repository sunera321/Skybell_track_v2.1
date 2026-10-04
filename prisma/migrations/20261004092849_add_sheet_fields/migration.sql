-- AlterTable
ALTER TABLE "Site" ADD COLUMN     "emailToMb" TEXT,
ADD COLUMN     "quotationNote" TEXT,
ADD COLUMN     "uatStatus" TEXT;

-- AlterTable
ALTER TABLE "TravelExpense" ADD COLUMN     "fromLocation" TEXT,
ADD COLUMN     "toLocation" TEXT,
ADD COLUMN     "transportMode" TEXT,
ADD COLUMN     "tripId" TEXT,
ADD COLUMN     "type" TEXT;
