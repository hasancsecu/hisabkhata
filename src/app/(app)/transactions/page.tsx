import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getTransactionsList, getUserCategories } from "@/lib/data";
import { TransactionsView } from "@/components/transactions/transactions-view";

export const metadata: Metadata = {
  title: "লেনদেন",
};

export default async function TransactionsPage() {
  const user = await requireUser();
  const [{ items }, categories] = await Promise.all([
    getTransactionsList(user.id),
    getUserCategories(user.id),
  ]);

  return (
    <TransactionsView
      items={items}
      categories={categories}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
