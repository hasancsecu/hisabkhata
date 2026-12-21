import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "পাসওয়ার্ড রিসেট",
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[360px] w-full rounded-2xl" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
