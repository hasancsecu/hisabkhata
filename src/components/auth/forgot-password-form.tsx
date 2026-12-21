"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { forgotPasswordAction } from "@/actions/password";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { extractFieldErrors, forgotPasswordSchema } from "@/lib/validators";

export function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [sentMessage, setSentMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const check = forgotPasswordSchema.safeParse({ email });
    if (!check.success) {
      const errs = extractFieldErrors(check.error);
      setFieldErrors(errs);
      setFormError(Object.values(errs)[0] ?? "সঠিক ইমেইল ঠিকানা লিখুন");
      return;
    }

    startTransition(async () => {
      const res = await forgotPasswordAction({ email: check.data.email });
      if (!res.ok) {
        setFormError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      setSentMessage(
        res.message ??
          "এই ইমেইলে একটি অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।"
      );
      toast.success("রিসেট লিংক পাঠানো হয়েছে");
    });
  };

  return (
    <Card className="border-border/80 shadow-lg">
      <CardHeader className="space-y-1.5 text-center sm:p-6">
        <CardTitle className="text-2xl font-bold">পাসওয়ার্ড ভুলে গেছেন?</CardTitle>
        <CardDescription>
          আপনার অ্যাকাউন্টের ইমেইল দিন — আমরা পাসওয়ার্ড রিসেট লিংক পাঠিয়ে দেব
        </CardDescription>
      </CardHeader>
      <CardContent className="sm:p-6 sm:pt-0">
        {sentMessage ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <p className="leading-relaxed">{sentMessage}</p>
            </div>
            <Button asChild size="lg" className="w-full">
              <Link href="/login">
                <ArrowLeft className="h-4 w-4" />
                <span>লগইন পৃষ্ঠায় ফিরুন</span>
              </Link>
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
              <Label htmlFor="fp-email">ইমেইল ঠিকানা</Label>
              <Input
                id="fp-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                aria-invalid={!!fieldErrors.email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors({});
                  if (formError) setFormError(null);
                }}
              />
              {fieldErrors.email && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.email}</p>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>ইমেইল পাঠানো হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>রিসেট লিংক পাঠান</span>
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
