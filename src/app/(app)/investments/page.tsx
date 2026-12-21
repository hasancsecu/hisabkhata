import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getInvestmentsList, getUserInvestmentCategories } from "@/lib/data";
import { InvestmentsView } from "@/components/investments/investments-view";

export const metadata: Metadata = {
  title: "বিনিয়োগ ও সঞ্চয়",
};

export default async function InvestmentsPage() {
  const user = await requireUser();
  const [{ items, summary }, categories] = await Promise.all([
    getInvestmentsList(user.id),
    getUserInvestmentCategories(user.id),
  ]);

  return (
    <InvestmentsView
      items={items}
      categories={categories}
      summary={summary}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
