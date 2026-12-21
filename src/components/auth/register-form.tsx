"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { registerAction } from "@/actions/auth";
import { extractFieldErrors, registerSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const clientCheck = registerSchema.safeParse({
      name,
      email,
      password,
      confirmPassword,
    });
    if (!clientCheck.success) {
      const errs = extractFieldErrors(clientCheck.error);
      setFieldErrors(errs);
      setFormError(Object.values(errs)[0] ?? "তথ্যগুলো সঠিকভাবে পূরণ করুন");
      return;
    }

    startTransition(async () => {
      const res = await registerAction({ name, email, password, confirmPassword });
      if (!res.ok) {
        setFormError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "অ্যাকাউন্ট তৈরি হয়েছে!");
      router.push("/");
      router.refresh();
    });
  };

  return (
    <Card className="border-border/80 shadow-lg">
      <CardHeader className="space-y-1.5 text-center sm:p-6">
        <CardTitle className="text-2xl font-bold">নতুন অ্যাকাউন্ট খুলুন</CardTitle>
        <CardDescription>
          বিনামূল্যে হিসাবখাতা শুরু করুন — ডিফল্ট বাংলা ক্যাটাগরি স্বয়ংক্রিয়ভাবে যোগ হবে
        </CardDescription>
      </CardHeader>
      <CardContent className="sm:p-6 sm:pt-0">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
            >
              {formError}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="reg-name">পূর্ণ নাম</Label>
            <Input
              id="reg-name"
              type="text"
              autoComplete="name"
              placeholder="যেমন: তানভীর আহমেদ"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={!!fieldErrors.name}
            />
            {fieldErrors.name && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">ইমেইল ঠিকানা</Label>
            <Input
              id="reg-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!fieldErrors.email}
            />
            {fieldErrors.email && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">পাসওয়ার্ড</Label>
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="কমপক্ষে ৬ অক্ষর"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-12"
                aria-invalid={!!fieldErrors.password}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.password}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm">পাসওয়ার্ড নিশ্চিত করুন</Label>
            <Input
              id="reg-confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="একই পাসওয়ার্ড পুনরায় লিখুন"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={!!fieldErrors.confirmPassword}
            />
            {fieldErrors.confirmPassword && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>অ্যাকাউন্ট তৈরি হচ্ছে...</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                <span>অ্যাকাউন্ট খুলুন</span>
              </>
            )}
          </Button>
        </form>

        <div className="mt-5 text-center text-sm text-muted-foreground">
          আগে থেকেই অ্যাকাউন্ট আছে?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            লগইন করুন
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
