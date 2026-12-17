-- Friend referrals: one shareable code per member, and a record of who joined through whose link.
-- Purely additive (new tables only) and idempotent.
CREATE TABLE IF NOT EXISTS "referral_codes" (
  "id" TEXT NOT NULL,
  "profileId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "referral_codes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "referral_codes_profileId_key" ON "referral_codes"("profileId");
CREATE UNIQUE INDEX IF NOT EXISTS "referral_codes_code_key" ON "referral_codes"("code");

CREATE TABLE IF NOT EXISTS "referral_signups" (
  "id" TEXT NOT NULL,
  "referrerId" TEXT NOT NULL,
  "referredId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "referral_signups_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "referral_signups_referredId_key" ON "referral_signups"("referredId");
CREATE INDEX IF NOT EXISTS "referral_signups_referrerId_idx" ON "referral_signups"("referrerId");

DO $$
BEGIN
  ALTER TABLE "referral_codes" ADD CONSTRAINT "referral_codes_profileId_fkey"
    FOREIGN KEY ("profileId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "referral_signups" ADD CONSTRAINT "referral_signups_referrerId_fkey"
    FOREIGN KEY ("referrerId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "referral_signups" ADD CONSTRAINT "referral_signups_referredId_fkey"
    FOREIGN KEY ("referredId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
