"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { sendContactAdminEmail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";
import { extractFieldErrors, type ActionResult } from "@/lib/validators";

const contactSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(2, "বিষয় কমপক্ষে ২ অক্ষরের হতে হবে")
    .max(150, "বিষয় সর্বোচ্চ ১৫০ অক্ষরের হতে পারে"),
  message: z
    .string()
    .trim()
    .min(5, "বার্তা কমপক্ষে ৫ অক্ষরের হতে হবে")
    .max(3000, "বার্তা সর্বোচ্চ ৩০০০ অক্ষরের হতে পারে"),
});

export async function sendContactMessageAction(input: {
  subject: string;
  message: string;
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = contactSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: "সঠিক তথ্য দিন",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  try {
    await prisma.contactMessage.create({
      data: {
        userId: user.id,
        senderName: user.name,
        senderEmail: user.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: "UNREAD",
      },
    });

    await sendContactAdminEmail({
      fromName: user.name,
      fromEmail: user.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });

    revalidatePath("/admin/messages");

    return {
      ok: true,
      message: "আপনার বার্তা সফলভাবে পাঠানো হয়েছে! শীঘ্রই ইমেইলে উত্তর দেওয়া হবে।",
    };
  } catch (err) {
    console.error("sendContactMessageAction error:", err);
    return {
      ok: false,
      error: "বার্তা পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    };
  }
}
