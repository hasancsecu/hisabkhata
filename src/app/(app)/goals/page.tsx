import type { Metadata } from "next";
import { GoalsView } from "@/components/goals/goals-view";
import { requireUser } from "@/lib/auth";
import { getSavingsGoalsData } from "@/lib/data";

export const metadata: Metadata = {
  title: "সঞ্চয় লক্ষ্যমাত্রা",
};

export default async function GoalsPage() {
  const user = await requireUser();
  const data = await getSavingsGoalsData(user.id);

  return (
    <GoalsView
      items={data.items}
      summary={data.summary}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
