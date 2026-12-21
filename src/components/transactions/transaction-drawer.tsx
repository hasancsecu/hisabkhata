"use client";

import * as React from "react";
import type { DueDirection, TransactionType } from "@prisma/client";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveTransactionAction } from "@/actions/transactions";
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
import { minorToInputString } from "@/lib/currency";
import { getTodayDhakaISO, toDhakaISODate } from "@/lib/timezone";
import { cn } from "@/lib/utils";

export interface CategoryOption {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
}

export interface EditableTransaction {
  id: string;
  type: TransactionType;
  amountMinor: number;
  occurredAt: string;
  note: string;
  categoryId: string | null;
}

interface TransactionDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryOption[];
  defaultType?: TransactionType;
  editingTransaction?: EditableTransaction | null;
  onSuccess?: () => void;
}

export function TransactionDrawer({
  open,
  onOpenChange,
  categories,
  defaultType = "EXPENSE",
  editingTransaction,
  onSuccess,
}: TransactionDrawerProps) {
  const [type, setType] = React.useState<TransactionType>(defaultType);
  const [amount, setAmount] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<string>("NONE");
  const [occurredAt, setOccurredAt] = React.useState<string>(getTodayDhakaISO());
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(minorToInputString(editingTransaction.amountMinor));
      setCategoryId(editingTransaction.categoryId ?? "NONE");
      setOccurredAt(toDhakaISODate(editingTransaction.occurredAt));
      setNote(editingTransaction.note ?? "");
    } else {
      setType(defaultType);
      setAmount("");
      setCategoryId("NONE");
      setOccurredAt(getTodayDhakaISO());
      setNote("");
    }
  }, [open, editingTransaction, defaultType]);

  const filteredCategories = React.useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  // Reset category if type switches to one that doesn't contain the selected category
  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    if (
      categoryId !== "NONE" &&
      !categories.some((c) => c.id === categoryId && c.type === nextType)
    ) {
      setCategoryId("NONE");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    startTransition(async () => {
      const res = await saveTransactionAction({
        id: editingTransaction?.id,
        type,
        amount,
        categoryId: categoryId === "NONE" ? null : categoryId,
        occurredAt,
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

  const title = editingTransaction
    ? "লেনদেন সম্পাদনা করুন"
    : type === "INCOME"
      ? "নতুন আয় যোগ করুন"
      : "নতুন ব্যয় যোগ করুন";

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>
            পরিমাণ, ক্যাটাগরি ও তারিখ দিয়ে দ্রুত হিসাব সংরক্ষণ করুন
          </DrawerDescription>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 pb-6 pt-2" noValidate>
          {/* Income / Expense Toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1">
            <button
              type="button"
              onClick={() => handleTypeChange("INCOME")}
              className={cn(
                "min-h-[42px] rounded-lg text-sm font-semibold transition-all",
                type === "INCOME"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              আয় (+)
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("EXPENSE")}
              className={cn(
                "min-h-[42px] rounded-lg text-sm font-semibold transition-all",
                type === "EXPENSE"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              ব্যয় (−)
            </button>
          </div>

          {/* Amount */}
          <div className="space-y-1.5 scroll-mt-6">
            <Label htmlFor="tx-amount">পরিমাণ (টাকা ৳)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">
                ৳
              </span>
              <Input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                placeholder="যেমন: ১,২৫০ বা 1250"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-9 text-lg font-semibold tabular-nums"
              />
            </div>
            {fieldErrors.amount && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.amount}</p>
            )}
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-category">ক্যাটাগরি</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="tx-category">
                <SelectValue placeholder="ক্যাটাগরি নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">ক্যাটাগরিবিহীন</SelectItem>
                {filteredCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span>{cat.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.categoryId && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.categoryId}</p>
            )}
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-date">তারিখ (ঢাকা সময়)</Label>
            <Input
              id="tx-date"
              type="date"
              max={getTodayDhakaISO()}
              value={occurredAt}
              onChange={(e) => {
                const max = getTodayDhakaISO();
                const next = e.target.value;
                setOccurredAt(next && next > max ? max : next);
              }}
            />
            {fieldErrors.occurredAt && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.occurredAt}</p>
            )}
          </div>

          {/* Note */}
          <div className="space-y-1.5 scroll-mt-6">
            <Label htmlFor="tx-note">নোট (ঐচ্ছিক)</Label>
            <Textarea
              id="tx-note"
              placeholder="সংক্ষিপ্ত বিবরণ লিখুন..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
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
              "w-full",
              type === "INCOME"
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-rose-600 hover:bg-rose-700 text-white"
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
                <span>{editingTransaction ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}

export interface EditableDueRecord {
  id: string;
  direction: DueDirection;
  counterpartyName: string;
  counterpartyPhone: string | null;
  principalMinor: number;
  settledMinor: number;
  dueDate: string | null;
  note: string;
}
