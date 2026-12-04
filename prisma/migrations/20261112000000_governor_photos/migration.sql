-- Governor portraits: licence + source + approval status, tied to the governor's name.
-- Guarded so it is safe to run twice. A photo is only shown when approved AND still matching the current governor.
ALTER TABLE "states"
  ADD COLUMN IF NOT EXISTS "governorPhotoLicense" TEXT,
  ADD COLUMN IF NOT EXISTS "governorPhotoSourceUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "governorPhotoStatus" "ImageStatus" NOT NULL DEFAULT 'NONE',
  ADD COLUMN IF NOT EXISTS "governorPhotoFor" TEXT;
