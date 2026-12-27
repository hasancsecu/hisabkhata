import { unstable_cache } from "next/cache";
import { CACHE_TAGS, safeRevalidateTag } from "./cache";
import { prisma } from "./prisma";
import { DHAKA_OFFSET, getDhakaDateParts } from "./timezone";

export const GOLDR_URL = "https://www.goldr.org/";
export const DEFAULT_GOLD_21K_OLD_SELL_BDT = 165322;
export const DEFAULT_SILVER_21K_BDT = 3091;
const FETCH_TIMEOUT_MS = 10_000;
const FETCH_MAX_ATTEMPTS = 2;
const CACHE_TTL_SECONDS = 300; // 5 minutes
const RETRY_STALE_MS = 20 * 60 * 1000; // 20 minutes if sourceUpdatedAt is not from today yet
const INTRADAY_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours to pick up intraday BAJUS updates

export interface MetalPriceSnapshot {
  gold21kOldSellBdt: number;
  silver21kBdt: number;
  sourceUrl: string;
  sourceUpdatedAt: string | null;
  fetchedAt: string;
  isLive: boolean;
}

const BN_TO_EN: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

function parseBdtInteger(raw: string): number | null {
  const en = raw.replace(/[০-৯]/g, (d) => BN_TO_EN[d] ?? d);
  const match = en.match(/৳\s*([\d,]+)/) ?? en.match(/([\d,]{3,})/);
  if (!match) return null;
  const num = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
}

export function parseGoldrHtml(html: string): {
  gold21kOldSellBdt: number;
  silver21kBdt: number;
  sourceUpdatedAt: string | null;
} {
  const tables = html.match(/<table[\s\S]*?<\/table>/gi) ?? [];

  let gold21kOldSellBdt: number | null = null;
  let silver21kBdt: number | null = null;

  for (const table of tables) {
    // 1. Gold table per vori with "পুরাতন বিক্রয় মূল্য (প্রতি ভরি)"
    if (
      gold21kOldSellBdt === null &&
      table.includes("পুরাতন বিক্রয় মূল্য") &&
      table.includes("প্রতি ভরি")
    ) {
      const rows = table.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
      for (const row of rows) {
        if (/21\s*Karat\s*Gold/i.test(row)) {
          const cells = row.match(/<td[\s\S]*?<\/td>/gi) ?? [];
          // Column 0: Gold Type, Column 1: Market Price, Column 2: পুরাতন বিক্রয় মূল্য
          const oldSellCell = cells[2];
          if (oldSellCell) {
            const parsed = parseBdtInteger(oldSellCell);
            if (parsed && parsed >= 50_000 && parsed <= 1_000_000) {
              gold21kOldSellBdt = parsed;
            }
          }
          break;
        }
      }
    }

    // 2. Silver table per vori with "চান্দি / রুপার দাম (প্রতি ভরি)"
    if (
      silver21kBdt === null &&
      table.includes("চান্দি") &&
      table.includes("প্রতি ভরি")
    ) {
      const rows = table.match(/<tr[\s\S]*?<\/tr>/gi) ?? [];
      for (const row of rows) {
        if (/21\s*Karat\s*Silver/i.test(row)) {
          const cells = row.match(/<td[\s\S]*?<\/td>/gi) ?? [];
          // Column 0: Silver Type, Column 1: চান্দি / রুপার দাম
          const priceCell = cells[1];
          if (priceCell) {
            const parsed = parseBdtInteger(priceCell);
            if (parsed && parsed >= 500 && parsed <= 50_000) {
              silver21kBdt = parsed;
            }
          }
          break;
        }
      }
    }
  }

  if (gold21kOldSellBdt === null || silver21kBdt === null) {
    throw new Error(
      `Failed to parse required prices from goldr.org (gold=${gold21kOldSellBdt}, silver=${silver21kBdt})`
    );
  }

  const timeMatch = html.match(/id=["']?timeupg["']?[^>]*>([^<]+)</i);
  const sourceUpdatedAt = timeMatch
    ? timeMatch[1].replace(/[।\s]+$/g, "").trim()
    : null;

  return {
    gold21kOldSellBdt,
    silver21kBdt,
    sourceUpdatedAt,
  };
}

async function fetchGoldrHtmlOnce(): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(GOLDR_URL, {
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "bn-BD,bn;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });

    if (!res.ok) {
      throw new Error(`goldr.org responded with HTTP ${res.status}`);
    }

    return await res.text();
  } finally {
    clearTimeout(timeout);
  }
}

export async function scrapeGoldrPrices(): Promise<{
  gold21kOldSellBdt: number;
  silver21kBdt: number;
  sourceUpdatedAt: string | null;
}> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= FETCH_MAX_ATTEMPTS; attempt++) {
    try {
      const html = await fetchGoldrHtmlOnce();
      return parseGoldrHtml(html);
    } catch (err) {
      lastError = err;
      if (attempt < FETCH_MAX_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to scrape goldr.org");
}

function isFetchedPriceFresh(
  existing: { fetchedAt: string; sourceUpdatedAt: string | null },
  now: Date = new Date()
): boolean {
  const fetchedMs = new Date(existing.fetchedAt).getTime();
  if (!Number.isFinite(fetchedMs)) return false;

  const ageMs = now.getTime() - fetchedMs;
  if (ageMs < 0) return true;

  const nowParts = getDhakaDateParts(now);
  const todayMidnightMs = new Date(
    `${nowParts.isoDate}T00:00:00.000${DHAKA_OFFSET}`
  ).getTime();
  const todayCutoffMs = new Date(
    `${nowParts.isoDate}T10:30:00.000${DHAKA_OFFSET}`
  ).getTime();

  const hasTodaySourceUpdate = Boolean(
    existing.sourceUpdatedAt?.trim().startsWith(nowParts.isoDate)
  );

  // If today's rate from goldr.org is already stored, refresh at most every 4 hours
  // (catches any afternoon/evening BAJUS revisions without scraping every page view).
  if (hasTodaySourceUpdate) {
    return ageMs < INTRADAY_TTL_MS;
  }

  // After 10:30 AM Dhaka, if we still only have a previous day's rate, retry after 20 min
  // (handles goldr.org publishing after 10:00 AM or a missed/delayed cron).
  if (now.getTime() >= todayCutoffMs) {
    return ageMs < RETRY_STALE_MS;
  }

  // Before 10:30 AM Dhaka, keep today's morning fetch for up to 4 hours.
  return fetchedMs >= todayMidnightMs && ageMs < INTRADAY_TTL_MS;
}

const getCachedLatestMetalPrice = unstable_cache(
  async () => {
    const existing = await prisma.metalPrice.findUnique({
      where: { id: "latest" },
    });
    if (!existing) return null;
    return {
      gold21kOldSellBdt: existing.gold21kOldSellBdt,
      silver21kBdt: existing.silver21kBdt,
      sourceUrl: existing.sourceUrl,
      sourceUpdatedAt: existing.sourceUpdatedAt,
      fetchedAt: existing.fetchedAt.toISOString(),
    };
  },
  ["metal-prices-latest"],
  {
    revalidate: CACHE_TTL_SECONDS,
    tags: [CACHE_TAGS.metalPrices()],
  }
);

export async function syncAndSaveMetalPrices(): Promise<MetalPriceSnapshot> {
  const scraped = await scrapeGoldrPrices();

  const saved = await prisma.metalPrice.upsert({
    where: { id: "latest" },
    update: {
      gold21kOldSellBdt: scraped.gold21kOldSellBdt,
      silver21kBdt: scraped.silver21kBdt,
      sourceUrl: GOLDR_URL,
      sourceUpdatedAt: scraped.sourceUpdatedAt,
      fetchedAt: new Date(),
    },
    create: {
      id: "latest",
      gold21kOldSellBdt: scraped.gold21kOldSellBdt,
      silver21kBdt: scraped.silver21kBdt,
      sourceUrl: GOLDR_URL,
      sourceUpdatedAt: scraped.sourceUpdatedAt,
      fetchedAt: new Date(),
    },
  });

  safeRevalidateTag(CACHE_TAGS.metalPrices());

  return {
    gold21kOldSellBdt: saved.gold21kOldSellBdt,
    silver21kBdt: saved.silver21kBdt,
    sourceUrl: saved.sourceUrl,
    sourceUpdatedAt: saved.sourceUpdatedAt,
    fetchedAt: saved.fetchedAt.toISOString(),
    isLive: true,
  };
}

export async function getLatestMetalPrices(): Promise<MetalPriceSnapshot> {
  try {
    const existing = await getCachedLatestMetalPrice();

    const isFresh = existing && isFetchedPriceFresh(existing);

    if (isFresh) {
      return {
        gold21kOldSellBdt: existing.gold21kOldSellBdt,
        silver21kBdt: existing.silver21kBdt,
        sourceUrl: existing.sourceUrl,
        sourceUpdatedAt: existing.sourceUpdatedAt,
        fetchedAt: existing.fetchedAt,
        isLive: true,
      };
    }

    // Auto-refresh once a day if missing or stale (> 24h)
    try {
      return await syncAndSaveMetalPrices();
    } catch (scrapeErr) {
      console.error("getLatestMetalPrices auto-refresh error:", scrapeErr);
      if (existing) {
        return {
          gold21kOldSellBdt: existing.gold21kOldSellBdt,
          silver21kBdt: existing.silver21kBdt,
          sourceUrl: existing.sourceUrl,
          sourceUpdatedAt: existing.sourceUpdatedAt,
          fetchedAt: existing.fetchedAt,
          isLive: false,
        };
      }
    }
  } catch (dbErr) {
    console.error("getLatestMetalPrices DB error:", dbErr);
  }

  return {
    gold21kOldSellBdt: DEFAULT_GOLD_21K_OLD_SELL_BDT,
    silver21kBdt: DEFAULT_SILVER_21K_BDT,
    sourceUrl: GOLDR_URL,
    sourceUpdatedAt: null,
    fetchedAt: new Date().toISOString(),
    isLive: false,
  };
}
