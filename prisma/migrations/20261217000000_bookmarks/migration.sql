-- Saved pages ("bookmarks") for signed-in users. Purely additive and idempotent.
CREATE TABLE IF NOT EXISTS "bookmarks" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "bookmarks_profileId_path_key" ON "bookmarks"("profileId", "path");
CREATE INDEX IF NOT EXISTS "bookmarks_profileId_createdAt_idx" ON "bookmarks"("profileId", "createdAt");

DO $$
BEGIN
  ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
