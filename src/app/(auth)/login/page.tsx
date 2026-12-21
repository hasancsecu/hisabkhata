import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "লগইন",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[420px] w-full rounded-2xl" />}>
      <LoginForm />
    </Suspense>
  );
}
