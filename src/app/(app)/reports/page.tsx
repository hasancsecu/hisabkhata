import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getNetWorthSeries, getReportData } from "@/lib/data";
import type { ReportMode } from "@/lib/timezone";
import { ReportsView } from "@/components/reports/reports-view";

export const metadata: Metadata = {
  title: "রিপোর্ট",
};

interface ReportsPageProps {
  searchParams: Promise<{ mode?: string; value?: string }>;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const user = await requireUser();
  const params = await searchParams;

  const mode: ReportMode =
    params.mode === "day" || params.mode === "year" || params.mode === "month"
      ? params.mode
      : "month";

  const [data, netWorthSeries] = await Promise.all([
    getReportData(user.id, mode, params.value, user.useBengaliDigits),
    getNetWorthSeries(user.id, user.useBengaliDigits),
  ]);

  return (
    <ReportsView
      data={data}
      netWorthSeries={netWorthSeries}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
