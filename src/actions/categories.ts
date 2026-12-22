"use server";

import { CATEGORY_FIXED_COLORS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { revalidateCategories } from "@/lib/cache";
import { categorySchema, extractFieldErrors, type ActionResult } from "@/lib/validators";

export async function createCategoryAction(input: {
  name: string;
  type: "INCOME" | "EXPENSE";
  color?: string;
}): Promise<ActionResult<{ id: string; name: string; type: "INCOME" | "EXPENSE"; color: string }>> {
  const user = await requireUser();
  const fixedColor = CATEGORY_FIXED_COLORS[input.type];
  const parsed = categorySchema.safeParse({ ...input, color: fixedColor });

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const existing = await prisma.category.findFirst({
      where: {
        userId: user.id,
        name: parsed.data.name,
        type: parsed.data.type,
      },
      select: { id: true },
    });

    if (existing) {
      return {
        ok: false,
        error: "এই নামে একটি ক্যাটাগরি ইতিমধ্যে আছে",
        fieldErrors: { name: "এই ক্যাটাগরি আগে থেকেই আছে" },
      };
    }

    const created = await prisma.category.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        type: parsed.data.type,
        color: fixedColor,
      },
      select: { id: true, name: true, type: true, color: true },
    });

    revalidateCategories(user.id);
    return { ok: true, message: "নতুন ক্যাটাগরি যোগ হয়েছে", data: created };
  } catch (err) {
    console.error("createCategoryAction error:", err);
    return { ok: false, error: "ক্যাটাগরি যোগ করা যায়নি" };
  }
}

export async function updateCategoryAction(input: {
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
    const existing = await prisma.category.findFirst({
      where: { id: input.id, userId: user.id },
      select: { id: true, type: true },
    });
    if (!existing) {
      return { ok: false, error: "ক্যাটাগরি খুঁজে পাওয়া যায়নি" };
    }

    const duplicate = await prisma.category.findFirst({
      where: {
        userId: user.id,
        type: existing.type,
        name,
        id: { not: existing.id },
      },
      select: { id: true },
    });
    if (duplicate) {
      return {
        ok: false,
        error: "এই নামে একটি ক্যাটাগরি ইতিমধ্যে আছে",
        fieldErrors: { name: "এই ক্যাটাগরি আগে থেকেই আছে" },
      };
    }

    const updated = await prisma.category.update({
      where: { id: existing.id },
      data: { name },
      select: { id: true, name: true },
    });

    revalidateCategories(user.id);
    return { ok: true, message: "ক্যাটাগরির নাম হালনাগাদ হয়েছে", data: updated };
  } catch (err) {
    console.error("updateCategoryAction error:", err);
    return { ok: false, error: "ক্যাটাগরি হালনাগাদ করা যায়নি" };
  }
}

export async function deleteCategoryAction(categoryId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId: user.id },
      select: { id: true },
    });

    if (!category) {
      return { ok: false, error: "ক্যাটাগরি খুঁজে পাওয়া যায়নি" };
    }

    const budgetCount = await prisma.budget.count({
      where: { userId: user.id, categoryId: category.id },
    });

    if (budgetCount > 0) {
      return {
        ok: false,
        error:
          "এই ক্যাটাগরিতে মাসিক বাজেট সংরক্ষিত আছে। ডেটা নিরাপদ রাখতে আগে সংশ্লিষ্ট বাজেটটি মুছে ফেলুন।",
      };
    }

    await prisma.category.delete({ where: { id: category.id } });

    revalidateCategories(user.id);
    return { ok: true, message: "ক্যাটাগরি মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteCategoryAction error:", err);
    return { ok: false, error: "ক্যাটাগরি মোছা যায়নি" };
  }
}
