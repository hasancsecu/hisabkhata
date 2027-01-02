"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorizeAdminAction } from "@/lib/admin-auth";
import { ADMIN_SCOPES, normalizeAdminScopes } from "@/lib/admin-scopes";
import { hashPassword } from "@/lib/auth";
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
