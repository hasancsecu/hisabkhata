"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { resetPasswordAction } from "@/actions/password";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { extractFieldErrors, resetPasswordSchema } from "@/lib/validators";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const check = resetPasswordSchema.safeParse({ token, password, confirmPassword });
    if (!check.success) {
      const errs = extractFieldErrors(check.error);
      setFieldErrors(errs);
      setFormError(Object.values(errs)[0] ?? "তথ্যগুলো সঠিকভাবে পূরণ করুন");
      return;
    }

    startTransition(async () => {
      const res = await resetPasswordAction({ token, password, confirmPassword });
      if (!res.ok) {
        setFormError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      const msg =
        res.message ?? "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।";
      setSuccessMsg(msg);
      toast.success(msg);
    });
  };

  if (!token) {
    return (
      <Card className="border-border/80 shadow-lg">
        <CardHeader className="space-y-1.5 text-center sm:p-6">
          <CardTitle className="text-xl font-bold">রিসেট লিংকটি অবৈধ</CardTitle>
          <CardDescription>
            লিংকে কোনো টোকেন পাওয়া যায়নি। অনুগ্রহ করে নতুন করে রিসেট লিংক নিন।
          </CardDescription>
        </CardHeader>
        <CardContent className="sm:p-6 sm:pt-0">
          <Button asChild size="lg" className="w-full">
            <Link href="/forgot-password">নতুন রিসেট লিংক নিন</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/80 shadow-lg">
      <CardHeader className="space-y-1.5 text-center sm:p-6">
        <CardTitle className="text-2xl font-bold">নতুন পাসওয়ার্ড সেট করুন</CardTitle>
        <CardDescription>কমপক্ষে ৬ অক্ষরের একটি শক্তিশালী পাসওয়ার্ড দিন</CardDescription>
      </CardHeader>
      <CardContent className="sm:p-6 sm:pt-0">
        {successMsg ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <p className="leading-relaxed">{successMsg}</p>
            </div>
            <Button asChild size="lg" className="w-full">
              <Link href="/login">লগইন করুন</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
              >
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="rp-password">নতুন পাসওয়ার্ড</Label>
              <div className="relative">
                <Input
                  id="rp-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="কমপক্ষে ৬ অক্ষর"
                  value={password}
                  aria-invalid={!!fieldErrors.password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
                  }}
                  className="pr-12"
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
              <Label htmlFor="rp-confirm">নতুন পাসওয়ার্ড নিশ্চিত করুন</Label>
              <Input
                id="rp-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="একই পাসওয়ার্ড পুনরায় লিখুন"
                value={confirmPassword}
                aria-invalid={!!fieldErrors.confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((p) => ({ ...p, confirmPassword: "" }));
                  }
                }}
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
                  <span>পরিবর্তন হচ্ছে...</span>
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  <span>পাসওয়ার্ড সেট করুন</span>
                </>
              )}
            </Button>

            <div className="pt-1 text-center text-sm text-muted-foreground">
              <Link
                href="/login"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>লগইনে ফিরে যান</span>
              </Link>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
