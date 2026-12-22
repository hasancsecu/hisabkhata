import { revalidatePath, revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  user: (userId: string) => `user:${userId}`,
  categories: (userId: string) => `categories:${userId}`,
  investmentCategories: (userId: string) => `investment-categories:${userId}`,
  transactions: (userId: string) => `transactions:${userId}`,
  dues: (userId: string) => `dues:${userId}`,
  investments: (userId: string) => `investments:${userId}`,
  budgets: (userId: string) => `budgets:${userId}`,
  recurring: (userId: string) => `recurring:${userId}`,
  goals: (userId: string) => `goals:${userId}`,
  metalPrices: () => "metal-prices",
} as const;

export function safeRevalidateTag(tag: string) {
  try {
    revalidateTag(tag);
  } catch {
    // Ignore when called outside a Next.js request context (e.g., standalone scripts)
  }
}

export function revalidateUserProfile(userId: string) {
  safeRevalidateTag(CACHE_TAGS.user(userId));
  revalidatePath("/", "layout");
}

export function revalidateCategories(userId: string) {
  safeRevalidateTag(CACHE_TAGS.categories(userId));
  safeRevalidateTag(CACHE_TAGS.transactions(userId));
  safeRevalidateTag(CACHE_TAGS.budgets(userId));
  safeRevalidateTag(CACHE_TAGS.recurring(userId));
  revalidatePath("/", "layout");
}

export function revalidateInvestmentCategories(userId: string) {
  safeRevalidateTag(CACHE_TAGS.investmentCategories(userId));
  safeRevalidateTag(CACHE_TAGS.investments(userId));
  safeRevalidateTag(CACHE_TAGS.recurring(userId));
  revalidatePath("/", "layout");
}

export function revalidateTransactions(userId: string) {
  safeRevalidateTag(CACHE_TAGS.transactions(userId));
  revalidatePath("/", "layout");
}

export function revalidateDues(userId: string) {
  safeRevalidateTag(CACHE_TAGS.dues(userId));
  revalidatePath("/", "layout");
}

export function revalidateInvestments(userId: string) {
  safeRevalidateTag(CACHE_TAGS.investments(userId));
  revalidatePath("/", "layout");
}

export function revalidateBudgets(userId: string) {
  safeRevalidateTag(CACHE_TAGS.budgets(userId));
  revalidatePath("/");
  revalidatePath("/budgets");
}

export function revalidateGoals(userId: string) {
  safeRevalidateTag(CACHE_TAGS.goals(userId));
  revalidatePath("/goals");
}

export function revalidateRecurring(
  userId: string,
  options: { applied?: boolean } = {}
) {
  safeRevalidateTag(CACHE_TAGS.recurring(userId));
  if (options.applied) {
    safeRevalidateTag(CACHE_TAGS.transactions(userId));
    safeRevalidateTag(CACHE_TAGS.investments(userId));
    revalidatePath("/", "layout");
    return;
  }
  revalidatePath("/recurring");
}

export function revalidateMetalPrices() {
  safeRevalidateTag(CACHE_TAGS.metalPrices());
  revalidatePath("/zakat");
}
