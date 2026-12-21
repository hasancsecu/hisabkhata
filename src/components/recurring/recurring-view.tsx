"use client";

import * as React from "react";
import {
  CheckCircle2,
  Loader2,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  applyAllDueRecurringAction,
  applyRecurringRuleAction,
  deleteRecurringRuleAction,
  toggleRecurringRuleAction,
} from "@/actions/recurring";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { Switch } from "@/components/ui/switch";
import { RECURRING_KIND_LABELS } from "@/lib/constants";
import { formatBDT, formatDigits } from "@/lib/currency";
import type { RecurringRuleItem } from "@/lib/data";
import { RecurringDrawer } from "./recurring-drawer";
import type { TransactionType } from "@prisma/client";

interface RecurringViewProps {
  items: RecurringRuleItem[];
  categories: Array<{ id: string; name: string; type: TransactionType }>;
  investmentCategories: Array<{ id: string; name: string }>;
  accounts: Array<{ id: string; name: string }>;
  dueCount: number;
  useBengaliDigits: boolean;
}

export function RecurringView({
  items,
  categories,
  investmentCategories,
  accounts,
  dueCount,
  useBengaliDigits,
}: RecurringViewProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<RecurringRuleItem | null>(null);
  const [deleting, setDeleting] = React.useState<RecurringRuleItem | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = items.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleApplyAll = () => {
    startTransition(async () => {
      const res = await applyAllDueRecurringAction();
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "সম্পন্ন হয়েছে");
    });
  };

  const handleApplyOne = (id: string) => {
    startTransition(async () => {
      const res = await applyRecurringRuleAction(id);
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "এন্ট্রি যোগ হয়েছে");
    });
  };

  const handleToggle = (id: string, active: boolean) => {
    startTransition(async () => {
      const res = await toggleRecurringRuleAction(id, active);
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "হালনাগাদ হয়েছে");
    });
  };

  const handleDelete = () => {
    if (!deleting) return;
    startTransition(async () => {
      const res = await deleteRecurringRuleAction(deleting.id);
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "মুছে ফেলা হয়েছে");
      setDeleting(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            পুনরাবৃত্ত লেনদেন ও বিনিয়োগ
          </h2>
          <p className="text-sm text-muted-foreground">
            বেতন, বাসা ভাড়া, বিল বা মাসিক ডিপিএস একবার সেট করে রাখুন
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {dueCount > 0 && (
            <Button
              variant="outline"
              onClick={handleApplyAll}
              disabled={isPending}
              className="border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
            >
              <Play className="h-4 w-4" />
              <span>
                সব বকেয়া যোগ করুন ({formatDigits(dueCount, useBengaliDigits)})
              </span>
            </Button>
          )}
          <Button
            onClick={() => {
              setEditing(null);
              setDrawerOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>নতুন নিয়ম</span>
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            <Repeat className="mx-auto mb-2 h-8 w-8 opacity-40" />
            এখনো কোনো পুনরাবৃত্ত নিয়ম তৈরি করা হয়নি।
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {paged.map((r) => {
            const kindBadge =
              r.kind === "INCOME"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : r.kind === "EXPENSE"
                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  : "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300";
            return (
              <Card key={r.id} className={r.active ? "" : "opacity-65"}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{r.title}</span>
                      <Badge className={kindBadge}>
                        {RECURRING_KIND_LABELS[r.kind]}
                      </Badge>
                      {r.isAppliedThisMonth ? (
                        <Badge
                          variant="outline"
                          className="gap-1 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          চলতি মাসে যোগ হয়েছে
                        </Badge>
                      ) : r.isDueNow ? (
                        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          প্রয়োগযোগ্য
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      প্রতি মাসের{" "}
                      {formatDigits(r.dayOfMonth, useBengaliDigits)} তারিখ
                      {r.categoryName || r.investmentCategoryName
                        ? ` · ${r.categoryName ?? r.investmentCategoryName}`
                        : ""}
                      {r.accountName ? ` · ${r.accountName}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                    <span className="text-lg font-bold tabular-nums">
                      {formatBDT(r.amountMinor, useBengaliDigits)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {r.active && !r.isAppliedThisMonth && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => handleApplyOne(r.id)}
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>যোগ করুন</span>
                        </Button>
                      )}
                      <Switch
                        checked={r.active}
                        disabled={isPending}
                        onCheckedChange={(checked) => handleToggle(r.id, checked)}
                        aria-label="সক্রিয়/নিষ্ক্রিয়"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditing(r);
                          setDrawerOpen(true);
                        }}
                        aria-label="সম্পাদনা"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-rose-600 dark:text-rose-400"
                        onClick={() => setDeleting(r)}
                        aria-label="মুছে ফেলুন"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          <PaginationControls
            totalItems={items.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(n) => {
              setPageSize(n);
              setPage(1);
            }}
            useBengaliDigits={useBengaliDigits}
          />
        </div>
      )}

      <RecurringDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        categories={categories}
        investmentCategories={investmentCategories}
        accounts={accounts}
        editingRule={editing}
        useBengaliDigits={useBengaliDigits}
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>পুনরাবৃত্ত নিয়মটি মুছবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.title}&rdquo; নিয়মটি মুছে যাবে। আগে যোগ হওয়া
              কোনো লেনদেন বা বিনিয়োগ মুছে যাবে না।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isPending}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "হ্যাঁ, মুছে ফেলুন"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
