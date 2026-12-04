-- GeoNaija SI homepage discovery cards: one editable row per card. Purely additive (new enum + new table).
-- Guarded so re-running it on a database that already has them is safe.

DO $$ BEGIN
  CREATE TYPE "HomepageCategory" AS ENUM ('ATLAS', 'RESOURCES', 'UNIVERSITIES', 'TOURISM');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "homepage_assets" (
  "id" TEXT NOT NULL,
  "category" "HomepageCategory" NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "imageUrl" TEXT,
  "storagePath" TEXT,
  "altText" TEXT,
  "imageCredit" TEXT,
  "imageLicense" TEXT,
  "sourceUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "updatedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "homepage_assets_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "homepage_assets_category_key" ON "homepage_assets"("category");
CREATE INDEX IF NOT EXISTS "homepage_assets_isActive_displayOrder_idx" ON "homepage_assets"("isActive", "displayOrder");
