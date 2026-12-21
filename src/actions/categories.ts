"use server";

import { revalidatePath } from "next/cache";
import { CATEGORY_FIXED_COLORS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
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

    revalidatePath("/", "layout");
    return { ok: true, message: "নতুন ক্যাটাগরি যোগ হয়েছে", data: created };
  } catch (err) {
    console.error("createCategoryAction error:", err);
    return { ok: false, error: "ক্যাটাগরি যোগ করা যায়নি" };
  }
}

export async function deleteCategoryAction(categoryId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.category.deleteMany({
      where: { id: categoryId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "ক্যাটাগরি খুঁজে পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "ক্যাটাগরি মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteCategoryAction error:", err);
    return { ok: false, error: "ক্যাটাগরি মোছা যায়নি" };
  }
}
