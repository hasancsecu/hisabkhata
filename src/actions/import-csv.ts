"use server";

import { revalidatePath } from "next/cache";
import type { TransactionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { CATEGORY_FIXED_COLORS, MAX_AMOUNT_MINOR } from "@/lib/constants";
import { parseAmountToMinor } from "@/lib/currency";
import { getTodayDhakaISO, parseDhakaDateInput } from "@/lib/timezone";
import type { ActionResult } from "@/lib/validators";

export interface CsvImportRow {
  type: "INCOME" | "EXPENSE";
  amount: string;
  categoryName: string;
  date: string;
  note: string;
}

export async function importTransactionsCsvAction(
  rows: CsvImportRow[]
): Promise<ActionResult<{ imported: number; skipped: number }>> {
  const user = await requireUser();

  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, error: "ইম্পোর্ট করার জন্য কোনো সারি পাওয়া যায়নি" };
  }

  if (rows.length > 500) {
    return { ok: false, error: "একবারে সর্বোচ্চ ৫০০টি লেনদেন ইম্পোর্ট করা যাবে" };
  }

  try {
    const todayIso = getTodayDhakaISO();
    const existingCategories = await prisma.category.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, type: true },
    });

    const catMap = new Map<string, string>();
    for (const c of existingCategories) {
      catMap.set(`${c.type}:${c.name.trim().toLowerCase()}`, c.id);
    }

    const toInsert: Array<{
      userId: string;
      type: TransactionType;
      amountMinor: number;
      categoryId: string | null;
      occurredAt: Date;
      note: string;
    }> = [];

    let skipped = 0;

    for (const raw of rows) {
      const minor = parseAmountToMinor(String(raw.amount ?? "").trim());
      if (minor === null || minor <= 0 || minor > MAX_AMOUNT_MINOR) {
        skipped++;
        continue;
      }

      const dateStr = String(raw.date ?? "").trim().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || dateStr > todayIso) {
        skipped++;
        continue;
      }

      const type: TransactionType = raw.type === "INCOME" ? "INCOME" : "EXPENSE";
      const catName = String(raw.categoryName ?? "").trim().slice(0, 50);
      let categoryId: string | null = null;

      if (catName && catName !== "ক্যাটাগরিবিহীন") {
        const key = `${type}:${catName.toLowerCase()}`;
        const existingId = catMap.get(key);
        if (existingId) {
          categoryId = existingId;
        } else {
          const created = await prisma.category.upsert({
            where: {
              userId_name_type: { userId: user.id, name: catName, type },
            },
            update: {},
            create: {
              userId: user.id,
              name: catName,
              type,
              color:
                type === "INCOME"
                  ? CATEGORY_FIXED_COLORS.INCOME
                  : CATEGORY_FIXED_COLORS.EXPENSE,
            },
            select: { id: true },
          });
          categoryId = created.id;
          catMap.set(key, created.id);
        }
      }

      toInsert.push({
        userId: user.id,
        type,
        amountMinor: minor,
        categoryId,
        occurredAt: parseDhakaDateInput(dateStr, "12:00:00"),
        note: String(raw.note ?? "").trim().slice(0, 300),
      });
    }

    if (toInsert.length === 0) {
      return {
        ok: false,
        error: "কোনো বৈধ সারি পাওয়া যায়নি। তারিখ, ধরন ও পরিমাণ যাচাই করুন।",
      };
    }

    await prisma.transaction.createMany({ data: toInsert });
    revalidatePath("/", "layout");

    return {
      ok: true,
      message: `${toInsert.length}টি লেনদেন ইম্পোর্ট হয়েছে${skipped > 0 ? ` (${skipped}টি বাদ পড়েছে)` : ""}`,
      data: { imported: toInsert.length, skipped },
    };
  } catch (err) {
    console.error("importTransactionsCsvAction error:", err);
    return { ok: false, error: "CSV ইম্পোর্ট করতে সমস্যা হয়েছে" };
  }
}
