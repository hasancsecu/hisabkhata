import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getReportData } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { getDhakaPeriodRange, type ReportMode } from "@/lib/timezone";
import { PrintReportView } from "@/components/reports/print-report-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "PDF রিপোর্ট প্রিন্ট",
};

interface PrintReportPageProps {
  searchParams: Promise<{ mode?: string; value?: string }>;
}

export default async function PrintReportPage({ searchParams }: PrintReportPageProps) {
  const user = await requireUser();
  const params = await searchParams;

  const mode: ReportMode =
    params.mode === "day" || params.mode === "year" || params.mode === "month"
      ? params.mode
      : "month";

  const range = getDhakaPeriodRange(mode, params.value, user.useBengaliDigits);

  const [data, investments] = await Promise.all([
    getReportData(user.id, mode, range.value, user.useBengaliDigits),
    prisma.investment.findMany({
      where: {
        userId: user.id,
        investedAt: {
          gte: range.startUtc,
          lt: range.endUtc,
        },
      },
      orderBy: [{ investedAt: "desc" }, { createdAt: "desc" }],
      include: {
        category: { select: { name: true } },
      },
    }),
  ]);

  return (
    <PrintReportView
      data={data}
      investments={investments.map((inv) => ({
        id: inv.id,
        name: inv.name,
        institution: inv.institution,
        categoryName: inv.category?.name ?? null,
        amountMinor: inv.amountMinor,
        investedAt: inv.investedAt.toISOString(),
        note: inv.note,
      }))}
      userName={user.name}
      userEmail={user.email}
      useBengaliDigits={user.useBengaliDigits}
      generatedAtIso={new Date().toISOString()}
    />
  );
}
