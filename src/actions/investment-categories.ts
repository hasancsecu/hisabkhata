"use server";

import { CATEGORY_FIXED_COLORS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { revalidateInvestmentCategories } from "@/lib/cache";
import {
  extractFieldErrors,
  investmentCategorySchema,
  type ActionResult,
} from "@/lib/validators";

export async function createInvestmentCategoryAction(input: {
  name: string;
  color?: string;
}): Promise<ActionResult<{ id: string; name: string; color: string }>> {
  const user = await requireUser();
  const fixedColor = CATEGORY_FIXED_COLORS.INVESTMENT;
  const parsed = investmentCategorySchema.safeParse({ ...input, color: fixedColor });

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const existing = await prisma.investmentCategory.findFirst({
      where: {
        userId: user.id,
        name: parsed.data.name,
      },
      select: { id: true },
    });

    if (existing) {
      return {
        ok: false,
        error: "এই নামে একটি বিনিয়োগ ক্যাটাগরি ইতিমধ্যে আছে",
        fieldErrors: { name: "এই ক্যাটাগরি আগে থেকেই আছে" },
      };
    }

    const created = await prisma.investmentCategory.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        color: fixedColor,
      },
      select: { id: true, name: true, color: true },
    });

    revalidateInvestmentCategories(user.id);
    return {
      ok: true,
      message: "নতুন বিনিয়োগ ক্যাটাগরি যোগ হয়েছে",
      data: created,
    };
  } catch (err) {
    console.error("createInvestmentCategoryAction error:", err);
    return { ok: false, error: "ক্যাটাগরি যোগ করা যায়নি" };
  }
}

export async function updateInvestmentCategoryAction(input: {
  id: string;
  name: string;
}): Promise<ActionResult<{ id: string; name: string }>> {
  const user = await requireUser();
  const name = input.name.trim();
  if (!name) {
    return {
      ok: false,
      error: "ক্যাটাগরির নাম লিখুন",
      fieldErrors: { name: "ক্যাটাগরির নাম লিখুন" },
    };
  }
  if (name.length > 50) {
    return {
      ok: false,
      error: "নাম সর্বোচ্চ ৫০ অক্ষরের হতে পারে",
      fieldErrors: { name: "নাম সর্বোচ্চ ৫০ অক্ষরের হতে পারে" },
    };
  }

  try {
    const existing = await prisma.investmentCategory.findFirst({
      where: { id: input.id, userId: user.id },
      select: { id: true },
    });
    if (!existing) {
      return { ok: false, error: "ক্যাটাগরি খুঁজে পাওয়া যায়নি" };
    }

    const duplicate = await prisma.investmentCategory.findFirst({
      where: {
        userId: user.id,
        name,
        id: { not: existing.id },
      },
      select: { id: true },
    });
    if (duplicate) {
      return {
        ok: false,
        error: "এই নামে একটি বিনিয়োগ ক্যাটাগরি ইতিমধ্যে আছে",
        fieldErrors: { name: "এই ক্যাটাগরি আগে থেকেই আছে" },
      };
    }

    const updated = await prisma.investmentCategory.update({
      where: { id: existing.id },
      data: { name },
      select: { id: true, name: true },
    });

    revalidateInvestmentCategories(user.id);
    return { ok: true, message: "বিনিয়োগ ক্যাটাগরি হালনাগাদ হয়েছে", data: updated };
  } catch (err) {
    console.error("updateInvestmentCategoryAction error:", err);
    return { ok: false, error: "ক্যাটাগরি হালনাগাদ করা যায়নি" };
  }
}

export async function deleteInvestmentCategoryAction(
  categoryId: string
): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.investmentCategory.deleteMany({
      where: { id: categoryId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "ক্যাটাগরি খুঁজে পাওয়া যায়নি" };
    }

    revalidateInvestmentCategories(user.id);
    return { ok: true, message: "বিনিয়োগ ক্যাটাগরি মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteInvestmentCategoryAction error:", err);
    return { ok: false, error: "ক্যাটাগরি মোছা যায়নি" };
  }
}
