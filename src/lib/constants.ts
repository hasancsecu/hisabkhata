import type {
  AccountType,
  DueDirection,
  DueStatus,
  RecurringKind,
  TransactionType,
} from "@prisma/client";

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

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CASH: "নগদ / ক্যাশ",
  MOBILE_BANKING: "মোবাইল ব্যাংকিং (বিকাশ/নগদ/রকেট)",
  BANK: "ব্যাংক অ্যাকাউন্ট",
  OTHER: "অন্যান্য",
};

export const ACCOUNT_TYPE_SHORT_LABELS: Record<AccountType, string> = {
  CASH: "ক্যাশ",
  MOBILE_BANKING: "মোবাইল ব্যাংক",
  BANK: "ব্যাংক",
  OTHER: "অন্যান্য",
};

export const ACCOUNT_TYPES: AccountType[] = [
  "CASH",
  "MOBILE_BANKING",
  "BANK",
  "OTHER",
];

export const DEFAULT_ACCOUNTS: Array<{ name: string; type: AccountType }> = [
  { name: "ক্যাশ", type: "CASH" },
  { name: "বিকাশ", type: "MOBILE_BANKING" },
  { name: "নগদ", type: "MOBILE_BANKING" },
  { name: "রকেট", type: "MOBILE_BANKING" },
  { name: "ব্যাংক", type: "BANK" },
];

export const RECURRING_KIND_LABELS: Record<RecurringKind, string> = {
  INCOME: "আয়",
  EXPENSE: "ব্যয়",
  INVESTMENT: "বিনিয়োগ",
};
