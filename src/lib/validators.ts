import { z } from "zod";
import { MAX_AMOUNT_MINOR } from "./constants";
import { parseAmountToMinor } from "./currency";
import { getTodayDhakaISO } from "./timezone";

const isNotFutureDhakaDate = (val: string) => val.slice(0, 10) <= getTodayDhakaISO();

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "ইমেইল দিন")
    .email("সঠিক ইমেইল ঠিকানা লিখুন")
    .toLowerCase(),
  password: z.string().min(1, "পাসওয়ার্ড দিন"),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "নাম কমপক্ষে ২ অক্ষরের হতে হবে")
      .max(80, "নাম ৮০ অক্ষরের মধ্যে হতে হবে"),
    email: z
      .string()
      .trim()
      .min(1, "ইমেইল দিন")
      .email("সঠিক ইমেইল ঠিকানা লিখুন")
      .toLowerCase(),
    password: z
      .string()
      .min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে")
      .max(100, "পাসওয়ার্ড অনেক বড়"),
    confirmPassword: z.string().min(1, "পাসওয়ার্ড নিশ্চিত করুন"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "দুটি পাসওয়ার্ড মেলেনি",
    path: ["confirmPassword"],
  });

export const amountMinorField = z
  .string()
  .trim()
  .min(1, "পরিমাণ লিখুন")
  .transform((val, ctx) => {
    const minor = parseAmountToMinor(val);
    if (minor === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "সঠিক পরিমাণ লিখুন (শূন্যের বেশি, সর্বোচ্চ ২ দশমিক স্থান)",
      });
      return z.NEVER;
    }
    if (minor > MAX_AMOUNT_MINOR) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "পরিমাণ সর্বোচ্চ ৳ ২,০০,০০,০০০ হতে পারে",
      });
      return z.NEVER;
    }
    return minor;
  });

export const transactionSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["INCOME", "EXPENSE"], {
    errorMap: () => ({ message: "লেনদেনের ধরন নির্বাচন করুন" }),
  }),
  amount: amountMinorField,
  categoryId: z.string().optional().nullable(),
  accountId: z.string().optional().nullable(),
  occurredAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, "সঠিক তারিখ নির্বাচন করুন")
    .refine(isNotFutureDhakaDate, "ভবিষ্যতের তারিখ নির্বাচন করা যাবে না"),
  note: z.string().trim().max(300, "নোট সর্বোচ্চ ৩০০ অক্ষরের হতে পারে").optional().default(""),
});

export const dueRecordSchema = z.object({
  id: z.string().optional(),
  direction: z.enum(["PAYABLE", "RECEIVABLE"], {
    errorMap: () => ({ message: "বাকির ধরন নির্বাচন করুন" }),
  }),
  counterpartyName: z
    .string()
    .trim()
    .min(1, "ব্যক্তি বা প্রতিষ্ঠানের নাম লিখুন")
    .max(100, "নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে"),
  counterpartyPhone: z
    .string()
    .trim()
    .max(25, "ফোন নম্বর সর্বোচ্চ ২৫ অক্ষরের হতে পারে")
    .optional()
    .nullable()
    .refine(
      (val) => !val || /^[০-৯0-9+\-\s()]{7,20}$/.test(val),
      "সঠিক ফোন নম্বর লিখুন (৭–২০ সংখ্যা)"
    ),
  principal: amountMinorField,
  dueDate: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
      "সঠিক পরিশোধের তারিখ নির্বাচন করুন"
    )
    .refine(
      (val) => !val || isNotFutureDhakaDate(val),
      "ভবিষ্যতের তারিখ নির্বাচন করা যাবে না"
    ),
  note: z.string().trim().max(300, "নোট সর্বোচ্চ ৩০০ অক্ষরের হতে পারে").optional().default(""),
});

export const duePaymentSchema = z.object({
  id: z.string().optional(),
  dueRecordId: z.string().min(1, "বাকি রেকর্ড নির্বাচন করা হয়নি"),
  amount: amountMinorField,
  paidAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, "সঠিক তারিখ নির্বাচন করুন")
    .refine(isNotFutureDhakaDate, "ভবিষ্যতের তারিখ নির্বাচন করা যাবে না"),
  note: z.string().trim().max(250, "নোট সর্বোচ্চ ২৫০ অক্ষরের হতে পারে").optional().default(""),
});

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "ক্যাটাগরির নাম লিখুন")
    .max(50, "নাম সর্বোচ্চ ৫০ অক্ষরের হতে পারে"),
  type: z.enum(["INCOME", "EXPENSE"], {
    errorMap: () => ({ message: "ক্যাটাগরির ধরন নির্বাচন করুন" }),
  }),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "সঠিক রঙ নির্বাচন করুন")
    .default("#10b981"),
});

export const settingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "নাম কমপক্ষে ২ অক্ষরের হতে হবে")
    .max(80, "নাম ৮০ অক্ষরের মধ্যে হতে হবে"),
  useBengaliDigits: z.boolean(),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "ইমেইল দিন")
    .email("সঠিক ইমেইল ঠিকানা লিখুন")
    .toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, "রিসেট টোকেন পাওয়া যায়নি"),
    password: z
      .string()
      .min(6, "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে")
      .max(100, "পাসওয়ার্ড অনেক বড়"),
    confirmPassword: z.string().min(1, "নতুন পাসওয়ার্ড নিশ্চিত করুন"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "দুটি পাসওয়ার্ড মেলেনি",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "বর্তমান পাসওয়ার্ড দিন"),
    newPassword: z
      .string()
      .min(6, "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে")
      .max(100, "পাসওয়ার্ড অনেক বড়"),
    confirmPassword: z.string().min(1, "নতুন পাসওয়ার্ড নিশ্চিত করুন"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "নতুন দুটি পাসওয়ার্ড মেলেনি",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "নতুন পাসওয়ার্ড বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে",
    path: ["newPassword"],
  });

export const accountSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1, "অ্যাকাউন্টের নাম লিখুন")
    .max(50, "নাম সর্বোচ্চ ৫০ অক্ষরের হতে পারে"),
  type: z.enum(["CASH", "MOBILE_BANKING", "BANK", "OTHER"], {
    errorMap: () => ({ message: "অ্যাকাউন্টের ধরন নির্বাচন করুন" }),
  }),
  openingBalance: z
    .string()
    .trim()
    .optional()
    .default("0")
    .transform((val, ctx) => {
      if (!val || val === "0" || val === "০") return 0;
      const minor = parseAmountToMinor(val);
      if (minor === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "সঠিক প্রারম্ভিক ব্যালেন্স লিখুন",
        });
        return z.NEVER;
      }
      if (minor > MAX_AMOUNT_MINOR) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "পরিমাণ সর্বোচ্চ ৳ ২,০০,০০,০০০ হতে পারে",
        });
        return z.NEVER;
      }
      return minor;
    }),
});

export const accountTransferSchema = z
  .object({
    fromAccountId: z.string().min(1, "প্রেরক অ্যাকাউন্ট নির্বাচন করুন"),
    toAccountId: z.string().min(1, "প্রাপক অ্যাকাউন্ট নির্বাচন করুন"),
    amount: amountMinorField,
    transferredAt: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, "সঠিক তারিখ নির্বাচন করুন")
      .refine(isNotFutureDhakaDate, "ভবিষ্যতের তারিখ নির্বাচন করা যাবে না"),
    note: z.string().trim().max(250, "নোট সর্বোচ্চ ২৫০ অক্ষরের হতে পারে").optional().default(""),
  })
  .refine((data) => data.fromAccountId !== data.toAccountId, {
    message: "প্রেরক ও প্রাপক অ্যাকাউন্ট একই হতে পারবে না",
    path: ["toAccountId"],
  });

export const budgetSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().min(1, "ব্যয়ের ক্যাটাগরি নির্বাচন করুন"),
  month: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, "সঠিক মাস নির্বাচন করুন"),
  limit: amountMinorField,
});

export const recurringRuleSchema = z.object({
  id: z.string().optional(),
  kind: z.enum(["INCOME", "EXPENSE", "INVESTMENT"], {
    errorMap: () => ({ message: "ধরন নির্বাচন করুন" }),
  }),
  title: z
    .string()
    .trim()
    .min(1, "শিরোনাম লিখুন")
    .max(100, "শিরোনাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে"),
  categoryId: z.string().optional().nullable(),
  investmentCategoryId: z.string().optional().nullable(),
  accountId: z.string().optional().nullable(),
  amount: amountMinorField,
  dayOfMonth: z.coerce
    .number()
    .int("পূর্ণসংখ্যা দিন")
    .min(1, "১ থেকে ২৮-এর মধ্যে দিন নির্বাচন করুন")
    .max(28, "১ থেকে ২৮-এর মধ্যে দিন নির্বাচন করুন"),
  active: z.boolean().default(true),
  note: z.string().trim().max(250, "নোট সর্বোচ্চ ২৫০ অক্ষরের হতে পারে").optional().default(""),
});

export const savingsGoalSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1, "লক্ষ্যমাত্রার নাম লিখুন")
    .max(100, "নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে"),
  target: amountMinorField,
  saved: z
    .string()
    .trim()
    .optional()
    .default("0")
    .transform((val, ctx) => {
      if (!val || val === "0" || val === "০") return 0;
      const minor = parseAmountToMinor(val);
      if (minor === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "সঠিক পরিমাণ লিখুন",
        });
        return z.NEVER;
      }
      if (minor > MAX_AMOUNT_MINOR) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "পরিমাণ সর্বোচ্চ ৳ ২,০০,০০,০০০ হতে পারে",
        });
        return z.NEVER;
      }
      return minor;
    }),
  note: z.string().trim().max(300, "নোট সর্বোচ্চ ৩০০ অক্ষরের হতে পারে").optional().default(""),
});

export const goalContributionSchema = z.object({
  goalId: z.string().min(1, "লক্ষ্যমাত্রা নির্বাচন করুন"),
  amount: amountMinorField,
  mode: z.enum(["ADD", "SUBTRACT"]).default("ADD"),
});

export const investmentCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "ক্যাটাগরির নাম লিখুন")
    .max(50, "নাম সর্বোচ্চ ৫০ অক্ষরের হতে পারে"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "সঠিক রঙ নির্বাচন করুন")
    .default("#8b5cf6"),
});

export const investmentSchema = z.object({
  id: z.string().optional(),
  categoryId: z.string().optional().nullable(),
  accountId: z.string().optional().nullable(),
  name: z
    .string()
    .trim()
    .min(1, "বিনিয়োগ বা সঞ্চয়ের নাম লিখুন")
    .max(100, "নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে"),
  institution: z
    .string()
    .trim()
    .max(100, "প্রতিষ্ঠানের নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে")
    .optional()
    .nullable(),
  amount: amountMinorField,
  investedAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, "সঠিক তারিখ নির্বাচন করুন")
    .refine(isNotFutureDhakaDate, "ভবিষ্যতের তারিখ নির্বাচন করা যাবে না"),
  note: z.string().trim().max(300, "নোট সর্বোচ্চ ৩০০ অক্ষরের হতে পারে").optional().default(""),
});

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export function extractFieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !result[key]) {
      result[key] = issue.message;
    }
  }
  return result;
}
