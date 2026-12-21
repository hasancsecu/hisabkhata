"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  getCurrentMonthDhakaISO,
  getDhakaDateParts,
  parseDhakaDateInput,
} from "@/lib/timezone";
import {
  extractFieldErrors,
  recurringRuleSchema,
  type ActionResult,
} from "@/lib/validators";

export interface RecurringRuleInput {
  id?: string;
  kind: "INCOME" | "EXPENSE" | "INVESTMENT";
  title: string;
  categoryId?: string | null;
  investmentCategoryId?: string | null;
  accountId?: string | null;
  amount: string;
  dayOfMonth: number;
  active?: boolean;
  note?: string;
}

export async function saveRecurringRuleAction(
  input: RecurringRuleInput
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = recurringRuleSchema.safeParse({
    ...input,
    active: input.active ?? true,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const categoryId =
      parsed.data.kind === "INVESTMENT" ? null : parsed.data.categoryId?.trim() || null;
    const investmentCategoryId =
      parsed.data.kind === "INVESTMENT"
        ? parsed.data.investmentCategoryId?.trim() || null
        : null;
    const accountId = parsed.data.accountId?.trim() || null;

    if (categoryId) {
      const cat = await prisma.category.findFirst({
        where: { id: categoryId, userId: user.id, type: parsed.data.kind === "INCOME" ? "INCOME" : "EXPENSE" },
        select: { id: true },
      });
      if (!cat) {
        return {
          ok: false,
          error: "নির্বাচিত ক্যাটাগরিটি বৈধ নয়",
          fieldErrors: { categoryId: "সঠিক ক্যাটাগরি নির্বাচন করুন" },
        };
      }
    }

    if (investmentCategoryId) {
      const cat = await prisma.investmentCategory.findFirst({
        where: { id: investmentCategoryId, userId: user.id },
        select: { id: true },
      });
      if (!cat) {
        return {
          ok: false,
          error: "নির্বাচিত বিনিয়োগ ক্যাটাগরিটি বৈধ নয়",
          fieldErrors: { investmentCategoryId: "সঠিক বিনিয়োগ ক্যাটাগরি নির্বাচন করুন" },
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
          error: "নির্বাচিত অ্যাকাউন্টটি বৈধ নয়",
          fieldErrors: { accountId: "সঠিক অ্যাকাউন্ট নির্বাচন করুন" },
        };
      }
    }

    if (parsed.data.id) {
      const existing = await prisma.recurringRule.findFirst({
        where: { id: parsed.data.id, userId: user.id },
        select: { id: true },
      });
      if (!existing) {
        return { ok: false, error: "পুনরাবৃত্ত নিয়মটি খুঁজে পাওয়া যায়নি" };
      }

      await prisma.recurringRule.update({
        where: { id: existing.id },
        data: {
          kind: parsed.data.kind,
          title: parsed.data.title,
          categoryId,
          investmentCategoryId,
          accountId,
          amountMinor: parsed.data.amount,
          dayOfMonth: parsed.data.dayOfMonth,
          active: parsed.data.active,
          note: parsed.data.note,
        },
      });

      revalidatePath("/", "layout");
      return { ok: true, message: "পুনরাবৃত্ত নিয়ম হালনাগাদ হয়েছে" };
    }

    await prisma.recurringRule.create({
      data: {
        userId: user.id,
        kind: parsed.data.kind,
        title: parsed.data.title,
        categoryId,
        investmentCategoryId,
        accountId,
        amountMinor: parsed.data.amount,
        dayOfMonth: parsed.data.dayOfMonth,
        active: parsed.data.active,
        note: parsed.data.note,
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "নতুন পুনরাবৃত্ত নিয়ম যোগ হয়েছে" };
  } catch (err) {
    console.error("saveRecurringRuleAction error:", err);
    return { ok: false, error: "পুনরাবৃত্ত নিয়ম সংরক্ষণ করা যায়নি" };
  }
}

export async function toggleRecurringRuleAction(
  ruleId: string,
  active: boolean
): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const updated = await prisma.recurringRule.updateMany({
      where: { id: ruleId, userId: user.id },
      data: { active },
    });

    if (updated.count === 0) {
      return { ok: false, error: "নিয়মটি খুঁজে পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return {
      ok: true,
      message: active ? "পুনরাবৃত্ত নিয়মটি চালু করা হয়েছে" : "পুনরাবৃত্ত নিয়মটি বন্ধ করা হয়েছে",
    };
  } catch (err) {
    console.error("toggleRecurringRuleAction error:", err);
    return { ok: false, error: "অবস্থা পরিবর্তন করা যায়নি" };
  }
}

export async function deleteRecurringRuleAction(ruleId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.recurringRule.deleteMany({
      where: { id: ruleId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "নিয়মটি খুঁজে পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "পুনরাবৃত্ত নিয়মটি মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteRecurringRuleAction error:", err);
    return { ok: false, error: "নিয়মটি মোছা যায়নি" };
  }
}

export async function applySingleRecurringRule(
  ruleId: string,
  userId: string,
  currentMonth: string,
  todayDay: number
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const rule = await tx.recurringRule.findFirst({
      where: { id: ruleId, userId, active: true },
    });

    if (!rule || rule.lastAppliedMonth === currentMonth) {
      return false;
    }

    const effectiveDay = Math.min(rule.dayOfMonth, Math.max(1, todayDay));
    const dateStr = `${currentMonth}-${String(effectiveDay).padStart(2, "0")}`;
    const occurredAt = parseDhakaDateInput(dateStr, "10:00:00");
    const autoNote = rule.note ? `${rule.title} — ${rule.note}` : `${rule.title} (পুনরাবৃত্ত)`;

    if (rule.kind === "INVESTMENT") {
      await tx.investment.create({
        data: {
          userId: rule.userId,
          categoryId: rule.investmentCategoryId,
          accountId: rule.accountId,
          name: rule.title,
          amountMinor: rule.amountMinor,
          investedAt: occurredAt,
          note: rule.note ? `${rule.note} (পুনরাবৃত্ত)` : "স্বয়ংক্রিয় পুনরাবৃত্ত বিনিয়োগ",
        },
      });
    } else {
      await tx.transaction.create({
        data: {
          userId: rule.userId,
          categoryId: rule.categoryId,
          accountId: rule.accountId,
          type: rule.kind,
          amountMinor: rule.amountMinor,
          occurredAt,
          note: autoNote,
        },
      });
    }

    await tx.recurringRule.update({
      where: { id: rule.id },
      data: { lastAppliedMonth: currentMonth },
    });

    return true;
  });
}

export async function applyRecurringRuleAction(ruleId: string): Promise<ActionResult> {
  const user = await requireUser();
  const nowParts = getDhakaDateParts(new Date());

  try {
    const applied = await applySingleRecurringRule(
      ruleId,
      user.id,
      nowParts.isoMonth,
      nowParts.day
    );

    if (!applied) {
      return {
        ok: false,
        error: "এই মাসের জন্য নিয়মটি ইতিমধ্যে প্রয়োগ করা হয়েছে বা এটি নিষ্ক্রিয় আছে",
      };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "চলতি মাসের জন্য এন্ট্রিটি সফলভাবে যোগ হয়েছে" };
  } catch (err) {
    console.error("applyRecurringRuleAction error:", err);
    return { ok: false, error: "নিয়মটি প্রয়োগ করা যায়নি" };
  }
}

export async function applyAllDueRecurringAction(): Promise<ActionResult<{ count: number }>> {
  const user = await requireUser();
  const nowParts = getDhakaDateParts(new Date());
  const currentMonth = getCurrentMonthDhakaISO();

  try {
    const rules = await prisma.recurringRule.findMany({
      where: {
        userId: user.id,
        active: true,
        dayOfMonth: { lte: nowParts.day },
        OR: [{ lastAppliedMonth: null }, { lastAppliedMonth: { not: currentMonth } }],
      },
      select: { id: true },
    });

    let count = 0;
    for (const rule of rules) {
      const ok = await applySingleRecurringRule(
        rule.id,
        user.id,
        currentMonth,
        nowParts.day
      );
      if (ok) count++;
    }

    if (count === 0) {
      return {
        ok: true,
        message: "এই মুহূর্তে প্রয়োগ করার মতো কোনো বকেয়া পুনরাবৃত্ত নিয়ম নেই",
        data: { count: 0 },
      };
    }

    revalidatePath("/", "layout");
    return {
      ok: true,
      message: `${count}টি পুনরাবৃত্ত এন্ট্রি সফলভাবে যোগ করা হয়েছে`,
      data: { count },
    };
  } catch (err) {
    console.error("applyAllDueRecurringAction error:", err);
    return { ok: false, error: "পুনরাবৃত্ত এন্ট্রিগুলো প্রয়োগ করা যায়নি" };
  }
}
