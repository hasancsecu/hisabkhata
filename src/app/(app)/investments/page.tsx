import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getInvestmentsList } from "@/lib/data";
import { InvestmentsView } from "@/components/investments/investments-view";

export const metadata: Metadata = {
  title: "বিনিয়োগ ও সঞ্চয়",
};

export default async function InvestmentsPage() {
  const user = await requireUser();
  const { items, summary } = await getInvestmentsList(user.id);

  return (
    <InvestmentsView
      items={items}
      summary={summary}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
