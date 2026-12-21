import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildTransactionsCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";
import { getDhakaPeriodRange, type ReportMode } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "অননুমোদিত অ্যাক্সেস। অনুগ্রহ করে লগইন করুন।" },
      { status: 401 }
    );
  }

  const { searchParams } = request.nextUrl;
  const rawMode = searchParams.get("mode");
  const mode: ReportMode =
    rawMode === "day" || rawMode === "year" || rawMode === "month" ? rawMode : "month";
  const value = searchParams.get("value");

  const range = getDhakaPeriodRange(mode, value, user.useBengaliDigits);

  const transactions = await prisma.transaction.findMany({
    where: {
      userId: user.id,
      occurredAt: {
        gte: range.startUtc,
        lt: range.endUtc,
      },
    },
    orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
    include: {
      category: { select: { name: true } },
    },
  });

  const csvContent = buildTransactionsCsv(
    transactions.map((tx) => ({
      occurredAt: tx.occurredAt,
      type: tx.type,
      categoryName: tx.category?.name ?? null,
      amountMinor: tx.amountMinor,
      note: tx.note,
    })),
    {
      useBengaliDigits: user.useBengaliDigits,
      periodLabel: range.labelBn,
    }
  );

  const fileName = `hisabkhata-${range.mode}-${range.value}.csv`;

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
