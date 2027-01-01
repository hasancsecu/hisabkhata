import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getTransactionsList, getUserCategories } from "@/lib/data";
import { TransactionsView } from "@/components/transactions/transactions-view";

export const metadata: Metadata = {
  title: "লেনদেন",
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const initialTypeFilter =
    params.type === "INCOME" || params.type === "EXPENSE" ? params.type : "ALL";

  const [{ items }, categories] = await Promise.all([
    getTransactionsList(user.id),
    getUserCategories(user.id),
  ]);

  return (
    <TransactionsView
      items={items}
      categories={categories}
      useBengaliDigits={user.useBengaliDigits}
      initialTypeFilter={initialTypeFilter}
    />
  );
}
