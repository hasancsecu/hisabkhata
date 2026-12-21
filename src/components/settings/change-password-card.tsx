"use client";

import * as React from "react";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { changePasswordAction } from "@/actions/password";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changePasswordSchema, extractFieldErrors } from "@/lib/validators";

export function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPasswords, setShowPasswords] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const check = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!check.success) {
      const errs = extractFieldErrors(check.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "তথ্যগুলো সঠিকভাবে পূরণ করুন");
      return;
    }

    startTransition(async () => {
      const res = await changePasswordAction({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "পাসওয়ার্ড পরিবর্তন হয়েছে!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-primary" />
          <span>পাসওয়ার্ড পরিবর্তন</span>
        </CardTitle>
        <CardDescription>
          নিরাপত্তার জন্য বর্তমান পাসওয়ার্ড দিয়ে নতুন পাসওয়ার্ড সেট করুন
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="cp-current">বর্তমান পাসওয়ার্ড</Label>
            <div className="relative">
              <Input
                id="cp-current"
                type={showPasswords ? "text" : "password"}
                autoComplete="current-password"
                placeholder="বর্তমান পাসওয়ার্ড লিখুন"
                value={currentPassword}
                aria-invalid={!!fieldErrors.currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (fieldErrors.currentPassword) {
                    setFieldErrors((p) => ({ ...p, currentPassword: "" }));
                  }
                }}
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                aria-label={showPasswords ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted-foreground hover:text-foreground"
              >
                {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.currentPassword && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.currentPassword}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-new">নতুন পাসওয়ার্ড</Label>
            <Input
              id="cp-new"
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              placeholder="কমপক্ষে ৬ অক্ষর"
              value={newPassword}
              aria-invalid={!!fieldErrors.newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (fieldErrors.newPassword) {
                  setFieldErrors((p) => ({ ...p, newPassword: "" }));
                }
              }}
            />
            {fieldErrors.newPassword && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.newPassword}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-confirm">নতুন পাসওয়ার্ড নিশ্চিত করুন</Label>
            <Input
              id="cp-confirm"
              type={showPasswords ? "text" : "password"}
              autoComplete="new-password"
              placeholder="নতুন পাসওয়ার্ড পুনরায় লিখুন"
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

          <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>পরিবর্তন হচ্ছে...</span>
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                <span>পাসওয়ার্ড পরিবর্তন করুন</span>
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
