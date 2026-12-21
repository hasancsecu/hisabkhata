"use client";

import * as React from "react";
import { Loader2, Plus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { createInvestmentCategoryAction } from "@/actions/investment-categories";
import { saveInvestmentAction } from "@/actions/investments";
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
import { extractFieldErrors, investmentSchema } from "@/lib/validators";

export interface InvestmentCategoryOption {
  id: string;
  name: string;
  color: string;
}

export interface EditableInvestment {
  id: string;
  categoryId: string | null;
  accountId?: string | null;
  name: string;
  institution: string | null;
  amountMinor: number;
  investedAt: string;
  note: string;
}

interface InvestmentDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  investmentCategories: InvestmentCategoryOption[];
  accounts?: Array<{ id: string; name: string }>;
  editingInvestment?: EditableInvestment | null;
  onSuccess?: () => void;
}

export function InvestmentDrawer({
  open,
  onOpenChange,
  investmentCategories,
  accounts = [],
  editingInvestment,
  onSuccess,
}: InvestmentDrawerProps) {
  const [categoryId, setCategoryId] = React.useState<string>("NONE");
  const [accountId, setAccountId] = React.useState<string>("NONE");
  const [name, setName] = React.useState("");
  const [institution, setInstitution] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [investedAt, setInvestedAt] = React.useState(getTodayDhakaISO());
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {},
  );
  const [isPending, startTransition] = React.useTransition();

  const [localCategories, setLocalCategories] =
    React.useState<InvestmentCategoryOption[]>(investmentCategories);
  const [showNewCategory, setShowNewCategory] = React.useState(false);
  const [newCatName, setNewCatName] = React.useState("");
  const [newCatError, setNewCatError] = React.useState<string | null>(null);
  const [isCreatingCat, startCreateCat] = React.useTransition();

  React.useEffect(() => {
    setLocalCategories(investmentCategories);
  }, [investmentCategories]);

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setShowNewCategory(false);
    setNewCatName("");
    setNewCatError(null);
    if (editingInvestment) {
      setCategoryId(editingInvestment.categoryId ?? "NONE");
      setAccountId(editingInvestment.accountId ?? "NONE");
      setName(editingInvestment.name);
      setInstitution(editingInvestment.institution ?? "");
      setAmount(minorToInputString(editingInvestment.amountMinor));
      setInvestedAt(toDhakaISODate(editingInvestment.investedAt));
      setNote(editingInvestment.note ?? "");
    } else {
      setCategoryId("NONE");
      setAccountId("NONE");
      setName("");
      setInstitution("");
      setAmount("");
      setInvestedAt(getTodayDhakaISO());
      setNote("");
    }
  }, [open, editingInvestment]);

  const handleCreateCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) {
      setNewCatError("ক্যাটাগরির নাম লিখুন");
      return;
    }
    setNewCatError(null);

    startCreateCat(async () => {
      const res = await createInvestmentCategoryAction({
        name: trimmed,
        color: CATEGORY_FIXED_COLORS.INVESTMENT,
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
      toast.success(res.message ?? "নতুন বিনিয়োগ ক্যাটাগরি যোগ হয়েছে");
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const payload = {
      id: editingInvestment?.id,
      categoryId: categoryId === "NONE" ? null : categoryId,
      accountId: accountId === "NONE" ? null : accountId,
      name,
      institution: institution || null,
      amount,
      investedAt,
      note,
    };

    const clientCheck = investmentSchema.safeParse(payload);
    if (!clientCheck.success) {
      const errs = extractFieldErrors(clientCheck.error);
      setFieldErrors(errs);
      toast.error(Object.values(errs)[0] ?? "সঠিক তথ্য দিন");
      return;
    }

    if (!editingInvestment && typeof navigator !== "undefined" && !navigator.onLine) {
      try {
        await enqueueOfflineEntry({
          kind: "INVESTMENT",
          payload: {
            categoryId: payload.categoryId,
            accountId: payload.accountId,
            name,
            institution: payload.institution,
            amount,
            investedAt,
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
        const res = await saveInvestmentAction(payload);

        if (!res.ok) {
          if (res.fieldErrors) setFieldErrors(res.fieldErrors);
          toast.error(res.error);
          return;
        }

        toast.success(res.message ?? "সংরক্ষিত হয়েছে");
        onOpenChange(false);
        onSuccess?.();
      } catch {
        if (!editingInvestment) {
          try {
            await enqueueOfflineEntry({
              kind: "INVESTMENT",
              payload: {
                categoryId: payload.categoryId,
                accountId: payload.accountId,
                name,
                institution: payload.institution,
                amount,
                investedAt,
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
        toast.error("বিনিয়োগ সংরক্ষণ করতে সমস্যা হয়েছে");
      }
    });
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            {editingInvestment
              ? "বিনিয়োগ/সঞ্চয় সম্পাদনা করুন"
              : "নতুন সঞ্চয় বা বিনিয়োগ যোগ করুন"}
          </DrawerTitle>
          <DrawerDescription>
            এটি ব্যয় হিসেবে গণ্য হবে না — আপনার হাতে থাকা নগদ থেকে বিনিয়োগ
            খাতে স্থানান্তর হবে
          </DrawerDescription>
        </DrawerHeader>

        <form
          onSubmit={handleSubmit}
          className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-6 pt-2 sm:px-5"
          noValidate
        >
          {/* Investment Category + Inline Creator */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="inv-category">ক্যাটাগরি</Label>
              <button
                type="button"
                onClick={() => {
                  setShowNewCategory((prev) => !prev);
                  setNewCatError(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-500/10 dark:text-indigo-400"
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
                  <strong className="text-indigo-600 dark:text-indigo-400">
                    বিনিয়োগের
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
                    className="h-10 min-h-[40px] flex-1 text-sm"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleCreateCategory}
                    disabled={isCreatingCat}
                    className="h-10 shrink-0 bg-indigo-600 px-3 text-white hover:bg-indigo-700"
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
              <SelectTrigger id="inv-category">
                <SelectValue placeholder="ক্যাটাগরি নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">ক্যাটাগরিবিহীন</SelectItem>
                {localCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: CATEGORY_FIXED_COLORS.INVESTMENT,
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

          <div className="space-y-1.5 scroll-mt-6">
            <Label htmlFor="inv-name">শিরোনাম / খাতের নাম</Label>
            <Input
              id="inv-name"
              placeholder="যেমন: মাসিক ডিপিএস বা মিউচুয়াল ফান্ড এসআইপি"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {fieldErrors.name && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5 scroll-mt-6">
            <Label htmlFor="inv-institution">
              ব্যাংক / প্রতিষ্ঠান (ঐচ্ছিক)
            </Label>
            <Input
              id="inv-institution"
              maxLength={100}
              placeholder="যেমন: ডাচ-বাংলা ব্যাংক, ব্র্যাক ব্যাংক, আইডিএলসি"
              value={institution}
              aria-invalid={!!fieldErrors.institution}
              onChange={(e) => {
                setInstitution(e.target.value);
                if (fieldErrors.institution) {
                  setFieldErrors((p) => ({ ...p, institution: "" }));
                }
              }}
            />
            {fieldErrors.institution && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.institution}
              </p>
            )}
          </div>

          <div className="space-y-1.5 scroll-mt-6">
            <Label htmlFor="inv-amount">জমার পরিমাণ (টাকা ৳)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-muted-foreground">
                ৳
              </span>
              <Input
                id="inv-amount"
                type="text"
                inputMode="decimal"
                placeholder="যেমন: ৫,০০০ বা 5000"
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

          {/* Account / Wallet (optional) */}
          {accounts.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="inv-account">উৎস ওয়ালেট / অ্যাকাউন্ট (ঐচ্ছিক)</Label>
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger id="inv-account">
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

          <div className="space-y-1.5">
            <Label htmlFor="inv-date">জমার তারিখ</Label>
            <Input
              id="inv-date"
              type="date"
              max={getTodayDhakaISO()}
              value={investedAt}
              onChange={(e) => {
                const max = getTodayDhakaISO();
                const next = e.target.value;
                setInvestedAt(next && next > max ? max : next);
              }}
            />
            {fieldErrors.investedAt && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.investedAt}
              </p>
            )}
          </div>

          <div className="space-y-1.5 scroll-mt-6">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="inv-note">নোট (ঐচ্ছিক)</Label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {note.length}/300
              </span>
            </div>
            <Textarea
              id="inv-note"
              maxLength={300}
              placeholder="অ্যাকাউন্ট নং, কিস্তি নং বা সংক্ষিপ্ত বিবরণ..."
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
            className="w-full bg-indigo-600 text-white hover:bg-indigo-700"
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
                  {editingInvestment ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}
                </span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
