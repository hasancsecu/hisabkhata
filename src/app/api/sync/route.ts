import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { revalidateInvestments, revalidateTransactions } from "@/lib/cache";
import { getUserCategories, getUserInvestmentCategories } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { parseDhakaDateInput } from "@/lib/timezone";
import { investmentSchema, transactionSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "লগইন প্রয়োজন" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const kind = body?.kind;
    const payload = body?.payload;

    if (kind === "TRANSACTION") {
      const parsed = transactionSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, error: "লেনদেনের তথ্য সঠিক নয়" },
          { status: 400 }
        );
      }

      const categoryId = parsed.data.categoryId?.trim() || null;

      if (categoryId) {
        const categories = await getUserCategories(user.id);
        const cat = categories.find(
          (c) => c.id === categoryId && c.type === parsed.data.type
        );
        if (!cat) {
          return NextResponse.json(
            { ok: false, error: "ক্যাটাগরি পাওয়া যায়নি" },
            { status: 400 }
          );
        }
      }

      await prisma.transaction.create({
        data: {
          userId: user.id,
          type: parsed.data.type,
          amountMinor: parsed.data.amount,
          categoryId,
          occurredAt: parseDhakaDateInput(parsed.data.occurredAt),
          note: parsed.data.note,
        },
      });

      revalidateTransactions(user.id);
      return NextResponse.json({ ok: true });
    }

    if (kind === "INVESTMENT") {
      const parsed = investmentSchema.safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, error: "বিনিয়োগের তথ্য সঠিক নয়" },
          { status: 400 }
        );
      }

      const categoryId = parsed.data.categoryId?.trim() || null;

      if (categoryId) {
        const categories = await getUserInvestmentCategories(user.id);
        const cat = categories.find((c) => c.id === categoryId);
        if (!cat) {
          return NextResponse.json(
            { ok: false, error: "বিনিয়োগ ক্যাটাগরি পাওয়া যায়নি" },
            { status: 400 }
          );
        }
      }

      await prisma.investment.create({
        data: {
          userId: user.id,
          categoryId,
          name: parsed.data.name,
          institution: parsed.data.institution?.trim() || null,
          amountMinor: parsed.data.amount,
          investedAt: parseDhakaDateInput(parsed.data.investedAt),
          note: parsed.data.note,
        },
      });

      revalidateInvestments(user.id);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, error: "অজানা এন্ট্রির ধরন" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/sync error:", err);
    return NextResponse.json(
      { ok: false, error: "অফলাইন এন্ট্রি সিঙ্ক করা যায়নি" },
      { status: 500 }
    );
  }
}
