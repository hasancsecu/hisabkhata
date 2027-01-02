-- Additive zero-data-loss migration for AdminEmailLog table

CREATE TABLE IF NOT EXISTS "AdminEmailLog" (
  "id" TEXT NOT NULL,
  "sentById" TEXT NOT NULL,
  "recipientId" TEXT,
  "recipientEmail" TEXT NOT NULL,
  "recipientName" TEXT NOT NULL,
  "targetMode" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'SENT',
  "errorMessage" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "AdminEmailLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AdminEmailLog_createdAt_idx" ON "AdminEmailLog"("createdAt");
CREATE INDEX IF NOT EXISTS "AdminEmailLog_recipientEmail_idx" ON "AdminEmailLog"("recipientEmail");
CREATE INDEX IF NOT EXISTS "AdminEmailLog_sentById_idx" ON "AdminEmailLog"("sentById");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'AdminEmailLog_sentById_fkey'
  ) THEN
    ALTER TABLE "AdminEmailLog"
      ADD CONSTRAINT "AdminEmailLog_sentById_fkey"
      FOREIGN KEY ("sentById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'AdminEmailLog_recipientId_fkey'
  ) THEN
    ALTER TABLE "AdminEmailLog"
      ADD CONSTRAINT "AdminEmailLog_recipientId_fkey"
      FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
