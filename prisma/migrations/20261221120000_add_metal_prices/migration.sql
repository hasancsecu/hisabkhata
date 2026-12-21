-- Additive zero-data-loss migration for daily gold & silver prices from goldr.org
CREATE TABLE IF NOT EXISTS "MetalPrice" (
  "id" TEXT NOT NULL DEFAULT 'latest',
  "gold21kOldSellBdt" INTEGER NOT NULL,
  "silver21kBdt" INTEGER NOT NULL,
  "sourceUrl" TEXT NOT NULL DEFAULT 'https://www.goldr.org/',
  "sourceUpdatedAt" TEXT,
  "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MetalPrice_pkey" PRIMARY KEY ("id")
);
