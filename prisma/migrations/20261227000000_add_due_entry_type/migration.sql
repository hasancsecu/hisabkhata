-- Additive zero-data-loss migration to track additional due amounts on an existing DueRecord
DO $$ BEGIN
  CREATE TYPE "DueEntryType" AS ENUM ('PAYMENT', 'ADDITION');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "DuePayment"
  ADD COLUMN IF NOT EXISTS "entryType" "DueEntryType" NOT NULL DEFAULT 'PAYMENT';
