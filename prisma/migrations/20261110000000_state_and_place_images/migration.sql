-- State banner photos + a "places" table (tourist attractions & universities) with photo credits.
-- Guarded so it is safe to run twice. Photos are never shown until a human approves them.

DO $$ BEGIN
  CREATE TYPE "ImageStatus" AS ENUM ('NONE', 'PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "PlaceKind" AS ENUM ('ATTRACTION', 'UNIVERSITY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE "states"
  ADD COLUMN IF NOT EXISTS "imageUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "imageCredit" TEXT,
  ADD COLUMN IF NOT EXISTS "imageLicense" TEXT,
  ADD COLUMN IF NOT EXISTS "imageSourceUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "imageStatus" "ImageStatus" NOT NULL DEFAULT 'NONE';

CREATE TABLE IF NOT EXISTS "places" (
    "id" TEXT NOT NULL,
    "stateId" TEXT NOT NULL,
    "kind" "PlaceKind" NOT NULL,
    "name" TEXT NOT NULL,
    "imageUrl" TEXT,
    "imageCredit" TEXT,
    "imageLicense" TEXT,
    "imageSourceUrl" TEXT,
    "imageStatus" "ImageStatus" NOT NULL DEFAULT 'NONE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "places_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "places_stateId_kind_name_key" ON "places"("stateId", "kind", "name");
CREATE INDEX IF NOT EXISTS "places_stateId_idx" ON "places"("stateId");

DO $$ BEGIN
  ALTER TABLE "places" ADD CONSTRAINT "places_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "states"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
