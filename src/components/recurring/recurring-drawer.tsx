"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveRecurringRuleAction } from "@/actions/recurring";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { RECURRING_KIND_LABELS } from "@/lib/constants";
import { formatDigits, minorToInputString } from "@/lib/currency";
import type { RecurringRuleItem } from "@/lib/data";
import { extractFieldErrors, recurringRuleSchema } from "@/lib/validators";
import type { RecurringKind, TransactionType } from "@prisma/client";

interface RecurringDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Array<{ id: string; name: string; type: TransactionType }>;
  investmentCategories: Array<{ id: string; name: string }>;
  accounts: Array<{ id: string; name: string }>;
  editingRule?: RecurringRuleItem | null;
  useBengaliDigits: boolean;
}

export function RecurringDrawer({
  open,
  onOpenChange,
  categories,
  investmentCategories,
  accounts,
  editingRule,
  useBengaliDigits,
}: RecurringDrawerProps) {
  const [kind, setKind] = React.useState<RecurringKind>("EXPENSE");
  const [title, setTitle] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("NONE");
  const [investmentCategoryId, setInvestmentCategoryId] = React.useState("NONE");
  const [accountId, setAccountId] = React.useState("NONE");
  const [amount, setAmount] = React.useState("");
  const [dayOfMonth, setDayOfMonth] = React.useState("1");
  const [active, setActive] = React.useState(true);
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (editingRule) {
      setKind(editingRule.kind);
      setTitle(editingRule.title);
      setCategoryId(editingRule.categoryId ?? "NONE");
      setInvestmentCategoryId(editingRule.investmentCategoryId ?? "NONE");
      setAccountId(editingRule.accountId ?? "NONE");
      setAmount(minorToInputString(editingRule.amountMinor));
      setDayOfMonth(String(editingRule.dayOfMonth));
      setActive(editingRule.active);
      setNote(editingRule.note ?? "");
    } else {
      setKind("EXPENSE");
      setTitle("");
      setCategoryId("NONE");
      setInvestmentCategoryId("NONE");
      setAccountId("NONE");
      setAmount("");
      setDayOfMonth("1");
      setActive(true);
      setNote("");
    }
  }, [open, editingRule]);

  const filteredCats = categories.filter((c) => c.type === kind);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = recurringRuleSchema.safeParse({
      id: editingRule?.id,
      kind,
      title,
      categoryId: kind === "INVESTMENT" || categoryId === "NONE" ? null : categoryId,
      investmentCategoryId:
        kind !== "INVESTMENT" || investmentCategoryId === "NONE"
          ? null
          : investmentCategoryId,
      accountId: accountId === "NONE" ? null : accountId,
      amount,
      dayOfMonth: Number(dayOfMonth),
      active,
      note,
    });

    if (!parsed.success) {
      const errs = extractFieldErrors(parsed.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    startTransition(async () => {
      const res = await saveRecurringRuleAction({
        id: editingRule?.id,
        kind,
        title,
        categoryId: kind === "INVESTMENT" || categoryId === "NONE" ? null : categoryId,
        investmentCategoryId:
          kind !== "INVESTMENT" || investmentCategoryId === "NONE"
            ? null
            : investmentCategoryId,
        accountId: accountId === "NONE" ? null : accountId,
        amount,
        dayOfMonth: Number(dayOfMonth),
        active,
        note,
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
            {editingRule
              ? "পুনরাবৃত্ত নিয়ম সম্পাদনা"
              : "নতুন পুনরাবৃত্ত লেনদেন/বিনিয়োগ"}
          </DrawerTitle>
          <DrawerDescription>
            মাসিক বেতন, বাসা ভাড়া, বিল বা ডিপিএস একবার সেট করে রাখুন — প্রতি
            মাসে এক ক্লিকে বা স্বয়ংক্রিয়ভাবে যোগ হবে
          </DrawerDescription>
        </DrawerHeader>

        <form
          onSubmit={handleSubmit}
          className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-2 sm:px-5"
          noValidate
        >
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-secondary p-1">
            {(["INCOME", "EXPENSE", "INVESTMENT"] as RecurringKind[]).map((k) => {
              const isActive = kind === k;
              const activeClass =
                k === "INCOME"
                  ? "bg-emerald-600 text-white"
                  : k === "EXPENSE"
                    ? "bg-rose-600 text-white"
                    : "bg-indigo-600 text-white";
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setKind(k);
                    setCategoryId("NONE");
                    setInvestmentCategoryId("NONE");
                  }}
                  className={`h-10 rounded-lg text-xs font-semibold transition-colors ${
                    isActive ? activeClass : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {RECURRING_KIND_LABELS[k]}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-title">শিরোনাম</Label>
            <Input
              id="rec-title"
              maxLength={100}
              placeholder="যেমন: বাসা ভাড়া, মাসিক বেতন, ডিপিএস কিস্তি"
              value={title}
              aria-invalid={!!fieldErrors.title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: "" }));
              }}
            />
            {fieldErrors.title && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rec-amount">পরিমাণ (টাকা ৳)</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-muted-foreground">
                  ৳
                </span>
                <Input
                  id="rec-amount"
                  type="text"
                  inputMode="decimal"
                  placeholder="১৫,০০০"
                  value={amount}
                  aria-invalid={!!fieldErrors.amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (fieldErrors.amount) {
                      setFieldErrors((p) => ({ ...p, amount: "" }));
                    }
                  }}
                  className="pl-8 font-semibold tabular-nums"
                />
              </div>
              {fieldErrors.amount && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.amount}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-day">মাসের কত তারিখে (১–২৮)</Label>
              <Select value={dayOfMonth} onValueChange={setDayOfMonth}>
                <SelectTrigger id="rec-day">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      প্রতি মাসের {formatDigits(d, useBengaliDigits)} তারিখ
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rec-category">ক্যাটাগরি (ঐচ্ছিক)</Label>
              {kind === "INVESTMENT" ? (
                <Select
                  value={investmentCategoryId}
                  onValueChange={setInvestmentCategoryId}
                >
                  <SelectTrigger id="rec-category">
                    <SelectValue placeholder="ক্যাটাগরিবিহীন" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">ক্যাটাগরিবিহীন</SelectItem>
                    {investmentCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger id="rec-category">
                    <SelectValue placeholder="ক্যাটাগরিবিহীন" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">ক্যাটাগরিবিহীন</SelectItem>
                    {filteredCats.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rec-account">ওয়ালেট (ঐচ্ছিক)</Label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger id="rec-account">
                  <SelectValue placeholder="নির্দিষ্ট নয়" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">নির্দিষ্ট নয়</SelectItem>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border/70 px-3.5 py-2.5">
            <div>
              <p className="text-sm font-medium">সক্রিয় রাখুন</p>
              <p className="text-xs text-muted-foreground">
                নিষ্ক্রিয় করলে স্বয়ংক্রিয়ভাবে যোগ হবে না
              </p>
            </div>
            <Switch checked={active} onCheckedChange={setActive} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-note">নোট (ঐচ্ছিক)</Label>
            <Textarea
              id="rec-note"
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
                <span>সংরক্ষণ হচ্ছে...</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{editingRule ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
