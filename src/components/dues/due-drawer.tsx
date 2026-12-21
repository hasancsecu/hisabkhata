"use client";

import * as React from "react";
import type { DueDirection } from "@prisma/client";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveDueRecordAction } from "@/actions/dues";
import type { EditableDueRecord } from "@/components/transactions/transaction-drawer";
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
import { getTodayDhakaISO, toDhakaISODate } from "@/lib/timezone";
import { dueRecordSchema, extractFieldErrors } from "@/lib/validators";
import { cn } from "@/lib/utils";

interface DueDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDirection?: DueDirection;
  editingDue?: EditableDueRecord | null;
  useBengaliDigits?: boolean;
  onSuccess?: () => void;
}

export function DueDrawer({
  open,
  onOpenChange,
  defaultDirection = "RECEIVABLE",
  editingDue,
  useBengaliDigits = true,
  onSuccess,
}: DueDrawerProps) {
  const [direction, setDirection] = React.useState<DueDirection>(defaultDirection);
  const [counterpartyName, setCounterpartyName] = React.useState("");
  const [counterpartyPhone, setCounterpartyPhone] = React.useState("");
  const [principal, setPrincipal] = React.useState("");
  const [dueDate, setDueDate] = React.useState("");
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (editingDue) {
      setDirection(editingDue.direction);
      setCounterpartyName(editingDue.counterpartyName);
      setCounterpartyPhone(editingDue.counterpartyPhone ?? "");
      setPrincipal(minorToInputString(editingDue.principalMinor));
      setDueDate(editingDue.dueDate ? toDhakaISODate(editingDue.dueDate) : "");
      setNote(editingDue.note ?? "");
    } else {
      setDirection(defaultDirection);
      setCounterpartyName("");
      setCounterpartyPhone("");
      setPrincipal("");
      setDueDate("");
      setNote("");
    }
  }, [open, editingDue, defaultDirection]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const clientCheck = dueRecordSchema.safeParse({
      id: editingDue?.id,
      direction,
      counterpartyName,
      counterpartyPhone: counterpartyPhone || null,
      principal,
      dueDate: dueDate || null,
      note,
    });
    if (!clientCheck.success) {
      const errs = extractFieldErrors(clientCheck.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    if (editingDue && clientCheck.data.principal < editingDue.settledMinor) {
      const msg = `মোট পরিমাণ পরিশোধিত টাকার (${formatBDT(editingDue.settledMinor)}) চেয়ে কম হতে পারবে না`;
      setFieldErrors({ principal: msg });
      toast.error(msg);
      return;
    }

    startTransition(async () => {
      const res = await saveDueRecordAction({
        id: editingDue?.id,
        direction,
        counterpartyName,
        counterpartyPhone: counterpartyPhone || null,
        principal,
        dueDate: dueDate || null,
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
            {editingDue
              ? "বাকির হিসাব সম্পাদনা করুন"
              : direction === "RECEIVABLE"
                ? "নতুন পাওনা (আমি পাব)"
                : "নতুন দেনা (আমি দেব)"}
          </DrawerTitle>
          <DrawerDescription>
            ব্যক্তি বা প্রতিষ্ঠানের নাম, পরিমাণ ও পরিশোধের সম্ভাব্য তারিখ লিখুন
          </DrawerDescription>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-2 sm:px-5" noValidate>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1">
            <button
              type="button"
              onClick={() => setDirection("RECEIVABLE")}
              className={cn(
                "min-h-[42px] rounded-lg text-sm font-semibold transition-all",
                direction === "RECEIVABLE"
                  ? "bg-sky-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              আমি পাব (পাওনা)
            </button>
            <button
              type="button"
              onClick={() => setDirection("PAYABLE")}
              className={cn(
                "min-h-[42px] rounded-lg text-sm font-semibold transition-all",
                direction === "PAYABLE"
                  ? "bg-amber-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              আমি দেব (দেনা)
            </button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="due-name">ব্যক্তি বা প্রতিষ্ঠানের নাম</Label>
            <Input
              id="due-name"
              placeholder="যেমন: রাকিব হাসান বা সুমন স্টোর"
              value={counterpartyName}
              onChange={(e) => setCounterpartyName(e.target.value)}
            />
            {fieldErrors.counterpartyName && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.counterpartyName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="due-phone">ফোন নম্বর (ঐচ্ছিক)</Label>
            <Input
              id="due-phone"
              type="tel"
              inputMode="tel"
              maxLength={25}
              placeholder="যেমন: 017XX-XXXXXX"
              value={counterpartyPhone}
              aria-invalid={!!fieldErrors.counterpartyPhone}
              onChange={(e) => {
                setCounterpartyPhone(e.target.value);
                if (fieldErrors.counterpartyPhone) {
                  setFieldErrors((p) => ({ ...p, counterpartyPhone: "" }));
                }
              }}
            />
            {fieldErrors.counterpartyPhone && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.counterpartyPhone}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="due-principal">মোট পরিমাণ (টাকা ৳)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">
                ৳
              </span>
              <Input
                id="due-principal"
                type="text"
                inputMode="decimal"
                placeholder="যেমন: ৫,০০০ বা 5000"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                className="pl-9 text-lg font-semibold tabular-nums"
              />
            </div>
            {editingDue && editingDue.settledMinor > 0 && (
              <p className="text-xs text-muted-foreground">
                ইতিমধ্যে পরিশোধিত: {formatBDT(editingDue.settledMinor, useBengaliDigits)}
              </p>
            )}
            {fieldErrors.principal && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.principal}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="due-date">পরিশোধের তারিখ (ঐচ্ছিক)</Label>
            <Input
              id="due-date"
              type="date"
              max={getTodayDhakaISO()}
              value={dueDate}
              aria-invalid={!!fieldErrors.dueDate}
              onChange={(e) => {
                const max = getTodayDhakaISO();
                const next = e.target.value;
                setDueDate(next && next > max ? max : next);
                if (fieldErrors.dueDate) setFieldErrors((p) => ({ ...p, dueDate: "" }));
              }}
            />
            {fieldErrors.dueDate && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.dueDate}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="due-note">নোট (ঐচ্ছিক)</Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {note.length}/300
              </span>
            </div>
            <Textarea
              id="due-note"
              maxLength={300}
              placeholder="কী কারণে বাকি বা দেনা..."
              value={note}
              aria-invalid={!!fieldErrors.note}
              onChange={(e) => {
                setNote(e.target.value);
                if (fieldErrors.note) setFieldErrors((p) => ({ ...p, note: "" }));
              }}
              rows={2}
              className="min-h-[72px]"
            />
            {fieldErrors.note && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.note}</p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className={cn(
              "w-full text-white",
              direction === "RECEIVABLE"
                ? "bg-sky-600 hover:bg-sky-700"
                : "bg-amber-600 hover:bg-amber-700"
            )}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>সংরক্ষণ হচ্ছে...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{editingDue ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
