"use server";

import { revalidatePath } from "next/cache";
import type { DueStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { formatBDT } from "@/lib/currency";
import { sendDueReminderEmail } from "@/lib/mail";
import {
  formatDhakaDate,
  isOverdueInDhaka,
  parseDhakaDateInput,
} from "@/lib/timezone";
import {
  duePaymentSchema,
  dueRecordSchema,
  extractFieldErrors,
  type ActionResult,
} from "@/lib/validators";

function computeDueStatus(principalMinor: number, settledMinor: number): DueStatus {
  if (settledMinor >= principalMinor) return "SETTLED";
  if (settledMinor > 0) return "PARTIAL";
  return "OPEN";
}

export interface DueRecordInput {
  id?: string;
  direction: "PAYABLE" | "RECEIVABLE";
  counterpartyName: string;
  counterpartyPhone?: string | null;
  principal: string;
  dueDate?: string | null;
  note?: string;
}

export async function saveDueRecordAction(input: DueRecordInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = dueRecordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const dueDate = parsed.data.dueDate
      ? parseDhakaDateInput(parsed.data.dueDate, "12:00:00")
      : null;
    const counterpartyPhone = parsed.data.counterpartyPhone?.trim() || null;

    if (parsed.data.id) {
      const result = await prisma.$transaction(async (tx) => {
        const existing = await tx.dueRecord.findFirst({
          where: { id: parsed.data.id, userId: user.id },
        });
        if (!existing) {
          return { ok: false as const, error: "বাকির রেকর্ডটি পাওয়া যায়নি" };
        }
        if (parsed.data.principal < existing.settledMinor) {
          return {
            ok: false as const,
            error: `মোট পরিমাণ পরিশোধিত টাকার (${formatBDT(existing.settledMinor, user.useBengaliDigits)}) চেয়ে কম হতে পারবে না`,
          };
        }

        const status = computeDueStatus(parsed.data.principal, existing.settledMinor);
        await tx.dueRecord.update({
          where: { id: existing.id },
          data: {
            direction: parsed.data.direction,
            counterpartyName: parsed.data.counterpartyName,
            counterpartyPhone,
            principalMinor: parsed.data.principal,
            dueDate,
            status,
            note: parsed.data.note,
          },
        });
        return { ok: true as const };
      });

      if (!result.ok) {
        return { ok: false, error: result.error };
      }

      revalidatePath("/", "layout");
      return { ok: true, message: "বাকির হিসাব হালনাগাদ হয়েছে" };
    }

    await prisma.dueRecord.create({
      data: {
        userId: user.id,
        direction: parsed.data.direction,
        counterpartyName: parsed.data.counterpartyName,
        counterpartyPhone,
        principalMinor: parsed.data.principal,
        settledMinor: 0,
        dueDate,
        status: "OPEN",
        note: parsed.data.note,
      },
    });

    revalidatePath("/", "layout");
    return {
      ok: true,
      message:
        parsed.data.direction === "RECEIVABLE"
          ? "নতুন পাওনার হিসাব যোগ হয়েছে"
          : "নতুন দেনার হিসাব যোগ হয়েছে",
    };
  } catch (err) {
    console.error("saveDueRecordAction error:", err);
    return { ok: false, error: "বাকির হিসাব সংরক্ষণ করা যায়নি" };
  }
}

export async function deleteDueRecordAction(dueRecordId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.dueRecord.deleteMany({
      where: { id: dueRecordId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "বাকির রেকর্ডটি পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "বাকির রেকর্ড মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteDueRecordAction error:", err);
    return { ok: false, error: "রেকর্ডটি মোছা যায়নি" };
  }
}

export async function addDuePaymentAction(input: {
  id?: string;
  dueRecordId: string;
  amount: string;
  paidAt: string;
  note?: string;
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = duePaymentSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const paidAt = parseDhakaDateInput(parsed.data.paidAt);

    const txResult = await prisma.$transaction(async (tx) => {
      const record = await tx.dueRecord.findFirst({
        where: { id: parsed.data.dueRecordId, userId: user.id },
      });

      if (!record) {
        return { ok: false as const, error: "বাকির রেকর্ডটি খুঁজে পাওয়া যায়নি" };
      }

      // Edit existing payment atomically
      if (parsed.data.id) {
        const existingPayment = await tx.duePayment.findFirst({
          where: { id: parsed.data.id, dueRecordId: record.id, userId: user.id },
        });
        if (!existingPayment) {
          return { ok: false as const, error: "পরিশোধের রেকর্ডটি খুঁজে পাওয়া যায়নি" };
        }

        const otherSettled = Math.max(0, record.settledMinor - existingPayment.amountMinor);
        const maxAllowed = Math.max(0, record.principalMinor - otherSettled);

        if (parsed.data.amount > maxAllowed) {
          return {
            ok: false as const,
            error: `সর্বোচ্চ ${formatBDT(maxAllowed, user.useBengaliDigits)} দিতে পারবেন`,
            fieldErrors: {
              amount: `সর্বোচ্চ ${formatBDT(maxAllowed, user.useBengaliDigits)} দিতে পারবেন`,
            },
          };
        }

        await tx.duePayment.update({
          where: { id: existingPayment.id },
          data: {
            amountMinor: parsed.data.amount,
            paidAt,
            note: parsed.data.note,
          },
        });

        const newSettled = otherSettled + parsed.data.amount;
        const newStatus = computeDueStatus(record.principalMinor, newSettled);

        await tx.dueRecord.update({
          where: { id: record.id },
          data: {
            settledMinor: newSettled,
            status: newStatus,
          },
        });

        return { ok: true as const, status: newStatus, edited: true as const };
      }

      const remainingMinor = Math.max(0, record.principalMinor - record.settledMinor);
      if (remainingMinor === 0) {
        return { ok: false as const, error: "এই হিসাবটি ইতিমধ্যে সম্পূর্ণ পরিশোধিত হয়েছে" };
      }

      if (parsed.data.amount > remainingMinor) {
        return {
          ok: false as const,
          error: `বাকি টাকার পরিমাণ ${formatBDT(remainingMinor, user.useBengaliDigits)} — এর বেশি যোগ করা যাবে না`,
          fieldErrors: {
            amount: `সর্বোচ্চ ${formatBDT(remainingMinor, user.useBengaliDigits)} যোগ করতে পারবেন`,
          },
        };
      }

      await tx.duePayment.create({
        data: {
          dueRecordId: record.id,
          userId: user.id,
          amountMinor: parsed.data.amount,
          paidAt,
          note: parsed.data.note,
        },
      });

      const newSettled = record.settledMinor + parsed.data.amount;
      const newStatus = computeDueStatus(record.principalMinor, newSettled);

      await tx.dueRecord.update({
        where: { id: record.id },
        data: {
          settledMinor: newSettled,
          status: newStatus,
        },
      });

      return { ok: true as const, status: newStatus, edited: false as const };
    });

    if (!txResult.ok) {
      return {
        ok: false,
        error: txResult.error,
        fieldErrors: txResult.fieldErrors,
      };
    }

    revalidatePath("/", "layout");
    return {
      ok: true,
      message: txResult.edited
        ? "কিস্তি/পরিশোধের তথ্য হালনাগাদ হয়েছে"
        : txResult.status === "SETTLED"
          ? "সম্পূর্ণ হিসাব পরিশোধিত হয়েছে!"
          : "কিস্তি/পরিশোধ সফলভাবে যোগ হয়েছে",
    };
  } catch (err) {
    console.error("addDuePaymentAction error:", err);
    return { ok: false, error: "পরিশোধ সংরক্ষণ করতে সমস্যা হয়েছে" };
  }
}

export async function deleteDuePaymentAction(paymentId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      const payment = await tx.duePayment.findFirst({
        where: { id: paymentId, userId: user.id },
        include: { dueRecord: true },
      });

      if (!payment) {
        return { ok: false as const, error: "পরিশোধের রেকর্ডটি পাওয়া যায়নি" };
      }

      await tx.duePayment.delete({ where: { id: payment.id } });

      const newSettled = Math.max(0, payment.dueRecord.settledMinor - payment.amountMinor);
      const newStatus = computeDueStatus(payment.dueRecord.principalMinor, newSettled);

      await tx.dueRecord.update({
        where: { id: payment.dueRecordId },
        data: {
          settledMinor: newSettled,
          status: newStatus,
        },
      });

      return { ok: true as const };
    });

    if (!txResult.ok) {
      return { ok: false, error: txResult.error };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "পরিশোধের এন্ট্রি মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteDuePaymentAction error:", err);
    return { ok: false, error: "পরিশোধের এন্ট্রি মোছা যায়নি" };
  }
}

export async function sendDueRemindersEmailAction(
  dueRecordId?: string
): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const records = await prisma.dueRecord.findMany({
      where: {
        userId: user.id,
        status: { in: ["OPEN", "PARTIAL"] },
        ...(dueRecordId ? { id: dueRecordId } : {}),
      },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    });

    if (records.length === 0) {
      return { ok: false, error: "কোনো চলমান বাকি/দেনা পাওয়া যায়নি" };
    }

    await sendDueReminderEmail({
      to: user.email,
      name: user.name,
      dues: records.map((r) => {
        const remaining = Math.max(0, r.principalMinor - r.settledMinor);
        return {
          counterpartyName: r.counterpartyName,
          direction: r.direction,
          remainingFormatted: formatBDT(remaining, user.useBengaliDigits),
          dueDateLabel: r.dueDate
            ? formatDhakaDate(r.dueDate, user.useBengaliDigits)
            : "তারিখ নির্ধারিত নয়",
          overdue: isOverdueInDhaka(r.dueDate),
        };
      }),
    });

    return {
      ok: true,
      message: `আপনার ইমেইলে (${user.email}) বাকি ও দেনার রিমাইন্ডার পাঠানো হয়েছে`,
    };
  } catch (err) {
    console.error("sendDueRemindersEmailAction error:", err);
    return {
      ok: false,
      error: "ইমেইল রিমাইন্ডার পাঠানো যায়নি। মেইল সার্ভার কনফিগারেশন যাচাই করুন।",
    };
  }
}
