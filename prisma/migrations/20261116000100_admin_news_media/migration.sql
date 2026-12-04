ALTER TABLE "places"
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "location" TEXT,
  ADD COLUMN IF NOT EXISTS "gpsCoords" TEXT,
  ADD COLUMN IF NOT EXISTS "website" TEXT,
  ADD COLUMN IF NOT EXISTS "operatingHours" TEXT,
  ADD COLUMN IF NOT EXISTS "admissionFee" TEXT;

CREATE TABLE IF NOT EXISTS "news_articles" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "summary" TEXT,
  "category" TEXT NOT NULL,
  "stateId" TEXT,
  "imageUrl" TEXT,
  "source" TEXT,
  "sourceUrl" TEXT,
  "author" TEXT,
  "isBreaking" BOOLEAN NOT NULL DEFAULT false,
  "isPinned" BOOLEAN NOT NULL DEFAULT false,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "news_articles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "news_articles_slug_key" ON "news_articles"("slug");
CREATE INDEX IF NOT EXISTS "news_articles_isPublished_publishedAt_idx" ON "news_articles"("isPublished","publishedAt");
CREATE INDEX IF NOT EXISTS "news_articles_category_idx" ON "news_articles"("category");
CREATE INDEX IF NOT EXISTS "news_articles_stateId_idx" ON "news_articles"("stateId");

CREATE TABLE IF NOT EXISTS "media_items" (
  "id" TEXT NOT NULL,
  "filename" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "altText" TEXT,
  "dimensions" TEXT,
  "fileSize" INTEGER,
  "photographer" TEXT,
  "license" TEXT,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "media_items_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "media_items_category_createdAt_idx" ON "media_items"("category","createdAt");

CREATE TABLE IF NOT EXISTS "branding_config" (
  "id" TEXT NOT NULL,
  "siteName" TEXT NOT NULL DEFAULT 'GeoNaija',
  "siteDescription" TEXT NOT NULL DEFAULT 'Explore Nigeria',
  "primaryColor" TEXT NOT NULL DEFAULT '#10B981',
  "secondaryColor" TEXT NOT NULL DEFAULT '#047857',
  "logoLightUrl" TEXT,
  "logoDarkUrl" TEXT,
  "faviconUrl" TEXT,
  "contactEmail" TEXT,
  "phoneNumber" TEXT,
  "socialLinks" JSONB,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "branding_config_pkey" PRIMARY KEY ("id")
);
