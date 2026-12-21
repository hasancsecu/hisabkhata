const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

const BN_TO_EN_MAP: Record<string, string> = {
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

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

export function toEnglishDigits(value: string): string {
  return value.replace(/[০-৯]/g, (digit) => BN_TO_EN_MAP[digit] ?? digit);
}

export function formatDigits(value: string | number, useBengaliDigits = true): string {
  return useBengaliDigits ? toBengaliDigits(value) : String(value);
}

const indianNumberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export interface FormatBDTOptions {
  showSign?: boolean;
  includeSymbol?: boolean;
  alwaysShowDecimals?: boolean;
}

/**
 * Format integer minor units (paisa) as BDT currency string.
 * Avoids floating-point math by splitting whole taka and paisa with integer division.
 */
export function formatBDT(
  amountMinor: number,
  useBengaliDigits = true,
  options: FormatBDTOptions = {}
): string {
  const { showSign = false, includeSymbol = true, alwaysShowDecimals = false } = options;

  const safeMinor = Number.isFinite(amountMinor) ? Math.trunc(amountMinor) : 0;
  const isNegative = safeMinor < 0;
  const absMinor = Math.abs(safeMinor);

  const wholeTaka = Math.floor(absMinor / 100);
  const paisa = absMinor % 100;

  const formattedWhole = indianNumberFormatter.format(wholeTaka);
  const decimalPart =
    alwaysShowDecimals || paisa > 0 ? `.${String(paisa).padStart(2, "0")}` : "";

  const numberPart = formatDigits(`${formattedWhole}${decimalPart}`, useBengaliDigits);
  const sign = isNegative ? "-" : showSign && safeMinor > 0 ? "+" : "";
  const symbol = includeSymbol ? "৳ " : "";

  return `${sign}${symbol}${numberPart}`;
}

/**
 * Compact format for chart axis labels (e.g. ৳ ১০হ, ৳ ১.২ল)
 */
export function formatBDTCompact(amountMinor: number, useBengaliDigits = true): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.trunc(amountMinor) : 0;
  const isNegative = safeMinor < 0;
  const taka = Math.abs(safeMinor) / 100;
  const sign = isNegative ? "-" : "";

  let raw = "";
  if (taka >= 10000000) {
    raw = `${(taka / 10000000).toFixed(taka >= 100000000 ? 0 : 1).replace(/\.0$/, "")}কো`;
  } else if (taka >= 100000) {
    raw = `${(taka / 100000).toFixed(taka >= 1000000 ? 0 : 1).replace(/\.0$/, "")}ল`;
  } else if (taka >= 1000) {
    raw = `${(taka / 1000).toFixed(taka >= 10000 ? 0 : 1).replace(/\.0$/, "")}হ`;
  } else {
    raw = String(Math.round(taka));
  }

  return `${sign}৳${formatDigits(raw, useBengaliDigits)}`;
}

/**
 * Convert user-entered taka string (supports Bengali or English digits) into integer paisa.
 * Returns null if invalid. Uses string splitting to avoid floating-point drift.
 */
export function parseAmountToMinor(input: string): number | null {
  const cleaned = toEnglishDigits(input)
    .replace(/[৳,\s]/g, "")
    .trim();

  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [wholeStr, fracStr = ""] = cleaned.split(".");
  const whole = Number.parseInt(wholeStr, 10);
  const paisa = Number.parseInt(fracStr.padEnd(2, "0"), 10);

  if (!Number.isFinite(whole) || !Number.isFinite(paisa)) {
    return null;
  }

  const minor = whole * 100 + paisa;
  if (!Number.isSafeInteger(minor) || minor <= 0) {
    return null;
  }

  return minor;
}

/**
 * Convert integer minor units to plain editable decimal string (English digits for inputs).
 */
export function minorToInputString(amountMinor: number): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.trunc(amountMinor) : 0;
  const whole = Math.floor(Math.abs(safeMinor) / 100);
  const paisa = Math.abs(safeMinor) % 100;
  if (paisa === 0) return String(whole);
  return `${whole}.${String(paisa).padStart(2, "0")}`;
}
