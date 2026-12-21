"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveBudgetAction } from "@/actions/budgets";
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
import { minorToInputString } from "@/lib/currency";
import type { BudgetItem } from "@/lib/data";
import { getCurrentMonthDhakaISO } from "@/lib/timezone";
import { budgetSchema, extractFieldErrors } from "@/lib/validators";

interface BudgetDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  categories: Array<{ id: string; name: string }>;
  editingBudget?: BudgetItem | null;
}

export function BudgetDrawer({
  open,
  onOpenChange,
  month,
  categories,
  editingBudget,
}: BudgetDrawerProps) {
  const [categoryId, setCategoryId] = React.useState("");
  const [targetMonth, setTargetMonth] = React.useState(month);
  const [limit, setLimit] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (editingBudget) {
      setCategoryId(editingBudget.categoryId);
      setTargetMonth(editingBudget.month);
      setLimit(minorToInputString(editingBudget.limitMinor));
    } else {
      setCategoryId(categories[0]?.id ?? "");
      setTargetMonth(month);
      setLimit("");
    }
  }, [open, editingBudget, categories, month]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = budgetSchema.safeParse({
      id: editingBudget?.id,
      categoryId,
      month: targetMonth,
      limit,
    });

    if (!parsed.success) {
      const errs = extractFieldErrors(parsed.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    startTransition(async () => {
      const res = await saveBudgetAction({
        id: editingBudget?.id,
        categoryId,
        month: targetMonth,
        limit,
      });

      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        toast.error(res.error);
        return;
      }

      toast.success(res.message ?? "বাজেট সংরক্ষিত হয়েছে");
      onOpenChange(false);
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {editingBudget ? "মাসিক বাজেট সম্পাদনা" : "নতুন মাসিক বাজেট"}
          </DrawerTitle>
          <DrawerDescription>
            ব্যয়ের সীমা নির্ধারণ করুন — ৮০% হলে সতর্কবার্তা এবং ১০০% পার হলে লাল
            সতর্কতা দেখাবে
          </DrawerDescription>
        </DrawerHeader>

        <form
          onSubmit={handleSubmit}
          className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-2 sm:px-5"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="budget-category">ব্যয়ের ক্যাটাগরি</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="budget-category">
                <SelectValue placeholder="ক্যাটাগরি নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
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

          <div className="space-y-1.5">
            <Label htmlFor="budget-month">মাস</Label>
            <Input
              id="budget-month"
              type="month"
              max={getCurrentMonthDhakaISO()}
              value={targetMonth}
              onChange={(e) => {
                const max = getCurrentMonthDhakaISO();
                const next = e.target.value;
                setTargetMonth(next && next > max ? max : next);
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="budget-limit">বাজেটের সীমা (টাকা ৳)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">
                ৳
              </span>
              <Input
                id="budget-limit"
                type="text"
                inputMode="decimal"
                placeholder="যেমন: ১০,০০০ বা 10000"
                value={limit}
                aria-invalid={!!fieldErrors.limit}
                onChange={(e) => {
                  setLimit(e.target.value);
                  if (fieldErrors.limit) {
                    setFieldErrors((p) => ({ ...p, limit: "" }));
                  }
                }}
                className="pl-9 text-lg font-semibold tabular-nums"
              />
            </div>
            {fieldErrors.limit && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.limit}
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
                <span>{editingBudget ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
