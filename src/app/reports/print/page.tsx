import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getReportData, getUserInvestmentCategories } from "@/lib/data";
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

  const [data, investments, invCategories] = await Promise.all([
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
      select: {
        id: true,
        name: true,
        institution: true,
        categoryId: true,
        amountMinor: true,
        investedAt: true,
        note: true,
      },
    }),
    getUserInvestmentCategories(user.id),
  ]);

  const invCatMap = new Map(invCategories.map((c) => [c.id, c.name]));

  return (
    <PrintReportView
      data={data}
      investments={investments.map((inv) => ({
        id: inv.id,
        name: inv.name,
        institution: inv.institution,
        categoryName: inv.categoryId ? invCatMap.get(inv.categoryId) ?? null : null,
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
