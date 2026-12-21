import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getReportData } from "@/lib/data";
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

  const data = await getReportData(user.id, mode, params.value, user.useBengaliDigits);

  return <ReportsView data={data} useBengaliDigits={user.useBengaliDigits} />;
}
