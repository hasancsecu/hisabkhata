"use client";

import * as React from "react";
import type { InvestmentType } from "@prisma/client";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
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
import {
  INVESTMENT_TYPE_COLORS,
  INVESTMENT_TYPE_LABELS,
  INVESTMENT_TYPES,
} from "@/lib/constants";
import { minorToInputString } from "@/lib/currency";
import { getTodayDhakaISO, toDhakaISODate } from "@/lib/timezone";

export interface EditableInvestment {
  id: string;
  name: string;
  institution: string | null;
  type: InvestmentType;
  amountMinor: number;
  investedAt: string;
  note: string;
}

interface InvestmentDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: InvestmentType;
  editingInvestment?: EditableInvestment | null;
  onSuccess?: () => void;
}

export function InvestmentDrawer({
  open,
  onOpenChange,
  defaultType = "BANK_DEPOSIT",
  editingInvestment,
  onSuccess,
}: InvestmentDrawerProps) {
  const [type, setType] = React.useState<InvestmentType>(defaultType);
  const [name, setName] = React.useState("");
  const [institution, setInstitution] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [investedAt, setInvestedAt] = React.useState(getTodayDhakaISO());
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (editingInvestment) {
      setType(editingInvestment.type);
      setName(editingInvestment.name);
      setInstitution(editingInvestment.institution ?? "");
      setAmount(minorToInputString(editingInvestment.amountMinor));
      setInvestedAt(toDhakaISODate(editingInvestment.investedAt));
      setNote(editingInvestment.note ?? "");
    } else {
      setType(defaultType);
      setName("");
      setInstitution("");
      setAmount("");
      setInvestedAt(getTodayDhakaISO());
      setNote("");
    }
  }, [open, editingInvestment, defaultType]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    startTransition(async () => {
      const res = await saveInvestmentAction({
        id: editingInvestment?.id,
        type,
        name,
        institution: institution || null,
        amount,
        investedAt,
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
            {editingInvestment
              ? "বিনিয়োগ/সঞ্চয় সম্পাদনা করুন"
              : "নতুন সঞ্চয় বা বিনিয়োগ যোগ করুন"}
          </DrawerTitle>
          <DrawerDescription>
            এটি আয় বা ব্যয় হিসেবে গণ্য হবে না — আলাদাভাবে সঞ্চয় ও বিনিয়োগ খাতে থাকবে
          </DrawerDescription>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 pb-6 pt-2" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="inv-type">বিনিয়োগের ধরন</Label>
            <Select value={type} onValueChange={(v) => setType(v as InvestmentType)}>
              <SelectTrigger id="inv-type">
                <SelectValue placeholder="ধরন নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {INVESTMENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: INVESTMENT_TYPE_COLORS[t] }}
                      />
                      <span>{INVESTMENT_TYPE_LABELS[t]}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.type && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.type}</p>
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
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5 scroll-mt-6">
            <Label htmlFor="inv-institution">ব্যাংক / প্রতিষ্ঠান (ঐচ্ছিক)</Label>
            <Input
              id="inv-institution"
              placeholder="যেমন: ডাচ-বাংলা ব্যাংক, ব্র্যাক ব্যাংক, আইডিএলসি"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            />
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
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.amount}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="inv-date">জমার তারিখ (ঢাকা সময়)</Label>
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
              <p className="text-xs text-rose-600 dark:text-rose-400">{fieldErrors.investedAt}</p>
            )}
          </div>

          <div className="space-y-1.5 scroll-mt-6">
            <Label htmlFor="inv-note">নোট (ঐচ্ছিক)</Label>
            <Textarea
              id="inv-note"
              placeholder="অ্যাকাউন্ট নং, কিস্তি নং বা সংক্ষিপ্ত বিবরণ..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="min-h-[72px]"
            />
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full bg-violet-600 text-white hover:bg-violet-700"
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
                <span>{editingInvestment ? "হালনাগাদ করুন" : "সংরক্ষণ করুন"}</span>
              </>
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
