-- Government House photo (shown under each state's contact address). Purely additive and idempotent.
ALTER TABLE "states"
  ADD COLUMN IF NOT EXISTS "governmentHousePhotoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "governmentHousePhotoCredit" TEXT,
  ADD COLUMN IF NOT EXISTS "governmentHousePhotoLicense" TEXT,
  ADD COLUMN IF NOT EXISTS "governmentHousePhotoSourceUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "governmentHousePhotoStatus" "ImageStatus" NOT NULL DEFAULT 'NONE';
