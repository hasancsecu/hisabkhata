import type { Metadata } from "next";
import { RecurringView } from "@/components/recurring/recurring-view";
import { requireUser } from "@/lib/auth";
import { getRecurringRulesData } from "@/lib/data";

export const metadata: Metadata = {
  title: "পুনরাবৃত্ত লেনদেন",
};

export default async function RecurringPage() {
  const user = await requireUser();
  const data = await getRecurringRulesData(user.id);

  return (
    <RecurringView
      items={data.items}
      categories={data.categories}
      investmentCategories={data.investmentCategories}
      accounts={data.accounts}
      dueCount={data.dueCount}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
