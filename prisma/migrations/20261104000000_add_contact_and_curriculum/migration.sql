-- These two models existed in the app code but were never migrated (and sat
-- inside a malformed schema block). Everything is guarded with IF NOT EXISTS so
-- this migration is safe on databases where they were already created via
-- `prisma db push`.

DO $$ BEGIN
  CREATE TYPE "CurriculumLevel" AS ENUM ('JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "CurriculumTerm" AS ENUM ('FIRST', 'SECOND', 'THIRD');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "ContactMessage" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CurriculumTopic" (
    "id" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "level" "CurriculumLevel" NOT NULL,
    "term" "CurriculumTerm" NOT NULL,
    "week" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'NERDC Scheme of Work, 2025',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CurriculumTopic_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CurriculumTopic_subject_level_term_week_key"
  ON "CurriculumTopic"("subject", "level", "term", "week");
