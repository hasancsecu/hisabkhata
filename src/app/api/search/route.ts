import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "লগইন প্রয়োজন" }, { status: 401 });
  }

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 1) {
    return NextResponse.json({
      transactions: [],
      dues: [],
      investments: [],
    });
  }

  try {
    const [transactions, dues, investments] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          userId: user.id,
          OR: [
            { note: { contains: q, mode: "insensitive" } },
            { category: { name: { contains: q, mode: "insensitive" } } },
          ],
        },
        include: {
          category: { select: { name: true, color: true } },
        },
        orderBy: { occurredAt: "desc" },
        take: 6,
      }),
      prisma.dueRecord.findMany({
        where: {
          userId: user.id,
          OR: [
            { counterpartyName: { contains: q, mode: "insensitive" } },
            { counterpartyPhone: { contains: q, mode: "insensitive" } },
            { note: { contains: q, mode: "insensitive" } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.investment.findMany({
        where: {
          userId: user.id,
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { institution: { contains: q, mode: "insensitive" } },
            { note: { contains: q, mode: "insensitive" } },
            { category: { name: { contains: q, mode: "insensitive" } } },
          ],
        },
        include: {
          category: { select: { name: true } },
        },
        orderBy: { investedAt: "desc" },
        take: 6,
      }),
    ]);

    return NextResponse.json({
      transactions: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amountMinor: t.amountMinor,
        categoryName: t.category?.name ?? "ক্যাটাগরিবিহীন",
        note: t.note,
        occurredAt: t.occurredAt.toISOString(),
      })),
      dues: dues.map((d) => ({
        id: d.id,
        direction: d.direction,
        counterpartyName: d.counterpartyName,
        remainingMinor: Math.max(0, d.principalMinor - d.settledMinor),
        status: d.status,
      })),
      investments: investments.map((i) => ({
        id: i.id,
        name: i.name,
        categoryName: i.category?.name ?? "বিনিয়োগ",
        amountMinor: i.amountMinor,
        investedAt: i.investedAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET /api/search error:", err);
    return NextResponse.json(
      { error: "সার্চ করতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
