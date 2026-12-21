"use client";

import * as React from "react";
import type { DueDirection } from "@prisma/client";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { addDuePaymentAction } from "@/actions/dues";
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
import { Textarea } from "@/components/ui/textarea";
import { formatBDT, minorToInputString } from "@/lib/currency";
import { getTodayDhakaISO } from "@/lib/timezone";

export interface PaymentTargetDue {
  id: string;
  counterpartyName: string;
  direction: DueDirection;
  principalMinor: number;
  settledMinor: number;
  remainingMinor: number;
}

interface PaymentDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  due: PaymentTargetDue | null;
  useBengaliDigits?: boolean;
  onSuccess?: () => void;
}

export function PaymentDrawer({
  open,
  onOpenChange,
  due,
  useBengaliDigits = true,
  onSuccess,
}: PaymentDrawerProps) {
  const [amount, setAmount] = React.useState("");
  const [paidAt, setPaidAt] = React.useState(getTodayDhakaISO());
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open || !due) return;
    setFieldErrors({});
    setAmount("");
    setPaidAt(getTodayDhakaISO());
    setNote("");
  }, [open, due]);

  if (!due) return null;

  const handleFullAmount = () => {
    setAmount(minorToInputString(due.remainingMinor));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    startTransition(async () => {
      const res = await addDuePaymentAction({
        dueRecordId: due.id,
        amount,
        paidAt,
        note,
      });

      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "পরিশোধ সংরক্ষিত হয়েছে");
      onOpenChange(false);
      onSuccess?.();
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>কিস্তি / পরিশোধ যোগ করুন</DrawerTitle>
          <DrawerDescription>
            {due.counterpartyName} —{" "}
            {due.direction === "RECEIVABLE" ? "পাওনা আদায়" : "দেনা পরিশোধ"}
          </DrawerDescription>
        </DrawerHeader>

        <div className="mx-5 mt-1 grid grid-cols-3 gap-2 rounded-xl bg-secondary p-3 text-center">
          <div>
            <div className="text-[11px] text-muted-foreground">মোট</div>
            <div className="text-xs font-semibold tabular-nums sm:text-sm">
              {formatBDT(due.principalMinor, useBengaliDigits)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">পরিশোধিত</div>
            <div className="text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 sm:text-sm">
              {formatBDT(due.settledMinor, useBengaliDigits)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">বাকি</div>
            <div className="text-xs font-bold tabular-nums text-rose-700 dark:text-rose-400 sm:text-sm">
              {formatBDT(due.remainingMinor, useBengaliDigits)}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-4 sm:px-5" noValidate>
          <div className="space-y-1.5 scroll-mt-6">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="pay-amount">পরিশোধের পরিমাণ (টাকা ৳)</Label>
              <button
                type="button"
                onClick={handleFullAmount}
                className="text-xs font-semibold text-primary hover:underline"
              >
                সম্পূর্ণ বাকি বসান
              </button>
            </div>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">
                ৳
              </span>
              <Input
                id="pay-amount"
                type="text"
                inputMode="decimal"
                placeholder="যেমন: ১,০০০ বা 1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-9 text-lg font-semibold tabular-nums"
              />
            </div>
            {fieldErrors.amount && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.amount}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-date">পরিশোধের তারিখ</Label>
            <Input
              id="pay-date"
              type="date"
              max={getTodayDhakaISO()}
              value={paidAt}
              onChange={(e) => {
                const max = getTodayDhakaISO();
                const next = e.target.value;
                setPaidAt(next && next > max ? max : next);
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-note">নোট (ঐচ্ছিক)</Label>
            <Textarea
              id="pay-note"
              placeholder="যেমন: বিকাশ / নগদ / ব্যাংক / ক্যাশ..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="min-h-[68px]"
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>সংরক্ষণ হচ্ছে...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>পরিশোধ নিশ্চিত করুন</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
