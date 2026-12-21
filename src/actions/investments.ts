"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseDhakaDateInput } from "@/lib/timezone";
import { extractFieldErrors, investmentSchema, type ActionResult } from "@/lib/validators";

export interface InvestmentInput {
  id?: string;
  categoryId?: string | null;
  accountId?: string | null;
  name: string;
  institution?: string | null;
  amount: string;
  investedAt: string;
  note?: string;
}

export async function saveInvestmentAction(input: InvestmentInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = investmentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const categoryId = parsed.data.categoryId?.trim() || null;
    const accountId = parsed.data.accountId?.trim() || null;

    if (categoryId) {
      const cat = await prisma.investmentCategory.findFirst({
        where: { id: categoryId, userId: user.id },
        select: { id: true },
      });
      if (!cat) {
        return {
          ok: false,
          error: "নির্বাচিত বিনিয়োগ ক্যাটাগরিটি পাওয়া যায়নি",
          fieldErrors: { categoryId: "বৈধ ক্যাটাগরি নির্বাচন করুন" },
        };
      }
    }

    if (accountId) {
      const acc = await prisma.account.findFirst({
        where: { id: accountId, userId: user.id },
        select: { id: true },
      });
      if (!acc) {
        return {
          ok: false,
          error: "নির্বাচিত অ্যাকাউন্টটি পাওয়া যায়নি",
          fieldErrors: { accountId: "বৈধ অ্যাকাউন্ট নির্বাচন করুন" },
        };
      }
    }

    const investedAt = parseDhakaDateInput(parsed.data.investedAt);
    const institution = parsed.data.institution?.trim() || null;

    if (parsed.data.id) {
      const existing = await prisma.investment.findFirst({
        where: { id: parsed.data.id, userId: user.id },
        select: { id: true },
      });

      if (!existing) {
        return { ok: false, error: "বিনিয়োগের রেকর্ডটি খুঁজে পাওয়া যায়নি" };
      }

      await prisma.investment.update({
        where: { id: existing.id },
        data: {
          categoryId,
          accountId,
          name: parsed.data.name,
          institution,
          amountMinor: parsed.data.amount,
          investedAt,
          note: parsed.data.note,
        },
      });

      revalidatePath("/", "layout");
      return { ok: true, message: "বিনিয়োগের তথ্য হালনাগাদ হয়েছে" };
    }

    await prisma.investment.create({
      data: {
        userId: user.id,
        categoryId,
        accountId,
        name: parsed.data.name,
        institution,
        amountMinor: parsed.data.amount,
        investedAt,
        note: parsed.data.note,
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "নতুন সঞ্চয়/বিনিয়োগ সফলভাবে যোগ হয়েছে" };
  } catch (err) {
    console.error("saveInvestmentAction error:", err);
    return { ok: false, error: "বিনিয়োগ সংরক্ষণ করতে সমস্যা হয়েছে" };
  }
}

export async function deleteInvestmentAction(investmentId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.investment.deleteMany({
      where: { id: investmentId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "বিনিয়োগের রেকর্ডটি খুঁজে পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "বিনিয়োগের রেকর্ড মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteInvestmentAction error:", err);
    return { ok: false, error: "রেকর্ডটি মোছা যায়নি" };
  }
}
