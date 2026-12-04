-- Student privacy control for the GeoNaija SI tutor: a learner can switch progress tracking off.
-- Additive and safe: existing rows default to tracking ON (the tutor only records for signed-in students).
ALTER TABLE "learning_profiles" ADD COLUMN "trackProgress" BOOLEAN NOT NULL DEFAULT true;
