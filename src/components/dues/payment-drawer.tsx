"use client";

import * as React from "react";
import type { DueDirection, DueEntryType } from "@prisma/client";
import { CheckCircle2, Loader2, Plus } from "lucide-react";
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
import { MAX_AMOUNT_MINOR } from "@/lib/constants";
import { formatBDT, minorToInputString, parseAmountToMinor } from "@/lib/currency";
import { getTodayDhakaISO, toDhakaISODate } from "@/lib/timezone";
import { cn } from "@/lib/utils";
import { duePaymentSchema, extractFieldErrors } from "@/lib/validators";

export interface PaymentTargetDue {
  id: string;
  counterpartyName: string;
  direction: DueDirection;
  principalMinor: number;
  settledMinor: number;
  remainingMinor: number;
}

export interface EditablePayment {
  id: string;
  entryType?: DueEntryType;
  amountMinor: number;
  paidAt: string;
  note: string;
}

interface PaymentDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  due: PaymentTargetDue | null;
  editingPayment?: EditablePayment | null;
  defaultEntryType?: DueEntryType;
  useBengaliDigits?: boolean;
  onSuccess?: () => void;
}

export function PaymentDrawer({
  open,
  onOpenChange,
  due,
  editingPayment,
  defaultEntryType = "PAYMENT",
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
    if (editingPayment) {
      setAmount(minorToInputString(editingPayment.amountMinor));
      setPaidAt(toDhakaISODate(editingPayment.paidAt));
      setNote(editingPayment.note ?? "");
    } else {
      setAmount("");
      setPaidAt(getTodayDhakaISO());
      setNote("");
    }
  }, [open, due, editingPayment]);

  if (!due) return null;

  const entryType: DueEntryType = editingPayment?.entryType ?? defaultEntryType;
  const isAddition = entryType === "ADDITION";
  const isReceivable = due.direction === "RECEIVABLE";

  const maxAllowedMinor = isAddition
    ? Math.max(
        0,
        MAX_AMOUNT_MINOR -
          (editingPayment
            ? Math.max(0, due.principalMinor - editingPayment.amountMinor)
            : due.principalMinor)
      )
    : editingPayment
      ? Math.max(0, due.remainingMinor + editingPayment.amountMinor)
      : due.remainingMinor;

  const parsedPreviewMinor = parseAmountToMinor(amount);
  const previewPrincipalMinor =
    isAddition && parsedPreviewMinor !== null
      ? (editingPayment
          ? Math.max(0, due.principalMinor - editingPayment.amountMinor)
          : due.principalMinor) + parsedPreviewMinor
      : null;
  const previewRemainingMinor =
    previewPrincipalMinor !== null
      ? Math.max(0, previewPrincipalMinor - due.settledMinor)
      : null;

  const handleFullAmount = () => {
    setAmount(minorToInputString(maxAllowedMinor));
    setFieldErrors((prev) => ({ ...prev, amount: "" }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const clientCheck = duePaymentSchema.safeParse({
      id: editingPayment?.id,
      dueRecordId: due.id,
      entryType,
      amount,
      paidAt,
      note,
    });
    if (!clientCheck.success) {
      const errs = extractFieldErrors(clientCheck.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    if (isAddition) {
      const otherPrincipal = editingPayment
        ? Math.max(0, due.principalMinor - editingPayment.amountMinor)
        : due.principalMinor;
      const nextPrincipal = otherPrincipal + clientCheck.data.amount;
      if (nextPrincipal > MAX_AMOUNT_MINOR) {
        const msg = "মোট পরিমাণ সর্বোচ্চ ৳ ২,০০,০০,০০০ হতে পারে";
        setFieldErrors({ amount: msg });
        toast.error(msg);
        return;
      }
      if (editingPayment && nextPrincipal < due.settledMinor) {
        const msg = `মোট পরিমাণ পরিশোধিত টাকার (${formatBDT(due.settledMinor, useBengaliDigits)}) চেয়ে কম হতে পারবে না`;
        setFieldErrors({ amount: msg });
        toast.error(msg);
        return;
      }
    } else if (clientCheck.data.amount > maxAllowedMinor) {
      const msg = `সর্বোচ্চ ${formatBDT(maxAllowedMinor, useBengaliDigits)} দিতে পারবেন`;
      setFieldErrors({ amount: msg });
      toast.error(msg);
      return;
    }

    startTransition(async () => {
      const res = await addDuePaymentAction({
        id: editingPayment?.id,
        dueRecordId: due.id,
        entryType,
        amount,
        paidAt,
        note,
      });

      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "সংরক্ষিত হয়েছে");
      onOpenChange(false);
      onSuccess?.();
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {isAddition
              ? editingPayment
                ? isReceivable
                  ? "যোগ করা পাওনা সম্পাদনা করুন"
                  : "যোগ করা দেনা সম্পাদনা করুন"
                : isReceivable
                  ? "আরও পাওনা যোগ করুন"
                  : "আরও দেনা যোগ করুন"
              : editingPayment
                ? "কিস্তি / পরিশোধ সম্পাদনা করুন"
                : "কিস্তি / পরিশোধ যোগ করুন"}
          </DrawerTitle>
          <DrawerDescription>
            {due.counterpartyName} —{" "}
            {isAddition
              ? isReceivable
                ? "আগের পাওনা হিসাবে নতুন পাওনা যোগ"
                : "আগের দেনা হিসাবে নতুন দেনা যোগ"
              : isReceivable
                ? "পাওনা আদায়"
                : "দেনা পরিশোধ"}
          </DrawerDescription>
        </DrawerHeader>

        <div className="mx-4 mt-1 grid grid-cols-3 gap-2 rounded-xl bg-secondary p-3 text-center sm:mx-5">
          <div>
            <div className="text-[11px] text-muted-foreground">
              {isAddition ? "বর্তমান মোট" : "মোট"}
            </div>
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
            <div className="text-[11px] text-muted-foreground">
              {isAddition ? "বর্তমান বাকি" : "সর্বোচ্চ"}
            </div>
            <div
              className={cn(
                "text-xs font-bold tabular-nums sm:text-sm",
                isAddition
                  ? isReceivable
                    ? "text-sky-700 dark:text-sky-400"
                    : "text-amber-700 dark:text-amber-400"
                  : "text-rose-700 dark:text-rose-400"
              )}
            >
              {formatBDT(
                isAddition ? due.remainingMinor : maxAllowedMinor,
                useBengaliDigits
              )}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-4 sm:px-5"
          noValidate
        >
          <div className="space-y-1.5 scroll-mt-6">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="pay-amount">
                {isAddition
                  ? isReceivable
                    ? "নতুন পাওনা পরিমাণ (টাকা ৳)"
                    : "নতুন দেনা পরিমাণ (টাকা ৳)"
                  : "পরিশোধের পরিমাণ (টাকা ৳)"}
              </Label>
              {!isAddition && (
                <button
                  type="button"
                  onClick={handleFullAmount}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {editingPayment ? "সর্বোচ্চ বসান" : "সম্পূর্ণ বাকি বসান"}
                </button>
              )}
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
                aria-invalid={!!fieldErrors.amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (fieldErrors.amount) setFieldErrors((p) => ({ ...p, amount: "" }));
                }}
                className="pl-9 text-lg font-semibold tabular-nums"
              />
            </div>
            {previewPrincipalMinor !== null && previewRemainingMinor !== null && (
              <p className="text-xs text-muted-foreground tabular-nums">
                যোগ করার পর নতুন মোট:{" "}
                <strong className="text-foreground">
                  {formatBDT(previewPrincipalMinor, useBengaliDigits)}
                </strong>{" "}
                · নতুন বাকি:{" "}
                <strong
                  className={
                    isReceivable
                      ? "text-sky-700 dark:text-sky-400"
                      : "text-amber-700 dark:text-amber-400"
                  }
                >
                  {formatBDT(previewRemainingMinor, useBengaliDigits)}
                </strong>
              </p>
            )}
            {fieldErrors.amount && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.amount}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-date">
              {isAddition ? "তারিখ" : "পরিশোধের তারিখ"}
            </Label>
            <Input
              id="pay-date"
              type="date"
              max={getTodayDhakaISO()}
              value={paidAt}
              aria-invalid={!!fieldErrors.paidAt}
              onChange={(e) => {
                const max = getTodayDhakaISO();
                const next = e.target.value;
                setPaidAt(next && next > max ? max : next);
                if (fieldErrors.paidAt) setFieldErrors((p) => ({ ...p, paidAt: "" }));
              }}
            />
            {fieldErrors.paidAt && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.paidAt}</p>
            )}
          </div>

          <div className="space-y-1.5 scroll-mt-6">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="pay-note">নোট (ঐচ্ছিক)</Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {note.length}/250
              </span>
            </div>
            <Textarea
              id="pay-note"
              maxLength={250}
              placeholder={
                isAddition
                  ? "যেমন: নতুন ধার / আরও মালামাল বাকি..."
                  : "যেমন: বিকাশ / নগদ / ব্যাংক / ক্যাশ..."
              }
              value={note}
              aria-invalid={!!fieldErrors.note}
              onChange={(e) => {
                setNote(e.target.value);
                if (fieldErrors.note) setFieldErrors((p) => ({ ...p, note: "" }));
              }}
              rows={2}
              className="min-h-[68px]"
            />
            {fieldErrors.note && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.note}</p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className={cn(
              "w-full",
              isAddition &&
                (isReceivable
                  ? "bg-sky-600 text-white hover:bg-sky-700"
                  : "bg-amber-600 text-white hover:bg-amber-700")
            )}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>সংরক্ষণ হচ্ছে...</span>
              </>
            ) : isAddition ? (
              <>
                <Plus className="h-4 w-4" />
                <span>
                  {editingPayment
                    ? "হালনাগাদ করুন"
                    : isReceivable
                      ? "পাওনা যোগ করুন"
                      : "দেনা যোগ করুন"}
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>{editingPayment ? "হালনাগাদ করুন" : "পরিশোধ নিশ্চিত করুন"}</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
