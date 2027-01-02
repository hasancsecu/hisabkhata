"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  copyCurrentMonthBudgetsToNextMonthAction,
  deleteBudgetAction,
} from "@/actions/budgets";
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
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { formatBDT, formatDigits } from "@/lib/currency";
import type { BudgetItem } from "@/lib/data";
import { BN_MONTHS } from "@/lib/timezone";
import { BudgetDrawer } from "./budget-drawer";

interface BudgetsViewProps {
  month: string;
  isCurrentMonth: boolean;
  nextMonth: string;
  copyableToNextMonthCount: number;
  items: BudgetItem[];
  expenseCategories: Array<{ id: string; name: string }>;
  summary: {
    totalLimitMinor: number;
    totalSpentMinor: number;
    warningCount: number;
    overCount: number;
  };
  useBengaliDigits: boolean;
}

export function BudgetsView({
  month,
  isCurrentMonth,
  nextMonth,
  copyableToNextMonthCount,
  items,
  expenseCategories,
  summary,
  useBengaliDigits,
}: BudgetsViewProps) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<BudgetItem | null>(null);
  const [deleting, setDeleting] = React.useState<BudgetItem | null>(null);
  const [isDeleting, startDelete] = React.useTransition();
  const [isCopying, startCopy] = React.useTransition();

  const nextMonthLabel = React.useMemo(() => {
    const [yearStr, monthStr] = nextMonth.split("-");
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1;
    const monthName = BN_MONTHS[monthIndex] ?? nextMonth;
    return `${monthName} ${formatDigits(year, useBengaliDigits)}`;
  }, [nextMonth, useBengaliDigits]);

  const handleCopyToNextMonth = () => {
    startCopy(async () => {
      const res = await copyCurrentMonthBudgetsToNextMonthAction();
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "আগামী মাসের বাজেট যোগ করা হয়েছে");
    });
  };

  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = items.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleDelete = () => {
    if (!deleting) return;
    startDelete(async () => {
      const res = await deleteBudgetAction(deleting.id);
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
            মাসিক বাজেট
          </h2>
          <p className="text-sm text-muted-foreground">
            ক্যাটাগরি অনুযায়ী মাসিক খরচের সীমা ও ওভার-স্পেন্ডিং সতর্কবার্তা
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="month"
            className="min-w-0 flex-1 sm:w-56 sm:flex-none"
            value={month}
            onChange={(e) => {
              const next = e.target.value;
              if (next) router.push(`/budgets?month=${next}`);
            }}
          />
          <Button
            className="shrink-0"
            onClick={() => {
              setEditing(null);
              setDrawerOpen(true);
            }}
            disabled={expenseCategories.length === 0}
          >
            <Plus className="h-4 w-4" />
            <span>নতুন বাজেট</span>
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-xs text-muted-foreground">মোট বাজেট</p>
            <p className="mt-1 text-lg font-bold tabular-nums">
              {formatBDT(summary.totalLimitMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-xs text-muted-foreground">মোট খরচ</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {formatBDT(summary.totalSpentMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-xs text-muted-foreground">সতর্কতা (৮০%+)</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {formatDigits(summary.warningCount, useBengaliDigits)}টি
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <p className="text-xs text-muted-foreground">অতিক্রম (১০০%+)</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-rose-600 dark:text-rose-400">
              {formatDigits(summary.overCount, useBengaliDigits)}টি
            </p>
          </CardContent>
        </Card>
      </div>

      {isCurrentMonth && copyableToNextMonthCount > 0 && (
        <Card className="border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">
                আগামী মাসে ({nextMonthLabel}) এই বাজেট যোগ করুন
              </p>
              <p className="text-xs text-muted-foreground">
                চলতি মাসের{" "}
                {formatDigits(copyableToNextMonthCount, useBengaliDigits)}টি
                বাজেট একই সীমাসহ আগামী মাসের জন্য প্রযোজ্য হবে।
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyToNextMonth}
              disabled={isCopying}
              className="shrink-0 border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
            >
              {isCopying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CalendarPlus className="h-4 w-4" />
              )}
              <span>পরবর্তী মাসে যোগ করুন</span>
            </Button>
          </CardContent>
        </Card>
      )}

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-8 sm:p-10 text-center text-sm text-muted-foreground">
            এই মাসে এখনো কোনো বাজেট সেট করা হয়নি। &ldquo;নতুন বাজেট&rdquo;
            বাটনে ক্লিক করে ব্যয়ের সীমা নির্ধারণ করুন।
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {paged.map((b) => {
            const barWidth = Math.min(100, b.percent);
            const barColor =
              b.status === "OVER"
                ? "bg-rose-500"
                : b.status === "WARNING"
                  ? "bg-amber-500"
                  : "bg-emerald-500";
            return (
              <Card key={b.id}>
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{b.categoryName}</span>
                      {b.status === "OVER" && (
                        <Badge className="gap-1 bg-rose-500/15 text-rose-700 dark:text-rose-300">
                          <AlertTriangle className="h-3 w-3" />
                          সীমা অতিক্রম
                        </Badge>
                      )}
                      {b.status === "WARNING" && (
                        <Badge className="gap-1 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="h-3 w-3" />
                          সতর্কতা
                        </Badge>
                      )}
                      {b.status === "OK" && (
                        <Badge className="gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          স্বাভাবিক
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="mr-2 text-sm font-bold tabular-nums">
                        {formatDigits(b.percent, useBengaliDigits)}%
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditing(b);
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
                        onClick={() => setDeleting(b)}
                        aria-label="মুছে ফেলুন"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      খরচ:{" "}
                      <strong className="tabular-nums text-foreground">
                        {formatBDT(b.spentMinor, useBengaliDigits)}
                      </strong>{" "}
                      / বাজেট:{" "}
                      <strong className="tabular-nums text-foreground">
                        {formatBDT(b.limitMinor, useBengaliDigits)}
                      </strong>
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        b.remainingMinor < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {b.remainingMinor < 0
                        ? `অতিরিক্ত ${formatBDT(Math.abs(b.remainingMinor), useBengaliDigits)}`
                        : `বাকি ${formatBDT(b.remainingMinor, useBengaliDigits)}`}
                    </span>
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

      <BudgetDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        month={month}
        categories={expenseCategories}
        editingBudget={editing}
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>বাজেটটি মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.categoryName}&rdquo; ক্যাটাগরির এই মাসের বাজেট
              মুছে যাবে। কোনো লেনদেন মুছে যাবে না।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isDeleting ? (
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
