-- GeoNaija SI teaching engine: learning memory. Purely additive; reuses learning_profiles and mastery_records.
-- Why a migration: the existing columns cannot express (1) a privacy switch for storing progress, (2) the topic a student
-- is currently learning, (3) the mistakes seen on a topic, or (4) when a topic was completed. Everything else
-- (scores, attempts, streaks, review dates, level) already exists and is reused unchanged.
-- Guarded, so re-running it is safe.

ALTER TABLE "learning_profiles"
  ADD COLUMN IF NOT EXISTS "trackProgress" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "currentSubject" TEXT,
  ADD COLUMN IF NOT EXISTS "currentTopic" TEXT;

ALTER TABLE "mastery_records"
  ADD COLUMN IF NOT EXISTS "misconceptions" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "completedAt" TIMESTAMP(3);
