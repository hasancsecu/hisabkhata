"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseDhakaDateInput } from "@/lib/timezone";
import {
  accountSchema,
  accountTransferSchema,
  extractFieldErrors,
  type ActionResult,
} from "@/lib/validators";

export interface AccountInput {
  id?: string;
  name: string;
  type: "CASH" | "MOBILE_BANKING" | "BANK" | "OTHER";
  openingBalance?: string;
}

export async function saveAccountAction(input: AccountInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = accountSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const duplicate = await prisma.account.findFirst({
      where: {
        userId: user.id,
        name: parsed.data.name,
        ...(parsed.data.id ? { NOT: { id: parsed.data.id } } : {}),
      },
      select: { id: true },
    });

    if (duplicate) {
      return {
        ok: false,
        error: "এই নামে আগেই একটি অ্যাকাউন্ট আছে",
        fieldErrors: { name: "ভিন্ন একটি নাম দিন" },
      };
    }

    if (parsed.data.id) {
      const existing = await prisma.account.findFirst({
        where: { id: parsed.data.id, userId: user.id },
        select: { id: true },
      });

      if (!existing) {
        return { ok: false, error: "অ্যাকাউন্টটি খুঁজে পাওয়া যায়নি" };
      }

      await prisma.account.update({
        where: { id: existing.id },
        data: {
          name: parsed.data.name,
          type: parsed.data.type,
          openingBalanceMinor: parsed.data.openingBalance,
        },
      });

      revalidatePath("/", "layout");
      return { ok: true, message: "অ্যাকাউন্টের তথ্য হালনাগাদ হয়েছে" };
    }

    await prisma.account.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        type: parsed.data.type,
        openingBalanceMinor: parsed.data.openingBalance,
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "নতুন ওয়ালেট/অ্যাকাউন্ট যোগ হয়েছে" };
  } catch (err) {
    console.error("saveAccountAction error:", err);
    return { ok: false, error: "অ্যাকাউন্ট সংরক্ষণ করা যায়নি" };
  }
}

export async function deleteAccountAction(accountId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const account = await prisma.account.findFirst({
      where: { id: accountId, userId: user.id },
      select: { id: true },
    });

    if (!account) {
      return { ok: false, error: "অ্যাকাউন্টটি খুঁজে পাওয়া যায়নি" };
    }

    const transferCount = await prisma.accountTransfer.count({
      where: {
        userId: user.id,
        OR: [{ fromAccountId: account.id }, { toAccountId: account.id }],
      },
    });

    if (transferCount > 0) {
      return {
        ok: false,
        error:
          "এই অ্যাকাউন্টে ট্রান্সফার ইতিহাস আছে। ডেটা নিরাপদ রাখতে এটি সরাসরি মোছা যাবে না — আগে সংশ্লিষ্ট ট্রান্সফারগুলো মুছুন।",
      };
    }

    await prisma.account.delete({ where: { id: account.id } });

    revalidatePath("/", "layout");
    return { ok: true, message: "অ্যাকাউন্টটি মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteAccountAction error:", err);
    return { ok: false, error: "অ্যাকাউন্টটি মোছা যায়নি" };
  }
}

export async function createTransferAction(input: {
  fromAccountId: string;
  toAccountId: string;
  amount: string;
  transferredAt: string;
  note?: string;
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = accountTransferSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const accounts = await prisma.account.findMany({
      where: {
        userId: user.id,
        id: { in: [parsed.data.fromAccountId, parsed.data.toAccountId] },
      },
      select: { id: true },
    });

    if (accounts.length < 2) {
      return { ok: false, error: "নির্বাচিত অ্যাকাউন্টগুলো পাওয়া যায়নি" };
    }

    const transferredAt = parseDhakaDateInput(parsed.data.transferredAt);

    await prisma.accountTransfer.create({
      data: {
        userId: user.id,
        fromAccountId: parsed.data.fromAccountId,
        toAccountId: parsed.data.toAccountId,
        amountMinor: parsed.data.amount,
        transferredAt,
        note: parsed.data.note,
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "অ্যাকাউন্ট ট্রান্সফার সম্পন্ন হয়েছে" };
  } catch (err) {
    console.error("createTransferAction error:", err);
    return { ok: false, error: "ট্রান্সফার সম্পন্ন করা যায়নি" };
  }
}

export async function deleteTransferAction(transferId: string): Promise<ActionResult> {
  const user = await requireUser();

  try {
    const deleted = await prisma.accountTransfer.deleteMany({
      where: { id: transferId, userId: user.id },
    });

    if (deleted.count === 0) {
      return { ok: false, error: "ট্রান্সফার রেকর্ডটি খুঁজে পাওয়া যায়নি" };
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "ট্রান্সফার মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("deleteTransferAction error:", err);
    return { ok: false, error: "ট্রান্সফার মোছা যায়নি" };
  }
}
