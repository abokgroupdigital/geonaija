-- State geography & provenance. Purely additive: no existing column, row or table is changed or dropped.
-- Every statement is idempotent so a partially applied run can be repeated safely.

ALTER TABLE "states"
  ADD COLUMN IF NOT EXISTS "populationYear" INTEGER,
  ADD COLUMN IF NOT EXISTS "populationBasis" TEXT,
  ADD COLUMN IF NOT EXISTS "populationSource" TEXT,
  ADD COLUMN IF NOT EXISTS "populationSourceUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "populationVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "landAreaSource" TEXT,
  ADD COLUMN IF NOT EXISTS "landAreaVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "majorTowns" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "neighbouringStates" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "editorialNotes" TEXT;

CREATE TABLE IF NOT EXISTS "local_government_areas" (
  "id" SERIAL NOT NULL,
  "stateId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "headquarters" TEXT,
  "note" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "local_government_areas_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "local_government_areas_stateId_name_key" ON "local_government_areas"("stateId", "name");
CREATE INDEX IF NOT EXISTS "local_government_areas_stateId_sortOrder_idx" ON "local_government_areas"("stateId", "sortOrder");

CREATE TABLE IF NOT EXISTS "state_faqs" (
  "id" SERIAL NOT NULL,
  "stateId" TEXT NOT NULL,
  "question" TEXT NOT NULL,
  "answer" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isPublished" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "state_faqs_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "state_faqs_stateId_question_key" ON "state_faqs"("stateId", "question");

CREATE TABLE IF NOT EXISTS "state_references" (
  "id" SERIAL NOT NULL,
  "stateId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "publisher" TEXT,
  "url" TEXT,
  "accessedOn" TIMESTAMP(3),
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "state_references_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "state_references_stateId_label_key" ON "state_references"("stateId", "label");

DO $$ BEGIN
  ALTER TABLE "local_government_areas" ADD CONSTRAINT "local_government_areas_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "states"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "state_faqs" ADD CONSTRAINT "state_faqs_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "states"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "state_references" ADD CONSTRAINT "state_references_stateId_fkey" FOREIGN KEY ("stateId") REFERENCES "states"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
