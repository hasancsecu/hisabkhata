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

const ARITHMETIC_OP_REGEX = /[+\-*/×÷()]/;

/**
 * Normalize a user-entered amount/expression string (Bengali digits, ×/÷, currency symbol, commas).
 */
function normalizeAmountExpression(input: string): string {
  return toEnglishDigits(input)
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/[৳,\s]/g, "")
    .trim();
}

export function hasArithmeticOperators(input: string): boolean {
  const normalized = normalizeAmountExpression(input);
  return ARITHMETIC_OP_REGEX.test(normalized);
}

/**
 * Safely evaluate a basic arithmetic expression (+, -, *, /, parentheses) without eval().
 * Returns the numeric value in Taka, or null if invalid or division by zero occurs.
 */
export function evaluateAmountExpression(input: string): number | null {
  const expr = normalizeAmountExpression(input);
  if (!expr) return null;

  // Fast path for plain positive numbers to avoid any floating-point drift.
  if (/^\d+(\.\d{1,2})?$/.test(expr)) {
    const val = Number(expr);
    return Number.isFinite(val) ? val : null;
  }

  // Only allow digits, decimal points, operators, and parentheses.
  if (!/^[0-9.+\-*/()]+$/.test(expr)) {
    return null;
  }

  let pos = 0;

  const parseExpression = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;

    while (pos < expr.length && (expr[pos] === "+" || expr[pos] === "-")) {
      const op = expr[pos++];
      const right = parseTerm();
      if (right === null) return null;
      left = op === "+" ? left + right : left - right;
    }

    return left;
  };

  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;

    while (pos < expr.length && (expr[pos] === "*" || expr[pos] === "/")) {
      const op = expr[pos++];
      const right = parseFactor();
      if (right === null) return null;
      if (op === "/") {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }

    return left;
  };

  const parseFactor = (): number | null => {
    if (pos >= expr.length) return null;

    if (expr[pos] === "+" || expr[pos] === "-") {
      const sign = expr[pos++] === "-" ? -1 : 1;
      const inner = parseFactor();
      return inner === null ? null : sign * inner;
    }

    if (expr[pos] === "(") {
      pos++;
      const inner = parseExpression();
      if (inner === null || expr[pos] !== ")") return null;
      pos++;
      return inner;
    }

    const start = pos;
    let dotCount = 0;
    while (pos < expr.length && ((expr[pos] >= "0" && expr[pos] <= "9") || expr[pos] === ".")) {
      if (expr[pos] === ".") dotCount++;
      pos++;
    }

    if (pos === start || dotCount > 1) return null;
    const numStr = expr.slice(start, pos);
    if (numStr === ".") return null;
    const num = Number(numStr);
    return Number.isFinite(num) ? num : null;
  };

  const result = parseExpression();
  if (result === null || pos !== expr.length || !Number.isFinite(result)) {
    return null;
  }

  return result;
}

/**
 * Evaluate an expression and return an editable decimal string (e.g. "750" or "125.50"),
 * or null if the expression is invalid or <= 0.
 */
export function evaluateAmountToInputString(input: string): string | null {
  const minor = parseAmountToMinor(input);
  if (minor === null) return null;
  return minorToInputString(minor);
}

/**
 * Convert user-entered taka string or arithmetic expression (supports Bengali or English digits)
 * into integer paisa. Returns null if invalid.
 */
export function parseAmountToMinor(input: string): number | null {
  const cleaned = normalizeAmountExpression(input);
  if (!cleaned) return null;

  if (/^\d+(\.\d{1,2})?$/.test(cleaned)) {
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

  const evaluated = evaluateAmountExpression(cleaned);
  if (evaluated === null || evaluated <= 0) {
    return null;
  }

  const minor = Math.round(evaluated * 100);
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
