"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveGoalAction } from "@/actions/goals";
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
import { minorToInputString } from "@/lib/currency";
import type { SavingsGoalItem } from "@/lib/data";
import { extractFieldErrors, savingsGoalSchema } from "@/lib/validators";

interface GoalDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingGoal?: SavingsGoalItem | null;
}

export function GoalDrawer({
  open,
  onOpenChange,
  editingGoal,
}: GoalDrawerProps) {
  const [name, setName] = React.useState("");
  const [target, setTarget] = React.useState("");
  const [saved, setSaved] = React.useState("0");
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {}
  );
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (editingGoal) {
      setName(editingGoal.name);
      setTarget(minorToInputString(editingGoal.targetMinor));
      setSaved(minorToInputString(editingGoal.savedMinor));
      setNote(editingGoal.note ?? "");
    } else {
      setName("");
      setTarget("");
      setSaved("0");
      setNote("");
    }
  }, [open, editingGoal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = savingsGoalSchema.safeParse({
      id: editingGoal?.id,
      name,
      target,
      saved,
      note,
    });

    if (!parsed.success) {
      const errs = extractFieldErrors(parsed.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    startTransition(async () => {
      const res = await saveGoalAction({
        id: editingGoal?.id,
        name,
        target,
        saved,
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
            {editingGoal ? "সঞ্চয় লক্ষ্যমাত্রা সম্পাদনা" : "নতুন সঞ্চয় লক্ষ্যমাত্রা"}
          </DrawerTitle>
          <DrawerDescription>
            জরুরি তহবিল, হজ/ওমরাহ, ল্যাপটপ বা ভ্রমণের মতো লক্ষ্য নির্ধারণ করে
            অগ্রগতি দেখুন
          </DrawerDescription>
        </DrawerHeader>

        <form
          onSubmit={handleSubmit}
          className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-2 sm:px-5"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="goal-name">লক্ষ্যের নাম</Label>
            <Input
              id="goal-name"
              maxLength={100}
              placeholder="যেমন: জরুরি তহবিল, ওমরাহ, নতুন ল্যাপটপ"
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

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="goal-target">লক্ষ্য পরিমাণ (৳)</Label>
              <Input
                id="goal-target"
                type="text"
                inputMode="decimal"
                placeholder="১,০০,০০০"
                value={target}
                aria-invalid={!!fieldErrors.target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  if (fieldErrors.target) {
                    setFieldErrors((p) => ({ ...p, target: "" }));
                  }
                }}
                className="font-semibold tabular-nums"
              />
              {fieldErrors.target && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.target}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-saved">বর্তমানে জমা (৳)</Label>
              <Input
                id="goal-saved"
                type="text"
                inputMode="decimal"
                placeholder="০"
                value={saved}
                aria-invalid={!!fieldErrors.saved}
                onChange={(e) => {
                  setSaved(e.target.value);
                  if (fieldErrors.saved) {
                    setFieldErrors((p) => ({ ...p, saved: "" }));
                  }
                }}
                className="font-semibold tabular-nums"
              />
              {fieldErrors.saved && (
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.saved}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-note">নোট (ঐচ্ছিক)</Label>
            <Textarea
              id="goal-note"
              maxLength={300}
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
                <span>{editingGoal ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
