import { TRANSACTION_TYPE_LABELS } from "./constants";
import { formatDigits, minorToInputString } from "./currency";
import { formatDhakaDate, formatDhakaTime } from "./timezone";
import type { TransactionType } from "@prisma/client";

export interface CsvTransactionRow {
  occurredAt: Date;
  type: TransactionType;
  categoryName: string | null;
  amountMinor: number;
  note: string;
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, " ");
  // Guard against spreadsheet formula injection
  const neutralized = /^[=+\-@\t\r]/.test(safe) ? `'${safe}` : safe;
  if (/[",]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

/**
 * Generates UTF-8 BOM CSV with Bengali headers so Excel opens Bengali text cleanly.
 */
export function buildTransactionsCsv(
  rows: CsvTransactionRow[],
  options: { useBengaliDigits: boolean; periodLabel: string }
): string {
  const { useBengaliDigits, periodLabel } = options;

  const headers = ["তারিখ", "সময়", "ধরন", "ক্যাটাগরি", "পরিমাণ (৳)", "নোট"];

  let totalIncome = 0;
  let totalExpense = 0;

  const dataLines = rows.map((row) => {
    if (row.type === "INCOME") totalIncome += row.amountMinor;
    else totalExpense += row.amountMinor;

    const amountStr = formatDigits(minorToInputString(row.amountMinor), useBengaliDigits);
    return [
      formatDhakaDate(row.occurredAt, useBengaliDigits),
      formatDhakaTime(row.occurredAt, useBengaliDigits),
      TRANSACTION_TYPE_LABELS[row.type],
      row.categoryName ?? "ক্যাটাগরিবিহীন",
      amountStr,
      row.note,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const netMinor = totalIncome - totalExpense;
  const summaryLines = [
    "",
    ["সময়কাল", periodLabel].map(escapeCsvCell).join(","),
    [
      "মোট আয় (৳)",
      formatDigits(minorToInputString(totalIncome), useBengaliDigits),
    ]
      .map(escapeCsvCell)
      .join(","),
    [
      "মোট ব্যয় (৳)",
      formatDigits(minorToInputString(totalExpense), useBengaliDigits),
    ]
      .map(escapeCsvCell)
      .join(","),
    [
      "নিট ব্যালেন্স (৳)",
      `${netMinor < 0 ? "-" : ""}${formatDigits(minorToInputString(Math.abs(netMinor)), useBengaliDigits)}`,
    ]
      .map(escapeCsvCell)
      .join(","),
  ];

  // UTF-8 BOM (\uFEFF) ensures Microsoft Excel decodes Bengali characters properly
  return `\uFEFF${[headers.map(escapeCsvCell).join(","), ...dataLines, ...summaryLines].join("\r\n")}`;
}
