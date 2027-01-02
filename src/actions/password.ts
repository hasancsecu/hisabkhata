"use server";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { revalidateUserProfile } from "@/lib/cache";
import { sendPasswordResetEmail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import {
  changePasswordSchema,
  extractFieldErrors,
  forgotPasswordSchema,
  resetPasswordSchema,
  type ActionResult,
} from "@/lib/validators";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function resolveAppOrigin(): Promise<string> {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl && /^https?:\/\//.test(envUrl) && !envUrl.includes("localhost")) {
    return envUrl.replace(/\/$/, "");
  }

  const hdrs = await headers();
  const origin = hdrs.get("origin");
  if (origin && /^https?:\/\//.test(origin)) {
    return origin.replace(/\/$/, "");
  }

  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") ?? (host?.includes("localhost") ? "http" : "https");
  if (host) {
    return `${proto}://${host}`;
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  return "http://localhost:3000";
}

export async function forgotPasswordAction(input: { email: string }): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক ইমেইল ঠিকানা লিখুন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const genericSuccess =
    "এই ইমেইলে একটি অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। অনুগ্রহ করে ইনবক্স ও স্প্যাম ফোল্ডার দেখুন।";

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true, name: true },
    });

    // Enumeration-safe: return same message even when account does not exist
    if (!user) {
      return { ok: true, message: genericSuccess };
    }

    const rawToken = crypto.randomBytes(32).toString("base64url");
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({
        where: {
          userId: user.id,
          usedAt: null,
        },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const appOrigin = await resolveAppOrigin();
    const resetUrl = `${appOrigin}/reset-password?token=${encodeURIComponent(rawToken)}`;

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    return { ok: true, message: genericSuccess };
  } catch (err) {
    console.error("forgotPasswordAction error:", err);
    return {
      ok: false,
      error: "ইমেইল পাঠাতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    };
  }
}

export async function resetPasswordAction(input: {
  token: string;
  password: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "তথ্যগুলো সঠিকভাবে পূরণ করুন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const tokenHash = hashResetToken(parsed.data.token);
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });

    if (!record) {
      return { ok: false, error: "রিসেট লিংকটি অবৈধ। নতুন লিংকের জন্য আবার অনুরোধ করুন।" };
    }

    if (record.usedAt) {
      return {
        ok: false,
        error: "এই রিসেট লিংকটি ইতিমধ্যে ব্যবহার করা হয়েছে। অনুগ্রহ করে নতুন লিংক নিন।",
      };
    }

    if (record.expiresAt.getTime() < Date.now()) {
      return {
        ok: false,
        error: "রিসেট লিংকটির মেয়াদ শেষ হয়ে গেছে। নতুন লিংকের জন্য আবার অনুরোধ করুন।",
      };
    }

    const newHash = await hashPassword(parsed.data.password);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash: newHash, mustChangePassword: false },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.deleteMany({
        where: {
          userId: record.userId,
          id: { not: record.id },
        },
      }),
    ]);

    return {
      ok: true,
      message: "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।",
    };
  } catch (err) {
    console.error("resetPasswordAction error:", err);
    return { ok: false, error: "পাসওয়ার্ড রিসেট করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" };
  }
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "তথ্যগুলো সঠিকভাবে পূরণ করুন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true },
    });

    if (!dbUser) {
      return { ok: false, error: "ব্যবহারকারী খুঁজে পাওয়া যায়নি" };
    }

    const matches = await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash);
    if (!matches) {
      return {
        ok: false,
        error: "বর্তমান পাসওয়ার্ড সঠিক নয়",
        fieldErrors: { currentPassword: "বর্তমান পাসওয়ার্ড সঠিক নয়" },
      };
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash, mustChangePassword: false },
    });
    revalidateUserProfile(user.id);

    return { ok: true, message: "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!" };
  } catch (err) {
    console.error("changePasswordAction error:", err);
    return { ok: false, error: "পাসওয়ার্ড পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।" };
  }
}
