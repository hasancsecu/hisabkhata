import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/data";
import {
  BN_MONTHS,
  formatDhakaDate,
  getDhakaDateParts,
} from "@/lib/timezone";
import { formatDigits } from "@/lib/currency";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "ড্যাশবোর্ড",
};

export default async function DashboardPage() {
  const user = await requireUser();
  if (user.role === "ADMIN") {
    redirect("/admin");
  }
  const data = await getDashboardData(user.id, user.useBengaliDigits);
  const nowParts = getDhakaDateParts(new Date());
  const todayLabel = formatDhakaDate(new Date(), user.useBengaliDigits, true);
  const monthLabel = `${BN_MONTHS[nowParts.month - 1]} ${formatDigits(nowParts.year, user.useBengaliDigits)}`;

  return (
    <DashboardView
      userName={user.name}
      todayLabel={todayLabel}
      monthLabel={monthLabel}
      useBengaliDigits={user.useBengaliDigits}
      data={data}
    />
  );
}
