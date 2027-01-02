"use client";

import * as React from "react";
import Link from "next/link";
import type { TransactionType, UserRole } from "@prisma/client";
import {
  CheckCircle2,
  Download,
  Globe,
  LifeBuoy,
  Loader2,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Save,
  Smartphone,
  Sun,
  Trash2,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { logoutAction, updateSettingsAction } from "@/actions/auth";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/actions/categories";
import {
  createInvestmentCategoryAction,
  deleteInvestmentCategoryAction,
  updateInvestmentCategoryAction,
} from "@/actions/investment-categories";
import { usePwaInstall } from "@/components/pwa/pwa-provider";
import { ChangePasswordCard } from "@/components/settings/change-password-card";
import type { CategoryOption } from "@/components/transactions/transaction-drawer";
import type { InvestmentCategoryOption } from "@/components/investments/investment-drawer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CATEGORY_FIXED_COLORS } from "@/lib/constants";
import { formatBDT } from "@/lib/currency";
import { cn } from "@/lib/utils";

type CategoryGroupType = TransactionType | "INVESTMENT";

type DeleteCategoryTarget =
  | { kind: "TRANSACTION"; id: string; name: string; label: string }
  | { kind: "INVESTMENT"; id: string; name: string; label: string };

interface SettingsViewProps {
  user: {
    name: string;
    email: string;
    role?: UserRole;
    timezone: string;
    currency: string;
    useBengaliDigits: boolean;
  };
  categories: CategoryOption[];
  investmentCategories: InvestmentCategoryOption[];
}

export function SettingsView({
  user,
  categories,
  investmentCategories,
}: SettingsViewProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const { canInstall, isInstalled, isIOS, promptInstall } = usePwaInstall();
  const [mounted, setMounted] = React.useState(false);

  const [name, setName] = React.useState(user.name);
  const [nameError, setNameError] = React.useState<string | null>(null);
  const [useBengaliDigits, setUseBengaliDigits] = React.useState(user.useBengaliDigits);
  const [isSavingProfile, startSaveProfile] = React.useTransition();

  const [catName, setCatName] = React.useState("");
  const [catError, setCatError] = React.useState<string | null>(null);
  const [catType, setCatType] = React.useState<CategoryGroupType>("EXPENSE");
  const [deleteCategoryTarget, setDeleteCategoryTarget] =
    React.useState<DeleteCategoryTarget | null>(null);
  const [editCategoryTarget, setEditCategoryTarget] =
    React.useState<DeleteCategoryTarget | null>(null);
  const [editCatName, setEditCatName] = React.useState("");
  const [editCatError, setEditCatError] = React.useState<string | null>(null);
  const [isSavingCat, startSaveCat] = React.useTransition();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNameError("নাম কমপক্ষে ২ অক্ষরের হতে হবে");
      toast.error("নাম কমপক্ষে ২ অক্ষরের হতে হবে");
      return;
    }
    if (trimmed.length > 80) {
      setNameError("নাম ৮০ অক্ষরের মধ্যে হতে হবে");
      toast.error("নাম ৮০ অক্ষরের মধ্যে হতে হবে");
      return;
    }
    setNameError(null);
    startSaveProfile(async () => {
      const res = await updateSettingsAction({ name: trimmed, useBengaliDigits });
      if (!res.ok) {
        setNameError(res.fieldErrors?.name ?? res.error);
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "সংরক্ষিত হয়েছে");
    });
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) {
      setCatError("ক্যাটাগরির নাম লিখুন");
      toast.error("ক্যাটাগরির নাম লিখুন");
      return;
    }
    if (trimmed.length > 50) {
      setCatError("নাম সর্বোচ্চ ৫০ অক্ষরের হতে পারে");
      toast.error("নাম সর্বোচ্চ ৫০ অক্ষরের হতে পারে");
      return;
    }
    setCatError(null);
    startSaveCat(async () => {
      const res =
        catType === "INVESTMENT"
          ? await createInvestmentCategoryAction({
              name: trimmed,
              color: CATEGORY_FIXED_COLORS.INVESTMENT,
            })
          : await createCategoryAction({
              name: trimmed,
              type: catType,
              color: CATEGORY_FIXED_COLORS[catType],
            });
      if (!res.ok) {
        setCatError(res.fieldErrors?.name ?? res.error);
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "ক্যাটাগরি যোগ হয়েছে");
      setCatName("");
    });
  };

  const openEditCategory = (target: DeleteCategoryTarget) => {
    setEditCategoryTarget(target);
    setEditCatName(target.name);
    setEditCatError(null);
  };

  const handleConfirmEditCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCategoryTarget) return;
    const trimmed = editCatName.trim();
    if (!trimmed) {
      setEditCatError("ক্যাটাগরির নাম লিখুন");
      return;
    }
    if (trimmed.length > 50) {
      setEditCatError("নাম সর্বোচ্চ ৫০ অক্ষরের হতে পারে");
      return;
    }
    setEditCatError(null);
    startSaveCat(async () => {
      const res =
        editCategoryTarget.kind === "INVESTMENT"
          ? await updateInvestmentCategoryAction({
              id: editCategoryTarget.id,
              name: trimmed,
            })
          : await updateCategoryAction({
              id: editCategoryTarget.id,
              name: trimmed,
            });
      if (!res.ok) {
        setEditCatError(res.fieldErrors?.name ?? res.error);
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "ক্যাটাগরি হালনাগাদ হয়েছে");
      setEditCategoryTarget(null);
    });
  };

  const handleConfirmDeleteCategory = () => {
    if (!deleteCategoryTarget) return;
    startSaveCat(async () => {
      const res =
        deleteCategoryTarget.kind === "INVESTMENT"
          ? await deleteInvestmentCategoryAction(deleteCategoryTarget.id)
          : await deleteCategoryAction(deleteCategoryTarget.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "ক্যাটাগরি মুছে ফেলা হয়েছে");
      setDeleteCategoryTarget(null);
    });
  };

  const isAdmin = user.role === "ADMIN";
  const incomeCategories = categories.filter((c) => c.type === "INCOME");
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">সেটিংস</h2>
        <p className="text-xs text-muted-foreground sm:text-sm">
          {isAdmin
            ? "প্রোফাইল, থিম ও সংখ্যা প্রদর্শন পরিচালনা করুন"
            : "প্রোফাইল, থিম, সংখ্যা প্রদর্শন ও ক্যাটাগরি পরিচালনা করুন"}
        </p>
      </div>

      {/* Profile & Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>প্রোফাইল ও প্রদর্শন</CardTitle>
          <CardDescription>আপনার নাম ও টাকার সংখ্যা দেখানোর ধরন পরিবর্তন করুন</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="set-name">আপনার নাম</Label>
              <Input
                id="set-name"
                maxLength={80}
                value={name}
                aria-invalid={!!nameError}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="পূর্ণ নাম লিখুন"
              />
              {nameError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{nameError}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-email">ইমেইল ঠিকানা</Label>
              <Input id="set-email" value={user.email} disabled className="opacity-70" />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-secondary/40 p-3.5">
              <div className="space-y-0.5">
                <Label htmlFor="bn-digits-switch" className="text-sm font-semibold">
                  বাংলা সংখ্যা ব্যবহার করুন
                </Label>
                <p className="text-xs text-muted-foreground tabular-nums">
                  নমুনা: {formatBDT(1250000, useBengaliDigits)}
                </p>
              </div>
              <Switch
                id="bn-digits-switch"
                checked={useBengaliDigits}
                onCheckedChange={setUseBengaliDigits}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-secondary/40 p-3 text-xs">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                <div>
                  <div className="text-muted-foreground">টাইমজোন</div>
                  <div className="font-semibold">{user.timezone} (+06:00)</div>
                </div>
              </div>
              <div>
                <div className="text-muted-foreground">মুদ্রা</div>
                <div className="font-semibold">বাংলাদেশি টাকা (৳ {user.currency})</div>
              </div>
            </div>

            <Button type="submit" disabled={isSavingProfile} className="w-full sm:w-auto">
              {isSavingProfile ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>সংরক্ষণ হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>পরিবর্তন সংরক্ষণ করুন</span>
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change Password Card */}
      <ChangePasswordCard />

      {/* Theme Selector */}
      <Card>
        <CardHeader>
          <CardTitle>থিম নির্বাচন</CardTitle>
          <CardDescription>লাইট অথবা ডার্ক থিম নির্বাচন করুন</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { value: "light", label: "লাইট", icon: Sun },
              { value: "dark", label: "ডার্ক", icon: Moon },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = mounted && resolvedTheme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    "flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-sm font-medium transition-all",
                    active
                      ? "border-primary bg-accent text-accent-foreground shadow-xs"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Category Management (hidden for Admin) */}
      {!isAdmin && (
      <Card>
        <CardHeader>
          <CardTitle>ক্যাটাগরি পরিচালনা</CardTitle>
          <CardDescription>আয়, ব্যয় ও বিনিয়োগের ক্যাটাগরি যোগ বা মুছুন</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleAddCategory} className="space-y-3 rounded-xl bg-secondary/40 p-3.5">
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setCatType("INCOME")}
                className={cn(
                  "min-h-[40px] rounded-lg text-xs font-semibold transition-colors sm:text-sm",
                  catType === "INCOME"
                    ? "bg-emerald-600 text-white"
                    : "bg-card text-muted-foreground border border-border"
                )}
              >
                আয়
              </button>
              <button
                type="button"
                onClick={() => setCatType("EXPENSE")}
                className={cn(
                  "min-h-[40px] rounded-lg text-xs font-semibold transition-colors sm:text-sm",
                  catType === "EXPENSE"
                    ? "bg-rose-600 text-white"
                    : "bg-card text-muted-foreground border border-border"
                )}
              >
                ব্যয়
              </button>
              <button
                type="button"
                onClick={() => setCatType("INVESTMENT")}
                className={cn(
                  "min-h-[40px] rounded-lg text-xs font-semibold transition-colors sm:text-sm",
                  catType === "INVESTMENT"
                    ? "bg-violet-600 text-white"
                    : "bg-card text-muted-foreground border border-border"
                )}
              >
                বিনিয়োগ
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex gap-2">
                <Input
                  placeholder="নতুন ক্যাটাগরির নাম লিখুন"
                  maxLength={50}
                  value={catName}
                  aria-invalid={!!catError}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (catError) setCatError(null);
                  }}
                  className="flex-1 bg-card"
                />
                <Button type="submit" disabled={isSavingCat} className="shrink-0">
                  <Plus className="h-4 w-4" />
                  <span>যোগ</span>
                </Button>
              </div>
              {catError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{catError}</p>
              )}
            </div>
          </form>

          {/* Income categories */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="income">আয়ের ক্যাটাগরি</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {incomeCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-3 pr-1.5 text-xs font-medium"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CATEGORY_FIXED_COLORS.INCOME }}
                  />
                  <span>{cat.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      openEditCategory({
                        kind: "TRANSACTION",
                        id: cat.id,
                        name: cat.name,
                        label: cat.type === "INCOME" ? "আয়" : "ব্যয়",
                      })
                    }
                    aria-label={`${cat.name} সম্পাদনা`}
                    disabled={isSavingCat}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteCategoryTarget({
                        kind: "TRANSACTION",
                        id: cat.id,
                        name: cat.name,
                        label: cat.type === "INCOME" ? "আয়" : "ব্যয়",
                      })
                    }
                    aria-label={`${cat.name} মুছুন`}
                    disabled={isSavingCat}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Expense categories */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="expense">ব্যয়ের ক্যাটাগরি</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {expenseCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-3 pr-1.5 text-xs font-medium"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CATEGORY_FIXED_COLORS.EXPENSE }}
                  />
                  <span>{cat.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      openEditCategory({
                        kind: "TRANSACTION",
                        id: cat.id,
                        name: cat.name,
                        label: cat.type === "INCOME" ? "আয়" : "ব্যয়",
                      })
                    }
                    aria-label={`${cat.name} সম্পাদনা`}
                    disabled={isSavingCat}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteCategoryTarget({
                        kind: "TRANSACTION",
                        id: cat.id,
                        name: cat.name,
                        label: cat.type === "INCOME" ? "আয়" : "ব্যয়",
                      })
                    }
                    aria-label={`${cat.name} মুছুন`}
                    disabled={isSavingCat}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Investment categories */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300"
              >
                বিনিয়োগের ক্যাটাগরি
              </Badge>
            </div>
            {investmentCategories.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                এখনো কোনো বিনিয়োগ ক্যাটাগরি যোগ করা হয়নি।
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {investmentCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-3 pr-1.5 text-xs font-medium"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: CATEGORY_FIXED_COLORS.INVESTMENT }}
                    />
                    <span>{cat.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        openEditCategory({
                          kind: "INVESTMENT",
                          id: cat.id,
                          name: cat.name,
                          label: "বিনিয়োগ",
                        })
                      }
                      aria-label={`${cat.name} সম্পাদনা`}
                      disabled={isSavingCat}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteCategoryTarget({
                          kind: "INVESTMENT",
                          id: cat.id,
                          name: cat.name,
                          label: "বিনিয়োগ",
                        })
                      }
                      aria-label={`${cat.name} মুছুন`}
                      disabled={isSavingCat}
                      className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      )}

      {/* PWA Install Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-primary" />
            <span>অ্যাপ হিসেবে ইনস্টল করুন</span>
          </CardTitle>
          <CardDescription>
            Chrome বা মোবাইল ব্রাউজার থেকে হিসাবখাতা অ্যাপ হিসেবে ইনস্টল করুন
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isInstalled ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>হিসাবখাতা ইতিমধ্যে অ্যাপ হিসেবে ইনস্টল করা আছে</span>
            </div>
          ) : canInstall ? (
            <Button
              type="button"
              onClick={async () => {
                const outcome = await promptInstall();
                if (outcome === "accepted") {
                  toast.success("হিসাবখাতা সফলভাবে ইনস্টল হচ্ছে!");
                }
              }}
              className="w-full sm:w-auto"
            >
              <Download className="h-4 w-4" />
              <span>হিসাবখাতা ইনস্টল করুন</span>
            </Button>
          ) : isIOS ? (
            <p className="text-sm text-muted-foreground">
              Safari-তে নিচের <strong>Share</strong> বাটনে ট্যাপ করে{" "}
              <strong>Add to Home Screen</strong> নির্বাচন করুন।
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Chrome-এর অ্যাড্রেস বারের <strong>ইনস্টল আইকন</strong> অথবা মেনু (⋮) থেকে{" "}
              <strong>Install অ্যাপ / Add to Home screen</strong> চাপুন।
            </p>
          )}
        </CardContent>
      </Card>

      {/* Contact & Support Card (for regular users) */}
      {!isAdmin && (
        <Card>
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <div className="text-sm font-semibold">মতামত ও সহায়তা</div>
              <div className="text-xs text-muted-foreground">
                কোনো প্রশ্ন বা পরামর্শ থাকলে সরাসরি অ্যাডমিনকে বার্তা পাঠান
              </div>
            </div>
            <Button asChild variant="outline" className="w-full shrink-0 sm:w-auto">
              <Link href="/contact" prefetch={false}>
                <LifeBuoy className="h-4 w-4" />
                <span>যোগাযোগ করুন</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Logout Card (great for mobile!) */}
      <Card className="border-rose-200/80 dark:border-rose-500/25">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <div className="text-sm font-semibold">অ্যাকাউন্ট থেকে লগআউট</div>
            <div className="truncate text-xs text-muted-foreground">{user.email}</div>
          </div>
          <form action={logoutAction} className="shrink-0">
            <Button type="submit" variant="destructive" className="w-full sm:w-auto">
              <LogOut className="h-4 w-4" />
              <span>লগআউট</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Rename Category Dialog */}
      <Dialog
        open={Boolean(editCategoryTarget)}
        onOpenChange={(open) => !open && setEditCategoryTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ক্যাটাগরির নাম পরিবর্তন করুন</DialogTitle>
            <DialogDescription>
              {editCategoryTarget && (
                <>
                  <strong>{editCategoryTarget.name}</strong> ({editCategoryTarget.label})
                  ক্যাটাগরির নতুন নাম লিখুন।
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmEditCategory} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="edit-cat-name">নতুন নাম</Label>
              <Input
                id="edit-cat-name"
                maxLength={50}
                value={editCatName}
                aria-invalid={!!editCatError}
                onChange={(e) => {
                  setEditCatName(e.target.value);
                  if (editCatError) setEditCatError(null);
                }}
                placeholder="ক্যাটাগরির নাম লিখুন"
              />
              {editCatError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{editCatError}</p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSavingCat}
                onClick={() => setEditCategoryTarget(null)}
              >
                বাতিল
              </Button>
              <Button type="submit" disabled={isSavingCat}>
                {isSavingCat ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation */}
      <AlertDialog
        open={Boolean(deleteCategoryTarget)}
        onOpenChange={(open) => !open && setDeleteCategoryTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ক্যাটাগরি মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteCategoryTarget && (
                <>
                  <strong>{deleteCategoryTarget.name}</strong> ({deleteCategoryTarget.label})
                  ক্যাটাগরিটি মুছে যাবে। এই ক্যাটাগরির পূর্বের{" "}
                  {deleteCategoryTarget.kind === "INVESTMENT" ? "বিনিয়োগগুলো" : "লেনদেনগুলো"}{" "}
                  নিরাপদ থাকবে, তবে ক্যাটাগরিবিহীন হিসেবে দেখাবে।
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSavingCat}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteCategory}
              disabled={isSavingCat}
            >
              {isSavingCat ? "মুছে ফেলা হচ্ছে..." : "হ্যাঁ, মুছুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
