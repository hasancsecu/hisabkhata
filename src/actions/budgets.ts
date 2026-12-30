"use server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { revalidateBudgets } from "@/lib/cache";
import { getUserCategories } from "@/lib/data";
import { getCurrentMonthDhakaISO, shiftPeriodValue } from "@/lib/timezone";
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
    const categories = await getUserCategories(user.id);
    const category = categories.find(
      (c) => c.id === parsed.data.categoryId && c.type === "EXPENSE"
    );

    if (!category) {
      return {
        ok: false,
        error: "বৈধ ব্যয়ের ক্যাটাগরি নির্বাচন করুন",
        fieldErrors: { categoryId: "ব্যয়ের ক্যাটাগরি পাওয়া যায়নি" },
      };
    }

    if (parsed.data.id) {
      const updated = await prisma.budget.updateMany({
        where: { id: parsed.data.id, userId: user.id },
        data: {
          categoryId: parsed.data.categoryId,
          month: parsed.data.month,
          limitMinor: parsed.data.limit,
        },
      });

      if (updated.count === 0) {
        return { ok: false, error: "বাজেট রেকর্ডটি পাওয়া যায়নি" };
      }

      revalidateBudgets(user.id);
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

    revalidateBudgets(user.id);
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

    revalidateBudgets(user.id);
    return { ok: true, message: "বাজেট মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteBudgetAction error:", err);
    return { ok: false, error: "বাজেট মোছা যায়নি" };
  }
}

export async function copyCurrentMonthBudgetsToNextMonthAction(): Promise<ActionResult> {
  const user = await requireUser();
  const currentMonth = getCurrentMonthDhakaISO();
  const nextMonth = shiftPeriodValue("month", currentMonth, 1);

  try {
    const [currentBudgets, existingNextBudgets] = await Promise.all([
      prisma.budget.findMany({
        where: { userId: user.id, month: currentMonth },
        select: { categoryId: true, limitMinor: true },
      }),
      prisma.budget.findMany({
        where: { userId: user.id, month: nextMonth },
        select: { categoryId: true },
      }),
    ]);

    if (currentBudgets.length === 0) {
      return { ok: false, error: "চলতি মাসে কোনো বাজেট পাওয়া যায়নি" };
    }

    const existingCategoryIds = new Set(
      existingNextBudgets.map((b) => b.categoryId)
    );
    const toCreate = currentBudgets.filter(
      (b) => !existingCategoryIds.has(b.categoryId)
    );

    if (toCreate.length === 0) {
      return {
        ok: false,
        error: "আগামী মাসের জন্য বাজেট ইতোমধ্যে যোগ করা হয়েছে",
      };
    }

    await prisma.budget.createMany({
      data: toCreate.map((b) => ({
        userId: user.id,
        categoryId: b.categoryId,
        month: nextMonth,
        limitMinor: b.limitMinor,
      })),
      skipDuplicates: true,
    });

    revalidateBudgets(user.id);
    return { ok: true, message: "আগামী মাসের বাজেট যোগ করা হয়েছে" };
  } catch (err) {
    console.error("copyCurrentMonthBudgetsToNextMonthAction error:", err);
    return { ok: false, error: "আগামী মাসের বাজেট যোগ করা যায়নি" };
  }
}
