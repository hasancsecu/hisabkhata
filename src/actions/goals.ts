"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  extractFieldErrors,
  goalContributionSchema,
  savingsGoalSchema,
  type ActionResult,
} from "@/lib/validators";

export interface GoalInput {
  id?: string;
  name: string;
  target: string;
  saved?: string;
  note?: string;
}

export async function saveGoalAction(input: GoalInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = savingsGoalSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    if (parsed.data.id) {
      const existing = await prisma.savingsGoal.findFirst({
        where: { id: parsed.data.id, userId: user.id },
        select: { id: true },
      });

      if (!existing) {
        return { ok: false, error: "সঞ্চয় লক্ষ্যমাত্রাটি খুঁজে পাওয়া যায়নি" };
      }

      await prisma.savingsGoal.update({
        where: { id: existing.id },
        data: {
          name: parsed.data.name,
          targetMinor: parsed.data.target,
          savedMinor: parsed.data.saved,
          note: parsed.data.note,
        },
      });

      revalidatePath("/", "layout");
      return { ok: true, message: "সঞ্চয় লক্ষ্যমাত্রা হালনাগাদ হয়েছে" };
    }

    await prisma.savingsGoal.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        targetMinor: parsed.data.target,
        savedMinor: parsed.data.saved,
        note: parsed.data.note,
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "নতুন সঞ্চয় লক্ষ্যমাত্রা যোগ হয়েছে" };
  } catch (err) {
    console.error("saveGoalAction error:", err);
    return { ok: false, error: "লক্ষ্যমাত্রা সংরক্ষণ করা যায়নি" };
  }
}

export async function deleteGoalAction(goalId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.savingsGoal.deleteMany({
      where: { id: goalId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "লক্ষ্যমাত্রাটি খুঁজে পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "সঞ্চয় লক্ষ্যমাত্রা মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteGoalAction error:", err);
    return { ok: false, error: "লক্ষ্যমাত্রা মোছা যায়নি" };
  }
}

export async function contributeGoalAction(input: {
  goalId: string;
  amount: string;
  mode: "ADD" | "SUBTRACT";
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = goalContributionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক পরিমাণ লিখুন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const goal = await tx.savingsGoal.findFirst({
        where: { id: parsed.data.goalId, userId: user.id },
      });

      if (!goal) {
        return { ok: false as const, error: "লক্ষ্যমাত্রাটি খুঁজে পাওয়া যায়নি" };
      }

      const nextSaved =
        parsed.data.mode === "ADD"
          ? goal.savedMinor + parsed.data.amount
          : Math.max(0, goal.savedMinor - parsed.data.amount);

      await tx.savingsGoal.update({
        where: { id: goal.id },
        data: { savedMinor: nextSaved },
      });

      return { ok: true as const };
    });

    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    revalidatePath("/", "layout");
    return {
      ok: true,
      message:
        parsed.data.mode === "ADD"
          ? "লক্ষ্যমাত্রায় টাকা যোগ হয়েছে"
          : "লক্ষ্যমাত্রা থেকে টাকা কমানো হয়েছে",
    };
  } catch (err) {
    console.error("contributeGoalAction error:", err);
    return { ok: false, error: "হিসাব হালনাগাদ করা যায়নি" };
  }
}
