-- CreateEnum
CREATE TYPE "GeopoliticalZone" AS ENUM ('NORTH_CENTRAL', 'NORTH_EAST', 'NORTH_WEST', 'SOUTH_EAST', 'SOUTH_SOUTH', 'SOUTH_WEST');

-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('MINERAL', 'AGRICULTURAL', 'OTHER');

-- CreateTable
CREATE TABLE "states" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "capital" TEXT NOT NULL,
    "geopoliticalZone" "GeopoliticalZone" NOT NULL,
    "dateCreated" TEXT NOT NULL,
    "population" INTEGER NOT NULL,
    "landAreaKm2" DOUBLE PRECISION NOT NULL,
    "governorName" TEXT,
    "governorProfile" TEXT,
    "history" TEXT,
    "contactAddress" TEXT,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "tourismOverview" TEXT,
    "touristAttractions" TEXT[],
    "agricultureOverview" TEXT,
    "mainCrops" TEXT[],
    "investmentOverview" TEXT,
    "keySectors" TEXT[],
    "infrastructureOverview" TEXT,
    "notableInstitutions" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resources" (
    "id" SERIAL NOT NULL,
    "stateId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "ResourceType" NOT NULL,
    "description" TEXT,
    "discoveryHistory" TEXT,
    "economicImportance" TEXT,
    "industrialUses" TEXT,
    "locationWithinState" TEXT,

    CONSTRAINT "resources_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "states_name_key" ON "states"("name");

-- AddForeignKey
ALTER TABLE "resources" ADD CONSTRAINT "resources_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "states"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
