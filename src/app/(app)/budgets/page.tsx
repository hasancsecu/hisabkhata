import type { Metadata } from "next";
import { BudgetsView } from "@/components/budgets/budgets-view";
import { requireUser } from "@/lib/auth";
import { getBudgetsData } from "@/lib/data";

export const metadata: Metadata = {
  title: "মাসিক বাজেট",
};

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const data = await getBudgetsData(user.id, params.month);

  return (
    <BudgetsView
      month={data.month}
      isCurrentMonth={data.isCurrentMonth}
      nextMonth={data.nextMonth}
      copyableToNextMonthCount={data.copyableToNextMonthCount}
      items={data.items}
      expenseCategories={data.expenseCategories}
      summary={data.summary}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
