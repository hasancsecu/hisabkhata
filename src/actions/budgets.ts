"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { budgetSchema, extractFieldErrors, type ActionResult } from "@/lib/validators";

export interface BudgetInput {
  id?: string;
  categoryId: string;
  month: string;
  limit: string;
}

export async function saveBudgetAction(input: BudgetInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = budgetSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const category = await prisma.category.findFirst({
      where: { id: parsed.data.categoryId, userId: user.id, type: "EXPENSE" },
      select: { id: true },
    });

    if (!category) {
      return {
        ok: false,
        error: "বৈধ ব্যয়ের ক্যাটাগরি নির্বাচন করুন",
        fieldErrors: { categoryId: "ব্যয়ের ক্যাটাগরি পাওয়া যায়নি" },
      };
    }

    if (parsed.data.id) {
      const existing = await prisma.budget.findFirst({
        where: { id: parsed.data.id, userId: user.id },
        select: { id: true },
      });

      if (!existing) {
        return { ok: false, error: "বাজেট রেকর্ডটি পাওয়া যায়নি" };
      }

      await prisma.budget.update({
        where: { id: existing.id },
        data: {
          categoryId: parsed.data.categoryId,
          month: parsed.data.month,
          limitMinor: parsed.data.limit,
        },
      });

      revalidatePath("/", "layout");
      return { ok: true, message: "বাজেট হালনাগাদ হয়েছে" };
    }

    await prisma.budget.upsert({
      where: {
        userId_categoryId_month: {
          userId: user.id,
          categoryId: parsed.data.categoryId,
          month: parsed.data.month,
        },
      },
      update: { limitMinor: parsed.data.limit },
      create: {
        userId: user.id,
        categoryId: parsed.data.categoryId,
        month: parsed.data.month,
        limitMinor: parsed.data.limit,
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "মাসিক বাজেট সংরক্ষিত হয়েছে" };
  } catch (err) {
    console.error("saveBudgetAction error:", err);
    return { ok: false, error: "বাজেট সংরক্ষণ করা যায়নি" };
  }
}

export async function deleteBudgetAction(budgetId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.budget.deleteMany({
      where: { id: budgetId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "বাজেট রেকর্ডটি পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "বাজেট মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteBudgetAction error:", err);
    return { ok: false, error: "বাজেট মোছা যায়নি" };
  }
}
