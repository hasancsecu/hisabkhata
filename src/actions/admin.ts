"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { authorizeAdminAction } from "@/lib/admin-auth";
import { ADMIN_SCOPES, normalizeAdminScopes } from "@/lib/admin-scopes";
import { hashPassword } from "@/lib/auth";
import { sendAdminEmail } from "@/lib/mail";
import {
  revalidateBudgets,
  revalidateDues,
  revalidateGoals,
  revalidateInvestments,
  revalidateRecurring,
  revalidateTransactions,
  revalidateUserProfile,
} from "@/lib/cache";
import { prisma } from "@/lib/prisma";
import { extractFieldErrors, type ActionResult } from "@/lib/validators";

const adminUpdateUserSchema = z.object({
  userId: z.string().min(1),
  name: z
    .string()
    .trim()
    .min(2, "নাম কমপক্ষে ২ অক্ষরের হতে হবে")
    .max(80, "নাম সর্বোচ্চ ৮০ অক্ষরের হতে পারে"),
  role: z.enum(["USER", "ADMIN"]),
  isActive: z.boolean(),
  adminScopes: z.array(z.string()).default([]),
  useBengaliDigits: z.boolean(),
});

const adminResetPasswordSchema = z.object({
  userId: z.string().min(1),
  newPassword: z
    .string()
    .min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে")
    .max(100, "পাসওয়ার্ড অনেক বড়"),
  mustChangePassword: z.boolean().default(true),
});

export async function adminUpdateUserAction(input: {
  userId: string;
  name: string;
  role: "USER" | "ADMIN";
  isActive: boolean;
  adminScopes: string[];
  useBengaliDigits: boolean;
}): Promise<ActionResult> {
  const auth = await authorizeAdminAction(ADMIN_SCOPES.USERS_WRITE);
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = adminUpdateUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const { userId, name, role, isActive, adminScopes, useBengaliDigits } =
    parsed.data;

  // Prevent admin from locking themselves out
  if (userId === auth.admin.id) {
    if (!isActive) {
      return { ok: false, error: "নিজের অ্যাকাউন্ট স্থগিত করা যাবে না" };
    }
    if (role !== "ADMIN") {
      return { ok: false, error: "নিজের অ্যাডমিন রোল সরানো যাবে না" };
    }
  }

  const cleanScopes = role === "ADMIN" ? normalizeAdminScopes(adminScopes) : [];
  if (
    userId === auth.admin.id &&
    !cleanScopes.includes(ADMIN_SCOPES.USERS_WRITE)
  ) {
    return {
      ok: false,
      error: "নিজের অ্যাকাউন্ট থেকে users:write স্কোপ সরানো যাবে না",
    };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        role,
        isActive,
        adminScopes: cleanScopes,
        useBengaliDigits,
      },
    });

    revalidateUserProfile(userId);
    revalidatePath("/admin");
    revalidatePath(`/admin/users/${userId}`);
    return { ok: true, message: "ব্যবহারকারীর তথ্য হালনাগাদ হয়েছে" };
  } catch (err) {
    console.error("adminUpdateUserAction error:", err);
    return { ok: false, error: "তথ্য হালনাগাদ করা যায়নি" };
  }
}

export async function adminToggleUserStatusAction(
  userId: string,
  isActive: boolean
): Promise<ActionResult> {
  const auth = await authorizeAdminAction(ADMIN_SCOPES.USERS_WRITE);
  if (!auth.ok) return { ok: false, error: auth.error };

  if (userId === auth.admin.id && !isActive) {
    return { ok: false, error: "নিজের অ্যাকাউন্ট স্থগিত করা যাবে না" };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { isActive },
    });

    revalidateUserProfile(userId);
    revalidatePath("/admin");
    revalidatePath(`/admin/users/${userId}`);
    return {
      ok: true,
      message: isActive
        ? "ব্যবহারকারীর অ্যাকাউন্ট সক্রিয় করা হয়েছে"
        : "ব্যবহারকারীর অ্যাকাউন্ট স্থগিত করা হয়েছে",
    };
  } catch (err) {
    console.error("adminToggleUserStatusAction error:", err);
    return { ok: false, error: "অ্যাকাউন্টের অবস্থা পরিবর্তন করা যায়নি" };
  }
}

export async function adminResetUserPasswordAction(input: {
  userId: string;
  newPassword: string;
  mustChangePassword?: boolean;
}): Promise<ActionResult> {
  const auth = await authorizeAdminAction(ADMIN_SCOPES.USERS_PASSWORD);
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = adminResetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক পাসওয়ার্ড দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    const passwordHash = await hashPassword(parsed.data.newPassword);
    await prisma.user.update({
      where: { id: parsed.data.userId },
      data: {
        passwordHash,
        mustChangePassword: parsed.data.mustChangePassword,
      },
    });

    revalidateUserProfile(parsed.data.userId);
    revalidatePath("/admin");
    revalidatePath(`/admin/users/${parsed.data.userId}`);
    return { ok: true, message: "ব্যবহারকারীর পাসওয়ার্ড রিসেট হয়েছে" };
  } catch (err) {
    console.error("adminResetUserPasswordAction error:", err);
    return { ok: false, error: "পাসওয়ার্ড রিসেট করা যায়নি" };
  }
}

export async function adminDeleteUserAction(
  userId: string
): Promise<ActionResult> {
  const auth = await authorizeAdminAction(ADMIN_SCOPES.USERS_DELETE);
  if (!auth.ok) return { ok: false, error: auth.error };

  if (userId === auth.admin.id) {
    return { ok: false, error: "নিজের অ্যাডমিন অ্যাকাউন্ট মুছে ফেলা যাবে না" };
  }

  try {
    await prisma.user.delete({ where: { id: userId } });
    revalidatePath("/admin");
    return { ok: true, message: "ব্যবহারকারীর অ্যাকাউন্ট মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("adminDeleteUserAction error:", err);
    return { ok: false, error: "ব্যবহারকারী মুছে ফেলা যায়নি" };
  }
}

export type AdminManagedRecordType =
  | "transaction"
  | "due"
  | "investment"
  | "budget"
  | "goal"
  | "recurring";

export async function adminDeleteUserRecordAction(input: {
  targetUserId: string;
  recordType: AdminManagedRecordType;
  recordId: string;
}): Promise<ActionResult> {
  const auth = await authorizeAdminAction(ADMIN_SCOPES.USERS_DATA);
  if (!auth.ok) return { ok: false, error: auth.error };

  const { targetUserId, recordType, recordId } = input;

  try {
    let deletedCount = 0;

    if (recordType === "transaction") {
      const res = await prisma.transaction.deleteMany({
        where: { id: recordId, userId: targetUserId },
      });
      deletedCount = res.count;
      if (deletedCount > 0) revalidateTransactions(targetUserId);
    } else if (recordType === "due") {
      const res = await prisma.dueRecord.deleteMany({
        where: { id: recordId, userId: targetUserId },
      });
      deletedCount = res.count;
      if (deletedCount > 0) revalidateDues(targetUserId);
    } else if (recordType === "investment") {
      const res = await prisma.investment.deleteMany({
        where: { id: recordId, userId: targetUserId },
      });
      deletedCount = res.count;
      if (deletedCount > 0) revalidateInvestments(targetUserId);
    } else if (recordType === "budget") {
      const res = await prisma.budget.deleteMany({
        where: { id: recordId, userId: targetUserId },
      });
      deletedCount = res.count;
      if (deletedCount > 0) revalidateBudgets(targetUserId);
    } else if (recordType === "goal") {
      const res = await prisma.savingsGoal.deleteMany({
        where: { id: recordId, userId: targetUserId },
      });
      deletedCount = res.count;
      if (deletedCount > 0) revalidateGoals(targetUserId);
    } else if (recordType === "recurring") {
      const res = await prisma.recurringRule.deleteMany({
        where: { id: recordId, userId: targetUserId },
      });
      deletedCount = res.count;
      if (deletedCount > 0) revalidateRecurring(targetUserId);
    }

    if (deletedCount === 0) {
      return { ok: false, error: "রেকর্ডটি পাওয়া যায়নি" };
    }

    revalidatePath("/admin");
    revalidatePath(`/admin/users/${targetUserId}`);
    return { ok: true, message: "রেকর্ডটি মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("adminDeleteUserRecordAction error:", err);
    return { ok: false, error: "রেকর্ডটি মুছে ফেলা যায়নি" };
  }
}

const adminEmailSchema = z.object({
  target: z.enum(["SINGLE", "ALL_ACTIVE", "ALL"]),
  userId: z.string().optional(),
  subject: z
    .string()
    .trim()
    .min(2, "ইমেইলের বিষয় লিখুন")
    .max(150, "বিষয় সর্বোচ্চ ১৫০ অক্ষরের হতে পারে"),
  message: z
    .string()
    .trim()
    .min(2, "বার্তা লিখুন")
    .max(5000, "বার্তা সর্বোচ্চ ৫০০০ অক্ষরের হতে পারে"),
});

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
  const proto =
    hdrs.get("x-forwarded-proto") ??
    (host?.includes("localhost") ? "http" : "https");
  if (host) {
    return `${proto}://${host}`;
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  return "http://localhost:3000";
}

export async function sendAdminEmailAction(input: {
  target: "SINGLE" | "ALL_ACTIVE" | "ALL";
  userId?: string;
  subject: string;
  message: string;
}): Promise<ActionResult<{ sent: number }>> {
  const auth = await authorizeAdminAction(ADMIN_SCOPES.USERS_EMAIL);
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = adminEmailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  const { target, userId, subject, message } = parsed.data;

  try {
    const recipients = await prisma.user.findMany({
      where:
        target === "SINGLE"
          ? { id: userId ?? "" }
          : target === "ALL_ACTIVE"
            ? { isActive: true, role: "USER" }
            : { role: "USER" },
      select: { id: true, email: true, name: true },
    });

    if (recipients.length === 0) {
      return { ok: false, error: "কোনো প্রাপক পাওয়া যায়নি" };
    }

    const appUrl = await resolveAppOrigin();
    let sent = 0;
    let failed = 0;
    for (const r of recipients) {
      try {
        await sendAdminEmail({
          to: r.email,
          name: r.name,
          subject,
          message,
          appUrl,
        });
        sent++;
        await prisma.adminEmailLog.create({
          data: {
            sentById: auth.admin.id,
            recipientId: r.id,
            recipientEmail: r.email,
            recipientName: r.name,
            targetMode: target,
            subject,
            message,
            status: "SENT",
          },
        });
      } catch (sendErr) {
        failed++;
        const errMsg =
          sendErr instanceof Error ? sendErr.message : "Unknown error";
        await prisma.adminEmailLog.create({
          data: {
            sentById: auth.admin.id,
            recipientId: r.id,
            recipientEmail: r.email,
            recipientName: r.name,
            targetMode: target,
            subject,
            message,
            status: "FAILED",
            errorMessage: errMsg.slice(0, 300),
          },
        });
      }
    }

    revalidatePath("/admin/email");

    if (sent === 0 && failed > 0) {
      return {
        ok: false,
        error:
          "ইমেইল পাঠানো যায়নি। GMAIL_USER ও GMAIL_APP_PASSWORD কনফিগারেশন যাচাই করুন।",
      };
    }

    return {
      ok: true,
      message:
        failed > 0
          ? `${sent}টি ইমেইল পাঠানো হয়েছে, ${failed}টি ব্যর্থ হয়েছে`
          : `${sent}টি ইমেইল সফলভাবে পাঠানো হয়েছে`,
      data: { sent },
    };
  } catch (err) {
    console.error("sendAdminEmailAction error:", err);
    return {
      ok: false,
      error:
        "ইমেইল পাঠানো যায়নি। GMAIL_USER ও GMAIL_APP_PASSWORD কনফিগারেশন যাচাই করুন।",
    };
  }
}

export async function adminUpdateContactMessageStatusAction(
  messageId: string,
  status: "UNREAD" | "READ" | "REPLIED"
): Promise<ActionResult> {
  const auth = await authorizeAdminAction(ADMIN_SCOPES.USERS_WRITE);
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    await prisma.contactMessage.update({
      where: { id: messageId },
      data: { status },
    });
    revalidatePath("/admin/messages");
    return { ok: true, message: "বার্তার অবস্থা হালনাগাদ হয়েছে" };
  } catch (err) {
    console.error("adminUpdateContactMessageStatusAction error:", err);
    return { ok: false, error: "বার্তার অবস্থা পরিবর্তন করা যায়নি" };
  }
}

export async function adminDeleteContactMessageAction(
  messageId: string
): Promise<ActionResult> {
  const auth = await authorizeAdminAction(ADMIN_SCOPES.USERS_DATA);
  if (!auth.ok) return { ok: false, error: auth.error };

  try {
    await prisma.contactMessage.delete({ where: { id: messageId } });
    revalidatePath("/admin/messages");
    return { ok: true, message: "বার্তাটি মুছে ফেলা হয়েছে" };
  } catch (err) {
    console.error("adminDeleteContactMessageAction error:", err);
    return { ok: false, error: "বার্তাটি মুছে ফেলা যায়নি" };
  }
}
