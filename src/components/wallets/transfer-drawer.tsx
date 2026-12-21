"use client";

import * as React from "react";
import { ArrowRightLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createTransferAction } from "@/actions/wallets";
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
import { Textarea } from "@/components/ui/textarea";
import type { WalletAccountItem } from "@/lib/data";
import { getTodayDhakaISO } from "@/lib/timezone";
import { accountTransferSchema, extractFieldErrors } from "@/lib/validators";

interface TransferDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: WalletAccountItem[];
}

export function TransferDrawer({
  open,
  onOpenChange,
  accounts,
}: TransferDrawerProps) {
  const [fromAccountId, setFromAccountId] = React.useState("");
  const [toAccountId, setToAccountId] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [transferredAt, setTransferredAt] = React.useState(getTodayDhakaISO());
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setFromAccountId(accounts[0]?.id ?? "");
    setToAccountId(accounts[1]?.id ?? "");
    setAmount("");
    setTransferredAt(getTodayDhakaISO());
    setNote("");
  }, [open, accounts]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = accountTransferSchema.safeParse({
      fromAccountId,
      toAccountId,
      amount,
      transferredAt,
      note,
    });

    if (!parsed.success) {
      const errs = extractFieldErrors(parsed.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    startTransition(async () => {
      const res = await createTransferAction({
        fromAccountId,
        toAccountId,
        amount,
        transferredAt,
        note,
      });

      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "ট্রান্সফার সম্পন্ন হয়েছে");
      onOpenChange(false);
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>অ্যাকাউন্ট ট্রান্সফার</DrawerTitle>
          <DrawerDescription>
            এক ওয়ালেট থেকে অন্য ওয়ালেটে টাকা সরান (যেমন: ব্যাংক → ক্যাশ বা
            বিকাশ → ব্যাংক)
          </DrawerDescription>
        </DrawerHeader>

        <form
          onSubmit={handleSubmit}
          className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-2 sm:px-5"
          noValidate
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="transfer-from">প্রেরক (যেখান থেকে যাবে)</Label>
              <Select value={fromAccountId} onValueChange={setFromAccountId}>
                <SelectTrigger id="transfer-from">
                  <SelectValue placeholder="নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.fromAccountId && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.fromAccountId}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="transfer-to">প্রাপক (যেখানে যাবে)</Label>
              <Select value={toAccountId} onValueChange={setToAccountId}>
                <SelectTrigger id="transfer-to">
                  <SelectValue placeholder="নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.toAccountId && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.toAccountId}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-amount">পরিমাণ (টাকা ৳)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">
                ৳
              </span>
              <Input
                id="transfer-amount"
                type="text"
                inputMode="decimal"
                placeholder="যেমন: ২,৫০০ বা 2500"
                value={amount}
                aria-invalid={!!fieldErrors.amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (fieldErrors.amount) {
                    setFieldErrors((p) => ({ ...p, amount: "" }));
                  }
                }}
                className="pl-9 text-lg font-semibold tabular-nums"
              />
            </div>
            {fieldErrors.amount && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.amount}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-date">তারিখ</Label>
            <Input
              id="transfer-date"
              type="date"
              max={getTodayDhakaISO()}
              value={transferredAt}
              onChange={(e) => {
                const max = getTodayDhakaISO();
                const next = e.target.value;
                setTransferredAt(next && next > max ? max : next);
              }}
            />
            {fieldErrors.transferredAt && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.transferredAt}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="transfer-note">নোট (ঐচ্ছিক)</Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {note.length}/250
              </span>
            </div>
            <Textarea
              id="transfer-note"
              maxLength={250}
              rows={2}
              placeholder="সংক্ষিপ্ত বিবরণ..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>ট্রান্সফার হচ্ছে...</span>
              </>
            ) : (
              <>
                <ArrowRightLeft className="h-4 w-4" />
                <span>ট্রান্সফার সম্পন্ন করুন</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
