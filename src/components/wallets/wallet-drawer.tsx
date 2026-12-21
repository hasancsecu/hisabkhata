"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveAccountAction } from "@/actions/wallets";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";
import { minorToInputString } from "@/lib/currency";
import type { WalletAccountItem } from "@/lib/data";
import { accountSchema, extractFieldErrors } from "@/lib/validators";
import type { AccountType } from "@prisma/client";

interface WalletDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingAccount?: WalletAccountItem | null;
}

export function WalletDrawer({
  open,
  onOpenChange,
  editingAccount,
}: WalletDrawerProps) {
  const [name, setName] = React.useState("");
  const [type, setType] = React.useState<AccountType>("CASH");
  const [openingBalance, setOpeningBalance] = React.useState("0");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (editingAccount) {
      setName(editingAccount.name);
      setType(editingAccount.type);
      setOpeningBalance(minorToInputString(editingAccount.openingBalanceMinor));
    } else {
      setName("");
      setType("CASH");
      setOpeningBalance("0");
    }
  }, [open, editingAccount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = accountSchema.safeParse({
      id: editingAccount?.id,
      name,
      type,
      openingBalance,
    });

    if (!parsed.success) {
      const errs = extractFieldErrors(parsed.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    startTransition(async () => {
      const res = await saveAccountAction({
        id: editingAccount?.id,
        name,
        type,
        openingBalance,
      });

      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "সংরক্ষিত হয়েছে");
      onOpenChange(false);
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {editingAccount ? "ওয়ালেট সম্পাদনা করুন" : "নতুন ওয়ালেট যোগ করুন"}
          </DrawerTitle>
          <DrawerDescription>
            ক্যাশ, বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্ট আলাদাভাবে ট্র্যাক করুন
          </DrawerDescription>
        </DrawerHeader>

        <form
          onSubmit={handleSubmit}
          className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-2 sm:px-5"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="wallet-name">ওয়ালেট / অ্যাকাউন্টের নাম</Label>
            <Input
              id="wallet-name"
              maxLength={50}
              placeholder="যেমন: ক্যাশ, বিকাশ পার্সোনাল, ডাচ-বাংলা ব্যাংক"
              value={name}
              aria-invalid={!!fieldErrors.name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: "" }));
              }}
            />
            {fieldErrors.name && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wallet-type">ধরন</Label>
            <Select value={type} onValueChange={(v) => setType(v as AccountType)}>
              <SelectTrigger id="wallet-type">
                <SelectValue placeholder="ধরন নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {ACCOUNT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {ACCOUNT_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wallet-opening">প্রারম্ভিক ব্যালেন্স (টাকা ৳)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">
                ৳
              </span>
              <Input
                id="wallet-opening"
                type="text"
                inputMode="decimal"
                placeholder="০"
                value={openingBalance}
                aria-invalid={!!fieldErrors.openingBalance}
                onChange={(e) => {
                  setOpeningBalance(e.target.value);
                  if (fieldErrors.openingBalance) {
                    setFieldErrors((p) => ({ ...p, openingBalance: "" }));
                  }
                }}
                className="pl-9 text-lg font-semibold tabular-nums"
              />
            </div>
            {fieldErrors.openingBalance && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.openingBalance}
              </p>
            )}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>সংরক্ষণ হচ্ছে...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{editingAccount ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
