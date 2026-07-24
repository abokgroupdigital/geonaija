-- AlterTable
ALTER TABLE "resources" ADD COLUMN     "imageCredit" TEXT,
ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "states" ADD COLUMN     "governorPhotoCredit" TEXT,
ADD COLUMN     "governorPhotoUrl" TEXT;
