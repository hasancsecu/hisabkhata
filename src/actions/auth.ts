"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  clearSessionCookie,
  hashPassword,
  requireUser,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_CATEGORIES,
  DEFAULT_INVESTMENT_CATEGORIES,
} from "@/lib/constants";
import {
  extractFieldErrors,
  loginSchema,
  registerSchema,
  settingsSchema,
  type ActionResult,
} from "@/lib/validators";

export async function loginAction(formData: {
  email: string;
  password: string;
}): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });

    if (!user) {
      return { ok: false, error: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়" };
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return { ok: false, error: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়" };
    }

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
    });

    return { ok: true, message: "সফলভাবে লগইন হয়েছে" };
  } catch (err) {
    console.error("loginAction error:", err);
    return { ok: false, error: "লগইন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" };
  }
}

export async function registerAction(formData: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "তথ্যগুলো সঠিকভাবে পূরণ করুন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });

    if (existing) {
      return {
        ok: false,
        error: "এই ইমেইল দিয়ে আগেই একটি অ্যাকাউন্ট খোলা হয়েছে",
        fieldErrors: { email: "এই ইমেইলটি ইতিমধ্যে ব্যবহৃত হয়েছে" },
      };
    }

    const passwordHash = await hashPassword(parsed.data.password);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          passwordHash,
          timezone: "Asia/Dhaka",
          currency: "BDT",
          useBengaliDigits: true,
        },
        select: { id: true, email: true, name: true },
      });

      // Seed default Bengali income & expense categories for the new user
      await tx.category.createMany({
        data: DEFAULT_CATEGORIES.map((cat) => ({
          userId: createdUser.id,
          name: cat.name,
          type: cat.type,
          color: cat.color,
        })),
        skipDuplicates: true,
      });

      // Seed default Bengali investment categories for the new user
      await tx.investmentCategory.createMany({
        data: DEFAULT_INVESTMENT_CATEGORIES.map((cat) => ({
          userId: createdUser.id,
          name: cat.name,
          color: cat.color,
        })),
        skipDuplicates: true,
      });

      // Seed default wallets/accounts for the new user
      await tx.account.createMany({
        data: DEFAULT_ACCOUNTS.map((acc) => ({
          userId: createdUser.id,
          name: acc.name,
          type: acc.type,
          openingBalanceMinor: 0,
        })),
        skipDuplicates: true,
      });

      return createdUser;
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
    });

    return { ok: true, message: "অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে" };
  } catch (err) {
    console.error("registerAction error:", err);
    return { ok: false, error: "অ্যাকাউন্ট তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" };
  }
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}

export async function updateSettingsAction(input: {
  name: string;
  useBengaliDigits: boolean;
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = settingsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: parsed.data.name,
        useBengaliDigits: parsed.data.useBengaliDigits,
      },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: parsed.data.name,
    });

    revalidatePath("/", "layout");
    return { ok: true, message: "সেটিংস সংরক্ষিত হয়েছে" };
  } catch (err) {
    console.error("updateSettingsAction error:", err);
    return { ok: false, error: "সেটিংস সংরক্ষণ করা যায়নি" };
  }
}
