import { formatDigits } from "./currency";

export const DHAKA_TIMEZONE = "Asia/Dhaka";
export const DHAKA_OFFSET = "+06:00";

export const BN_MONTHS = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
] as const;

export const BN_MONTHS_SHORT = [
  "জানু",
  "ফেব",
  "মার্চ",
  "এপ্রি",
  "মে",
  "জুন",
  "জুলাই",
  "আগ",
  "সেপ্টে",
  "অক্টো",
  "নভে",
  "ডিসে",
] as const;

export const BN_WEEKDAYS = [
  "রবিবার",
  "সোমবার",
  "মঙ্গলবার",
  "বুধবার",
  "বৃহস্পতিবার",
  "শুক্রবার",
  "শনিবার",
] as const;

export type ReportMode = "day" | "month" | "year";

export interface DhakaDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number;
  minute: number;
  weekday: number; // 0 = Sun .. 6 = Sat
  isoDate: string; // YYYY-MM-DD
  isoMonth: string; // YYYY-MM
  isoYear: string; // YYYY
}

const dhakaPartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: DHAKA_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getDhakaDateParts(date: Date = new Date()): DhakaDateParts {
  const parts = dhakaPartsFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = part.value;
  }

  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour === "24" ? "0" : map.hour);
  const minute = Number(map.minute);
  const weekday = WEEKDAY_MAP[map.weekday ?? "Sun"] ?? 0;

  const isoYear = String(year).padStart(4, "0");
  const isoMonth = `${isoYear}-${String(month).padStart(2, "0")}`;
  const isoDate = `${isoMonth}-${String(day).padStart(2, "0")}`;

  return { year, month, day, hour, minute, weekday, isoDate, isoMonth, isoYear };
}

export function getTodayDhakaISO(): string {
  return getDhakaDateParts(new Date()).isoDate;
}

export function getCurrentMonthDhakaISO(): string {
  return getDhakaDateParts(new Date()).isoMonth;
}

export function getCurrentYearDhakaISO(): string {
  return getDhakaDateParts(new Date()).isoYear;
}

/**
 * Parse a YYYY-MM-DD (or YYYY-MM-DDTHH:mm) input string as an instant in Asia/Dhaka (+06:00).
 */
export function parseDhakaDateInput(dateStr: string, defaultTime = "12:00:00"): Date {
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T${defaultTime}${DHAKA_OFFSET}`);
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}:00${DHAKA_OFFSET}`);
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export interface DhakaPeriodRange {
  mode: ReportMode;
  value: string;
  startUtc: Date;
  endUtc: Date; // exclusive
  labelBn: string;
  year: number;
  month: number;
  day: number;
}

/**
 * Compute exact UTC [startUtc, endUtc) boundaries for a day, month, or year in Asia/Dhaka (+06:00).
 */
export function getDhakaPeriodRange(
  mode: ReportMode,
  rawValue?: string | null,
  useBengaliDigits = true
): DhakaPeriodRange {
  const nowParts = getDhakaDateParts(new Date());

  if (mode === "day") {
    const match = rawValue?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    let year = match ? Number(match[1]) : nowParts.year;
    let month = match ? Number(match[2]) : nowParts.month;
    let day = match ? Number(match[3]) : nowParts.day;
    const validMonthInit = Math.min(12, Math.max(1, month));
    const maxDay = getDaysInMonth(year, validMonthInit);
    const validDayInit = Math.min(maxDay, Math.max(1, day));
    let iso = `${String(year).padStart(4, "0")}-${String(validMonthInit).padStart(2, "0")}-${String(validDayInit).padStart(2, "0")}`;
    if (iso > nowParts.isoDate) {
      year = nowParts.year;
      month = nowParts.month;
      day = nowParts.day;
      iso = nowParts.isoDate;
    }
    const validMonth = Math.min(12, Math.max(1, month));
    const validDay = Math.min(getDaysInMonth(year, validMonth), Math.max(1, day));
    const startUtc = new Date(`${iso}T00:00:00.000${DHAKA_OFFSET}`);
    const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);

    const startParts = getDhakaDateParts(startUtc);
    const labelBn = `${formatDigits(validDay, useBengaliDigits)} ${BN_MONTHS[validMonth - 1]} ${formatDigits(year, useBengaliDigits)}, ${BN_WEEKDAYS[startParts.weekday]}`;

    return {
      mode,
      value: iso,
      startUtc,
      endUtc,
      labelBn,
      year,
      month: validMonth,
      day: validDay,
    };
  }

  if (mode === "year") {
    const match = rawValue?.match(/^(\d{4})$/);
    const year = match ? Number(match[1]) : nowParts.year;
    const validYear = Math.min(nowParts.year, Math.max(2000, year));
    const iso = String(validYear).padStart(4, "0");
    const nextIso = String(validYear + 1).padStart(4, "0");

    const startUtc = new Date(`${iso}-01-01T00:00:00.000${DHAKA_OFFSET}`);
    const endUtc = new Date(`${nextIso}-01-01T00:00:00.000${DHAKA_OFFSET}`);

    return {
      mode,
      value: iso,
      startUtc,
      endUtc,
      labelBn: `${formatDigits(validYear, useBengaliDigits)} সাল`,
      year: validYear,
      month: 1,
      day: 1,
    };
  }

  // Default: month
  const match = rawValue?.match(/^(\d{4})-(\d{2})$/);
  let year = match ? Number(match[1]) : nowParts.year;
  let month = match ? Number(match[2]) : nowParts.month;
  let validMonth = Math.min(12, Math.max(1, month));
  let iso = `${String(year).padStart(4, "0")}-${String(validMonth).padStart(2, "0")}`;
  if (iso > nowParts.isoMonth) {
    year = nowParts.year;
    month = nowParts.month;
    validMonth = month;
    iso = nowParts.isoMonth;
  }

  const nextYear = validMonth === 12 ? year + 1 : year;
  const nextMonth = validMonth === 12 ? 1 : validMonth + 1;
  const nextIso = `${String(nextYear).padStart(4, "0")}-${String(nextMonth).padStart(2, "0")}`;

  const startUtc = new Date(`${iso}-01T00:00:00.000${DHAKA_OFFSET}`);
  const endUtc = new Date(`${nextIso}-01T00:00:00.000${DHAKA_OFFSET}`);

  return {
    mode: "month",
    value: iso,
    startUtc,
    endUtc,
    labelBn: `${BN_MONTHS[validMonth - 1]} ${formatDigits(year, useBengaliDigits)}`,
    year,
    month: validMonth,
    day: 1,
  };
}

export function shiftPeriodValue(mode: ReportMode, value: string, delta: number): string {
  const range = getDhakaPeriodRange(mode, value);
  if (mode === "day") {
    const shifted = new Date(range.startUtc.getTime() + delta * 24 * 60 * 60 * 1000);
    return getDhakaDateParts(shifted).isoDate;
  }
  if (mode === "year") {
    return String(range.year + delta);
  }
  const totalMonths = range.year * 12 + (range.month - 1) + delta;
  const newYear = Math.floor(totalMonths / 12);
  const newMonth = (totalMonths % 12) + 1;
  return `${String(newYear).padStart(4, "0")}-${String(newMonth).padStart(2, "0")}`;
}

export function formatDhakaDate(
  date: Date | string,
  useBengaliDigits = true,
  includeWeekday = false
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = getDhakaDateParts(d);
  const base = `${formatDigits(parts.day, useBengaliDigits)} ${BN_MONTHS[parts.month - 1]} ${formatDigits(parts.year, useBengaliDigits)}`;
  return includeWeekday ? `${base}, ${BN_WEEKDAYS[parts.weekday]}` : base;
}

export function formatDhakaDateShort(date: Date | string, useBengaliDigits = true): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = getDhakaDateParts(d);
  return `${formatDigits(parts.day, useBengaliDigits)} ${BN_MONTHS_SHORT[parts.month - 1]}`;
}

export function formatDhakaTime(date: Date | string, useBengaliDigits = true): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = getDhakaDateParts(d);
  const period = parts.hour < 12 ? "সকাল" : parts.hour < 16 ? "দুপুর" : parts.hour < 18 ? "বিকাল" : parts.hour < 20 ? "সন্ধ্যা" : "রাত";
  const h12 = parts.hour % 12 === 0 ? 12 : parts.hour % 12;
  const min = String(parts.minute).padStart(2, "0");
  return `${period} ${formatDigits(`${h12}:${min}`, useBengaliDigits)}`;
}

export function toDhakaISODate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return getDhakaDateParts(d).isoDate;
}

export function isOverdueInDhaka(dueDate: Date | string | null | undefined): boolean {
  if (!dueDate) return false;
  const dueIso = toDhakaISODate(dueDate);
  const todayIso = getTodayDhakaISO();
  return dueIso < todayIso;
}
