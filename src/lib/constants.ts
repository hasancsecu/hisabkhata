import type { DueDirection, DueStatus, InvestmentType, TransactionType } from "@prisma/client";

export const APP_NAME = "হিসাবখাতা";
export const APP_TAGLINE = "ব্যক্তিগত আয়-ব্যয় ও বাকি/দেনা হিসাব";

/**
 * Fixed 3-color semantic system for all categories:
 * - Income: Green (#10b981)
 * - Expense: Red (#ef4444)
 * - Investment: Indigo (#6366f1)
 */
export const CATEGORY_FIXED_COLORS = {
  INCOME: "#10b981",
  EXPENSE: "#ef4444",
  INVESTMENT: "#6366f1",
} as const;

export interface DefaultCategorySeed {
  name: string;
  type: TransactionType;
  color: string;
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  // আয় (Income — Green)
  { name: "বেতন", type: "INCOME", color: CATEGORY_FIXED_COLORS.INCOME },
  { name: "ব্যবসা", type: "INCOME", color: CATEGORY_FIXED_COLORS.INCOME },
  { name: "ফ্রিল্যান্সিং", type: "INCOME", color: CATEGORY_FIXED_COLORS.INCOME },
  { name: "বোনাস ও উপহার", type: "INCOME", color: CATEGORY_FIXED_COLORS.INCOME },
  { name: "বিনিয়োগ লভ্যাংশ", type: "INCOME", color: CATEGORY_FIXED_COLORS.INCOME },
  { name: "অন্যান্য আয়", type: "INCOME", color: CATEGORY_FIXED_COLORS.INCOME },

  // ব্যয় (Expense — Red)
  { name: "বাজার", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "বাসা ভাড়া", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "যাতায়াত", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "বিল (বিদ্যুৎ/গ্যাস/পানি)", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "ইন্টারনেট ও মোবাইল", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "চিকিৎসা", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "শিক্ষা", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "খাবার ও রেস্টুরেন্ট", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "কেনাকাটা", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
  { name: "অন্যান্য ব্যয়", type: "EXPENSE", color: CATEGORY_FIXED_COLORS.EXPENSE },
];

export const CATEGORY_COLOR_PALETTE = [
  CATEGORY_FIXED_COLORS.INCOME,
  CATEGORY_FIXED_COLORS.EXPENSE,
  CATEGORY_FIXED_COLORS.INVESTMENT,
] as const;

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  INCOME: "আয়",
  EXPENSE: "ব্যয়",
};

export const DUE_DIRECTION_LABELS: Record<DueDirection, string> = {
  RECEIVABLE: "আমি পাব (পাওনা)",
  PAYABLE: "আমি দেব (দেনা)",
};

export const DUE_DIRECTION_SHORT_LABELS: Record<DueDirection, string> = {
  RECEIVABLE: "পাওনা",
  PAYABLE: "দেনা",
};

export const DUE_STATUS_LABELS: Record<DueStatus, string> = {
  OPEN: "বাকি",
  PARTIAL: "আংশিক পরিশোধিত",
  SETTLED: "পরিশোধিত",
};

export const DUE_STATUS_SHORT_LABELS: Record<DueStatus, string> = {
  OPEN: "বাকি",
  PARTIAL: "আংশিক",
  SETTLED: "পরিশোধিত",
};

export const REPORT_MODE_LABELS = {
  day: "দিন",
  month: "মাস",
  year: "বছর",
} as const;

export const INVESTMENT_TYPE_LABELS: Record<InvestmentType, string> = {
  BANK_DEPOSIT: "ব্যাংক ডিপোজিট / ডিপিএস / এফডিআর",
  MUTUAL_FUND: "মিউচুয়াল ফান্ড",
  SANCHAYPATRA: "সঞ্চয়পত্র",
  STOCK: "শেয়ার বাজার",
  GOLD: "স্বর্ণ ও মূল্যবান সম্পদ",
  OTHER: "অন্যান্য বিনিয়োগ",
};

export const INVESTMENT_TYPE_SHORT_LABELS: Record<InvestmentType, string> = {
  BANK_DEPOSIT: "ব্যাংক / ডিপিএস",
  MUTUAL_FUND: "মিউচুয়াল ফান্ড",
  SANCHAYPATRA: "সঞ্চয়পত্র",
  STOCK: "শেয়ার",
  GOLD: "স্বর্ণ",
  OTHER: "অন্যান্য",
};

export const INVESTMENT_TYPE_COLORS: Record<InvestmentType, string> = {
  BANK_DEPOSIT: CATEGORY_FIXED_COLORS.INVESTMENT,
  MUTUAL_FUND: CATEGORY_FIXED_COLORS.INVESTMENT,
  SANCHAYPATRA: CATEGORY_FIXED_COLORS.INVESTMENT,
  STOCK: CATEGORY_FIXED_COLORS.INVESTMENT,
  GOLD: CATEGORY_FIXED_COLORS.INVESTMENT,
  OTHER: CATEGORY_FIXED_COLORS.INVESTMENT,
};

export const INVESTMENT_TYPES: InvestmentType[] = [
  "BANK_DEPOSIT",
  "MUTUAL_FUND",
  "SANCHAYPATRA",
  "STOCK",
  "GOLD",
  "OTHER",
];

export interface DefaultInvestmentCategorySeed {
  name: string;
  color: string;
}

export const DEFAULT_INVESTMENT_CATEGORIES: DefaultInvestmentCategorySeed[] = [
  { name: "ব্যাংক ডিপোজিট / ডিপিএস", color: CATEGORY_FIXED_COLORS.INVESTMENT },
  { name: "এফডিআর (FDR)", color: CATEGORY_FIXED_COLORS.INVESTMENT },
  { name: "মিউচুয়াল ফান্ড", color: CATEGORY_FIXED_COLORS.INVESTMENT },
  { name: "সঞ্চয়পত্র", color: CATEGORY_FIXED_COLORS.INVESTMENT },
  { name: "শেয়ার বাজার", color: CATEGORY_FIXED_COLORS.INVESTMENT },
  { name: "স্বর্ণ ও মূল্যবান সম্পদ", color: CATEGORY_FIXED_COLORS.INVESTMENT },
  { name: "অন্যান্য বিনিয়োগ", color: CATEGORY_FIXED_COLORS.INVESTMENT },
];

export const MAX_AMOUNT_MINOR = 2_000_000_000; // ৳ ২,০০,০০,০০০ (safe within Postgres INT)

export const DEMO_EMAIL = "demo@hisabkhata.app";
export const DEMO_PASSWORD = "DemoUser123!";
