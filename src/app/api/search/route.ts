import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserCategories, getUserInvestmentCategories } from "@/lib/data";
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
    const [transactions, dues, investments, categories, invCategories] =
      await Promise.all([
        prisma.transaction.findMany({
          where: {
            userId: user.id,
            OR: [
              { note: { contains: q, mode: "insensitive" } },
              { category: { name: { contains: q, mode: "insensitive" } } },
            ],
          },
          select: {
            id: true,
            type: true,
            amountMinor: true,
            categoryId: true,
            note: true,
            occurredAt: true,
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
          select: {
            id: true,
            direction: true,
            counterpartyName: true,
            principalMinor: true,
            settledMinor: true,
            status: true,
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
          select: {
            id: true,
            name: true,
            categoryId: true,
            amountMinor: true,
            investedAt: true,
          },
          orderBy: { investedAt: "desc" },
          take: 6,
        }),
        getUserCategories(user.id),
        getUserInvestmentCategories(user.id),
      ]);

    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    const invCatMap = new Map(invCategories.map((c) => [c.id, c.name]));

    return NextResponse.json({
      transactions: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amountMinor: t.amountMinor,
        categoryName:
          (t.categoryId ? catMap.get(t.categoryId) : null) ?? "ক্যাটাগরিবিহীন",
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
        categoryName:
          (i.categoryId ? invCatMap.get(i.categoryId) : null) ?? "বিনিয়োগ",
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
