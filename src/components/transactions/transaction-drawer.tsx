"use client";

import * as React from "react";
import type { DueDirection, TransactionType } from "@prisma/client";
import { Loader2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { createCategoryAction } from "@/actions/categories";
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
import { CATEGORY_FIXED_COLORS } from "@/lib/constants";
import { minorToInputString } from "@/lib/currency";
import { enqueueOfflineEntry } from "@/lib/offline-queue";
import { getTodayDhakaISO, toDhakaISODate } from "@/lib/timezone";
import { extractFieldErrors, transactionSchema } from "@/lib/validators";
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
  accountId?: string | null;
}

interface TransactionDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: CategoryOption[];
  accounts?: Array<{ id: string; name: string }>;
  defaultType?: TransactionType;
  editingTransaction?: EditableTransaction | null;
  onSuccess?: () => void;
}

export function TransactionDrawer({
  open,
  onOpenChange,
  categories,
  accounts = [],
  defaultType = "EXPENSE",
  editingTransaction,
  onSuccess,
}: TransactionDrawerProps) {
  const [type, setType] = React.useState<TransactionType>(defaultType);
  const [amount, setAmount] = React.useState("");
  const [categoryId, setCategoryId] = React.useState<string>("NONE");
  const [accountId, setAccountId] = React.useState<string>("NONE");
  const [occurredAt, setOccurredAt] =
    React.useState<string>(getTodayDhakaISO());
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {},
  );
  const [isPending, startTransition] = React.useTransition();

  const [localCategories, setLocalCategories] =
    React.useState<CategoryOption[]>(categories);
  const [showNewCategory, setShowNewCategory] = React.useState(false);
  const [newCatName, setNewCatName] = React.useState("");
  const [newCatError, setNewCatError] = React.useState<string | null>(null);
  const [isCreatingCat, startCreateCat] = React.useTransition();

  React.useEffect(() => {
    setLocalCategories(categories);
  }, [categories]);

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setShowNewCategory(false);
    setNewCatName("");
    setNewCatError(null);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(minorToInputString(editingTransaction.amountMinor));
      setCategoryId(editingTransaction.categoryId ?? "NONE");
      setAccountId(editingTransaction.accountId ?? "NONE");
      setOccurredAt(toDhakaISODate(editingTransaction.occurredAt));
      setNote(editingTransaction.note ?? "");
    } else {
      setType(defaultType);
      setAmount("");
      setCategoryId("NONE");
      setAccountId("NONE");
      setOccurredAt(getTodayDhakaISO());
      setNote("");
    }
  }, [open, editingTransaction, defaultType]);

  const filteredCategories = React.useMemo(
    () => localCategories.filter((c) => c.type === type),
    [localCategories, type],
  );

  // Reset category if type switches to one that doesn't contain the selected category
  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setNewCatError(null);
    if (
      categoryId !== "NONE" &&
      !localCategories.some((c) => c.id === categoryId && c.type === nextType)
    ) {
      setCategoryId("NONE");
    }
  };

  const handleCreateCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) {
      setNewCatError("ক্যাটাগরির নাম লিখুন");
      return;
    }
    setNewCatError(null);

    startCreateCat(async () => {
      const res = await createCategoryAction({
        name: trimmed,
        type,
        color: CATEGORY_FIXED_COLORS[type],
      });

      if (!res.ok || !res.data) {
        const msg = res.ok ? "ক্যাটাগরি যোগ করা যায়নি" : res.error;
        setNewCatError(msg);
        toast.error(msg);
        return;
      }

      const created = res.data;
      setLocalCategories((prev) =>
        prev.some((c) => c.id === created.id)
          ? prev
          : [...prev, created].sort((a, b) =>
              a.name.localeCompare(b.name, "bn"),
            ),
      );
      setCategoryId(created.id);
      setNewCatName("");
      setShowNewCategory(false);
      toast.success(res.message ?? "নতুন ক্যাটাগরি যোগ হয়েছে");
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const payload = {
      id: editingTransaction?.id,
      type,
      amount,
      categoryId: categoryId === "NONE" ? null : categoryId,
      accountId: accountId === "NONE" ? null : accountId,
      occurredAt,
      note,
    };

    const clientCheck = transactionSchema.safeParse(payload);
    if (!clientCheck.success) {
      const errs = extractFieldErrors(clientCheck.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    if (!editingTransaction && typeof navigator !== "undefined" && !navigator.onLine) {
      try {
        await enqueueOfflineEntry({
          kind: "TRANSACTION",
          payload: {
            type,
            amount,
            categoryId: payload.categoryId,
            accountId: payload.accountId,
            occurredAt,
            note,
          },
        });
        toast.success("অফলাইন কিউতে সংরক্ষিত হয়েছে — নেট ফিরলেই সিঙ্ক হবে");
        onOpenChange(false);
        onSuccess?.();
      } catch {
        toast.error("অফলাইন এন্ট্রি সংরক্ষণ করা যায়নি");
      }
      return;
    }

    startTransition(async () => {
      try {
        const res = await saveTransactionAction(payload);

        if (!res.ok) {
          if (res.fieldErrors) setFieldErrors(res.fieldErrors);
          toast.error(res.error);
          return;
        }

        toast.success(res.message ?? "সংরক্ষিত হয়েছে");
        onOpenChange(false);
        onSuccess?.();
      } catch {
        if (!editingTransaction) {
          try {
            await enqueueOfflineEntry({
              kind: "TRANSACTION",
              payload: {
                type,
                amount,
                categoryId: payload.categoryId,
                accountId: payload.accountId,
                occurredAt,
                note,
              },
            });
            toast.success("সংযোগ বিচ্ছিন্ন — অফলাইন কিউতে রাখা হয়েছে");
            onOpenChange(false);
            onSuccess?.();
            return;
          } catch {
            // Fall through
          }
        }
        toast.error("লেনদেন সংরক্ষণ করতে সমস্যা হয়েছে");
      }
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

        <form
          onSubmit={handleSubmit}
          className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-2 sm:px-5"
          noValidate
        >
          {/* Income / Expense Toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1">
            <button
              type="button"
              onClick={() => handleTypeChange("INCOME")}
              className={cn(
                "min-h-[42px] rounded-lg text-sm font-semibold transition-all",
                type === "INCOME"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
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
                  : "text-muted-foreground hover:text-foreground",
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
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.amount}
              </p>
            )}
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="tx-category">ক্যাটাগরি</Label>
              <button
                type="button"
                onClick={() => {
                  setShowNewCategory((prev) => !prev);
                  setNewCatError(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent"
              >
                {showNewCategory ? (
                  <>
                    <X className="h-3.5 w-3.5" />
                    <span>বন্ধ করুন</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    <span>নতুন ক্যাটাগরি</span>
                  </>
                )}
              </button>
            </div>

            {showNewCategory && (
              <div className="space-y-2.5 rounded-xl border border-border bg-secondary/50 p-3">
                <div className="text-xs font-medium text-muted-foreground">
                  নতুন{" "}
                  <strong
                    className={
                      type === "INCOME"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }
                  >
                    {type === "INCOME" ? "আয়ের" : "ব্যয়ের"}
                  </strong>{" "}
                  ক্যাটাগরি যোগ করুন
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="ক্যাটাগরির নাম..."
                    value={newCatName}
                    onChange={(e) => {
                      setNewCatName(e.target.value);
                      if (newCatError) setNewCatError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleCreateCategory();
                      }
                    }}
                    className="flex-1 min-h-[40px] h-10 text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCreateCategory}
                    disabled={isCreatingCat}
                    className="h-10 shrink-0 px-3"
                  >
                    {isCreatingCat ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        <span>যোগ</span>
                      </>
                    )}
                  </Button>
                </div>
                {newCatError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">
                    {newCatError}
                  </p>
                )}
              </div>
            )}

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
                        style={{
                          backgroundColor: CATEGORY_FIXED_COLORS[cat.type],
                        }}
                      />
                      <span>{cat.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.categoryId && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.categoryId}
              </p>
            )}
          </div>

          {/* Account / Wallet (optional) */}
          {accounts.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="tx-account">ওয়ালেট / অ্যাকাউন্ট (ঐচ্ছিক)</Label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger id="tx-account">
                  <SelectValue placeholder="নির্দিষ্ট নয়" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">নির্দিষ্ট নয়</SelectItem>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Date */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-date">তারিখ</Label>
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
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.occurredAt}
              </p>
            )}
          </div>

          {/* Note */}
          <div className="space-y-1.5 scroll-mt-6">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="tx-note">নোট (ঐচ্ছিক)</Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {note.length}/300
              </span>
            </div>
            <Textarea
              id="tx-note"
              maxLength={300}
              placeholder="সংক্ষিপ্ত বিবরণ লিখুন..."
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
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.note}
              </p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            className={cn(
              "w-full",
              type === "INCOME"
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-rose-600 hover:bg-rose-700 text-white",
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
                <span>
                  {editingTransaction ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}
                </span>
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
