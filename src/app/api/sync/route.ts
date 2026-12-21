import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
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
      const accountId = parsed.data.accountId?.trim() || null;

      if (categoryId) {
        const cat = await prisma.category.findFirst({
          where: { id: categoryId, userId: user.id, type: parsed.data.type },
          select: { id: true },
        });
        if (!cat) {
          return NextResponse.json(
            { ok: false, error: "ক্যাটাগরি পাওয়া যায়নি" },
            { status: 400 }
          );
        }
      }

      if (accountId) {
        const acc = await prisma.account.findFirst({
          where: { id: accountId, userId: user.id },
          select: { id: true },
        });
        if (!acc) {
          return NextResponse.json(
            { ok: false, error: "অ্যাকাউন্ট পাওয়া যায়নি" },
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
          accountId,
          occurredAt: parseDhakaDateInput(parsed.data.occurredAt),
          note: parsed.data.note,
        },
      });

      revalidatePath("/", "layout");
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
      const accountId = parsed.data.accountId?.trim() || null;

      if (categoryId) {
        const cat = await prisma.investmentCategory.findFirst({
          where: { id: categoryId, userId: user.id },
          select: { id: true },
        });
        if (!cat) {
          return NextResponse.json(
            { ok: false, error: "বিনিয়োগ ক্যাটাগরি পাওয়া যায়নি" },
            { status: 400 }
          );
        }
      }

      if (accountId) {
        const acc = await prisma.account.findFirst({
          where: { id: accountId, userId: user.id },
          select: { id: true },
        });
        if (!acc) {
          return NextResponse.json(
            { ok: false, error: "অ্যাকাউন্ট পাওয়া যায়নি" },
            { status: 400 }
          );
        }
      }

      await prisma.investment.create({
        data: {
          userId: user.id,
          categoryId,
          accountId,
          name: parsed.data.name,
          institution: parsed.data.institution?.trim() || null,
          amountMinor: parsed.data.amount,
          investedAt: parseDhakaDateInput(parsed.data.investedAt),
          note: parsed.data.note,
        },
      });

      revalidatePath("/", "layout");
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
