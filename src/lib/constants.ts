import type { DueDirection, DueStatus, InvestmentType, TransactionType } from "@prisma/client";

export const APP_NAME = "হিসাবখাতা";
export const APP_TAGLINE = "ব্যক্তিগত আয়-ব্যয় ও বাকি/দেনা হিসাব";

export interface DefaultCategorySeed {
  name: string;
  type: TransactionType;
  color: string;
}

export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  // আয় (Income)
  { name: "বেতন", type: "INCOME", color: "#10b981" },
  { name: "ব্যবসা", type: "INCOME", color: "#059669" },
  { name: "ফ্রিল্যান্সিং", type: "INCOME", color: "#14b8a6" },
  { name: "বোনাস ও উপহার", type: "INCOME", color: "#22c55e" },
  { name: "বিনিয়োগ লভ্যাংশ", type: "INCOME", color: "#06b6d4" },
  { name: "অন্যান্য আয়", type: "INCOME", color: "#34d399" },

  // ব্যয় (Expense)
  { name: "বাজার", type: "EXPENSE", color: "#f43f5e" },
  { name: "বাসা ভাড়া", type: "EXPENSE", color: "#e11d48" },
  { name: "যাতায়াত", type: "EXPENSE", color: "#f97316" },
  { name: "বিল (বিদ্যুৎ/গ্যাস/পানি)", type: "EXPENSE", color: "#eab308" },
  { name: "ইন্টারনেট ও মোবাইল", type: "EXPENSE", color: "#8b5cf6" },
  { name: "চিকিৎসা", type: "EXPENSE", color: "#ef4444" },
  { name: "শিক্ষা", type: "EXPENSE", color: "#3b82f6" },
  { name: "খাবার ও রেস্টুরেন্ট", type: "EXPENSE", color: "#ec4899" },
  { name: "কেনাকাটা", type: "EXPENSE", color: "#a855f7" },
  { name: "অন্যান্য ব্যয়", type: "EXPENSE", color: "#64748b" },
];

export const CATEGORY_COLOR_PALETTE = [
  "#10b981",
  "#059669",
  "#14b8a6",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#ec4899",
  "#f43f5e",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#64748b",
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
  BANK_DEPOSIT: "#8b5cf6",
  MUTUAL_FUND: "#6366f1",
  SANCHAYPATRA: "#0ea5e9",
  STOCK: "#14b8a6",
  GOLD: "#eab308",
  OTHER: "#64748b",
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
  { name: "ব্যাংক ডিপোজিট / ডিপিএস", color: "#8b5cf6" },
  { name: "এফডিআর (FDR)", color: "#7c3aed" },
  { name: "মিউচুয়াল ফান্ড", color: "#6366f1" },
  { name: "সঞ্চয়পত্র", color: "#0ea5e9" },
  { name: "শেয়ার বাজার", color: "#14b8a6" },
  { name: "স্বর্ণ ও মূল্যবান সম্পদ", color: "#eab308" },
  { name: "অন্যান্য বিনিয়োগ", color: "#64748b" },
];

export const MAX_AMOUNT_MINOR = 2_000_000_000; // ৳ ২,০০,০০,০০০ (safe within Postgres INT)

export const DEMO_EMAIL = "demo@hisabkhata.app";
export const DEMO_PASSWORD = "DemoUser123!";
