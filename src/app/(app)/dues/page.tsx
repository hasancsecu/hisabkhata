import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getDuesList } from "@/lib/data";
import { DuesView } from "@/components/dues/dues-view";

export const metadata: Metadata = {
  title: "বাকি ও দেনা",
};

export default async function DuesPage({
  searchParams,
}: {
  searchParams: Promise<{ direction?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const initialTab =
    params.direction === "PAYABLE" ? "PAYABLE" : "RECEIVABLE";

  const { items, summary } = await getDuesList(user.id);

  return (
    <DuesView
      items={items}
      summary={{
        receivableRemaining: summary.receivableRemaining,
        payableRemaining: summary.payableRemaining,
        netPositionMinor: summary.netPositionMinor,
      }}
      useBengaliDigits={user.useBengaliDigits}
      initialTab={initialTab}
    />
  );
}
