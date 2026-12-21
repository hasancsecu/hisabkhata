"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseDhakaDateInput } from "@/lib/timezone";
import { extractFieldErrors, transactionSchema, type ActionResult } from "@/lib/validators";

export interface TransactionInput {
  id?: string;
  type: "INCOME" | "EXPENSE";
  amount: string;
  categoryId?: string | null;
  accountId?: string | null;
  occurredAt: string;
  note?: string;
}

export async function saveTransactionAction(input: TransactionInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = transactionSchema.safeParse(input);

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

    // Verify category ownership & type if selected
    if (categoryId) {
      const cat = await prisma.category.findFirst({
        where: { id: categoryId, userId: user.id },
        select: { id: true, type: true },
      });
      if (!cat) {
        return {
          ok: false,
          error: "নির্বাচিত ক্যাটাগরিটি পাওয়া যায়নি",
          fieldErrors: { categoryId: "বৈধ ক্যাটাগরি নির্বাচন করুন" },
        };
      }
      if (cat.type !== parsed.data.type) {
        return {
          ok: false,
          error: "ক্যাটাগরির ধরন ও লেনদেনের ধরন মেলেনি",
          fieldErrors: { categoryId: "সঠিক ধরনের ক্যাটাগরি নির্বাচন করুন" },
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

    const occurredAt = parseDhakaDateInput(parsed.data.occurredAt);

    if (parsed.data.id) {
      const existing = await prisma.transaction.findFirst({
        where: { id: parsed.data.id, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        return { ok: false, error: "লেনদেনটি খুঁজে পাওয়া যায়নি" };
      }

      await prisma.transaction.update({
        where: { id: existing.id },
        data: {
          type: parsed.data.type,
          amountMinor: parsed.data.amount,
          categoryId,
          accountId,
          occurredAt,
          note: parsed.data.note,
        },
      });

      revalidatePath("/", "layout");
      return { ok: true, message: "লেনদেন হালনাগাদ হয়েছে" };
    }

    await prisma.transaction.create({
      data: {
        userId: user.id,
        type: parsed.data.type,
        amountMinor: parsed.data.amount,
        categoryId,
        accountId,
        occurredAt,
        note: parsed.data.note,
      },
    });

    revalidatePath("/", "layout");
    return {
      ok: true,
      message:
        parsed.data.type === "INCOME"
          ? "নতুন আয় সফলভাবে যোগ হয়েছে"
          : "নতুন ব্যয় সফলভাবে যোগ হয়েছে",
    };
  } catch (err) {
    console.error("saveTransactionAction error:", err);
    return { ok: false, error: "লেনদেন সংরক্ষণ করতে সমস্যা হয়েছে" };
  }
}

export async function deleteTransactionAction(transactionId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.transaction.deleteMany({
      where: { id: transactionId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "লেনদেনটি খুঁজে পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "লেনদেন মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteTransactionAction error:", err);
    return { ok: false, error: "লেনদেন মোছা যায়নি" };
  }
}
