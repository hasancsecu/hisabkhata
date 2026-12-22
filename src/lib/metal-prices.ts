import { unstable_cache } from "next/cache";
import { CACHE_TAGS, safeRevalidateTag } from "./cache";
import { prisma } from "./prisma";

export const GOLDR_URL = "https://www.goldr.org/";
export const DEFAULT_GOLD_21K_OLD_SELL_BDT = 165322;
export const DEFAULT_SILVER_21K_BDT = 3091;
const STALE_MS = 24 * 60 * 60 * 1000; // 24 hours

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

export async function scrapeGoldrPrices(): Promise<{
  gold21kOldSellBdt: number;
  silver21kBdt: number;
  sourceUpdatedAt: string | null;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const res = await fetch(GOLDR_URL, {
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; HisabKhataBot/1.0; +https://hisabkhata-ruby.vercel.app)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!res.ok) {
      throw new Error(`goldr.org responded with HTTP ${res.status}`);
    }

    const html = await res.text();
    return parseGoldrHtml(html);
  } finally {
    clearTimeout(timeout);
  }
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
    revalidate: 3600,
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

    const isFresh =
      existing && Date.now() - new Date(existing.fetchedAt).getTime() < STALE_MS;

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
