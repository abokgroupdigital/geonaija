-- State profile v2: purely additive (new nullable columns / empty-array defaults, two new enum values).
-- Nothing is dropped, renamed or rewritten, so existing rows and routes keep working unchanged.
-- Every statement is guarded, so re-running it on a database that already has the columns is safe.

ALTER TYPE "PlaceKind" ADD VALUE IF NOT EXISTS 'FESTIVAL';
ALTER TYPE "PlaceKind" ADD VALUE IF NOT EXISTS 'INDUSTRY';

ALTER TABLE "states"
  ADD COLUMN IF NOT EXISTS "governorTitle" TEXT,
  ADD COLUMN IF NOT EXISTS "deputyGovernorName" TEXT,
  ADD COLUMN IF NOT EXISTS "slogan" TEXT,
  ADD COLUMN IF NOT EXISTS "lgaCount" INTEGER,
  ADD COLUMN IF NOT EXISTS "senatorialDistricts" INTEGER,
  ADD COLUMN IF NOT EXISTS "officialWebsite" TEXT,
  ADD COLUMN IF NOT EXISTS "industries" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "majorRoads" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "airports" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "railways" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "waterways" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "governmentOffices" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "imageAlt" TEXT;

ALTER TABLE "resources"
  ADD COLUMN IF NOT EXISTS "imageLicense" TEXT,
  ADD COLUMN IF NOT EXISTS "imageSourceUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "imageAlt" TEXT;

ALTER TABLE "places" ADD COLUMN IF NOT EXISTS "imageAlt" TEXT;
