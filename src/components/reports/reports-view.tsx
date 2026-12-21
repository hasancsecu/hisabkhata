"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Pencil,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { deleteTransactionAction } from "@/actions/transactions";
import { useQuickAdd } from "@/components/layout/quick-add-context";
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
import type { NetWorthPoint, ReportData } from "@/lib/data";
import { REPORT_MODE_LABELS } from "@/lib/constants";
import { formatBDT, formatDigits } from "@/lib/currency";
import {
  formatDhakaDate,
  getCurrentMonthDhakaISO,
  getCurrentYearDhakaISO,
  getTodayDhakaISO,
  shiftPeriodValue,
  type ReportMode,
} from "@/lib/timezone";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { NetWorthChart } from "./net-worth-chart";
import { ReportCharts } from "./report-charts";

interface ReportsViewProps {
  data: ReportData;
  netWorthSeries?: NetWorthPoint[];
  useBengaliDigits: boolean;
}

export function ReportsView({
  data,
  netWorthSeries = [],
  useBengaliDigits,
}: ReportsViewProps) {
  const router = useRouter();
  const { openTransactionDrawer } = useQuickAdd();
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [deleteTarget, setDeleteTarget] =
    React.useState<ReportData["transactions"][number] | null>(null);
  const [isDeleting, startDelete] = React.useTransition();
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    startDelete(async () => {
      const res = await deleteTransactionAction(deleteTarget.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "মুছে ফেলা হয়েছে");
      setDeleteTarget(null);
      router.refresh();
    });
  };

  React.useEffect(() => {
    setPage(1);
  }, [data.mode, data.value, pageSize]);

  const totalPages = Math.max(
    1,
    Math.ceil(data.transactions.length / pageSize),
  );
  const safePage = Math.min(page, totalPages);
  const paginatedTransactions = React.useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return data.transactions.slice(start, start + pageSize);
  }, [data.transactions, safePage, pageSize]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const todayISO = getTodayDhakaISO();
  const currentMonthISO = getCurrentMonthDhakaISO();
  const currentYearISO = getCurrentYearDhakaISO();
  const maxPeriodValue =
    data.mode === "day"
      ? todayISO
      : data.mode === "year"
        ? currentYearISO
        : currentMonthISO;
  const isAtMaxPeriod = data.value >= maxPeriodValue;

  const navigate = (nextMode: ReportMode, nextValue: string) => {
    const modeMax =
      nextMode === "day"
        ? todayISO
        : nextMode === "year"
          ? currentYearISO
          : currentMonthISO;
    const clampedValue = nextValue > modeMax ? modeMax : nextValue;
    router.push(
      `/reports?mode=${nextMode}&value=${encodeURIComponent(clampedValue)}`,
    );
  };

  const handleModeChange = (nextMode: ReportMode) => {
    if (nextMode === data.mode) return;
    const defaultVal =
      nextMode === "day"
        ? getTodayDhakaISO()
        : nextMode === "year"
          ? getCurrentYearDhakaISO()
          : getCurrentMonthDhakaISO();
    navigate(nextMode, defaultVal);
  };

  const handleShift = (delta: number) => {
    navigate(data.mode, shiftPeriodValue(data.mode, data.value, delta));
  };

  const exportUrl = `/api/export?mode=${data.mode}&value=${encodeURIComponent(data.value)}`;
  const pdfUrl = `/reports/print?mode=${data.mode}&value=${encodeURIComponent(data.value)}`;

  return (
    <div className="space-y-4">
      {/* Header + CSV / PDF Export */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            দিন, মাস ও বছরভিত্তিক রিপোর্ট
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            (Asia/Dhaka) টাইমজোন অনুযায়ী নির্ভুল হিসাব বিশ্লেষণ
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            asChild
            variant="outline"
            className="border-primary/40 text-primary hover:bg-accent"
          >
            <a href={exportUrl} download>
              <Download className="h-4 w-4" />
              <span>CSV এক্সপোর্ট</span>
            </a>
          </Button>
          <Button asChild variant="default">
            <Link href={pdfUrl}>
              <FileText className="h-4 w-4" />
              <span>PDF এক্সপোর্ট</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Mode Switcher & Period Selector */}
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          {/* Segmented switcher: দিন / মাস / বছর */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border/70 bg-secondary/80 p-1 dark:bg-[#0d1016]">
            {(["day", "month", "year"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleModeChange(mode)}
                className={cn(
                  "min-h-[40px] rounded-lg text-sm font-semibold transition-all",
                  data.mode === mode
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {REPORT_MODE_LABELS[mode]}
              </button>
            ))}
          </div>

          {/* Period Navigation */}
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => handleShift(-1)}
              aria-label="আগের সময়কাল"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>

            <div className="flex flex-1 flex-col items-center gap-1 sm:flex-row sm:justify-center sm:gap-3">
              <span className="text-sm font-bold sm:text-base">
                {data.labelBn}
              </span>
              {data.mode === "day" && (
                <Input
                  type="date"
                  max={todayISO}
                  value={data.value}
                  onChange={(e) =>
                    e.target.value && navigate("day", e.target.value)
                  }
                  className="w-full max-w-[210px] min-h-[38px] text-xs"
                  aria-label="তারিখ নির্বাচন করুন"
                />
              )}
              {data.mode === "month" && (
                <Input
                  type="month"
                  max={currentMonthISO}
                  value={data.value}
                  onChange={(e) =>
                    e.target.value && navigate("month", e.target.value)
                  }
                  className="w-full max-w-[210px] min-h-[38px] text-xs"
                  aria-label="মাস নির্বাচন করুন"
                />
              )}
              {data.mode === "year" && (
                <Input
                  type="number"
                  min={2000}
                  max={Number(currentYearISO)}
                  value={data.value}
                  onChange={(e) => {
                    if (/^\d{4}$/.test(e.target.value)) {
                      navigate("year", e.target.value);
                    }
                  }}
                  className="max-w-[110px] min-h-[38px] text-center text-xs tabular-nums"
                  aria-label="বছর নির্বাচন করুন"
                />
              )}
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => handleShift(1)}
              disabled={isAtMaxPeriod}
              aria-label="পরের সময়কাল"
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <Card className="border-emerald-200/70 bg-gradient-to-br from-emerald-50/80 to-card dark:border-emerald-500/25 dark:bg-card dark:from-emerald-500/[0.08] dark:via-card dark:to-card">
          <CardContent className="p-3.5 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">মোট আয়</span>
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-1.5 text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400 sm:text-xl">
              {formatBDT(data.totals.incomeMinor, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>

        <Card className="border-rose-200/70 bg-gradient-to-br from-rose-50/80 to-card dark:border-rose-500/25 dark:bg-card dark:from-rose-500/[0.08] dark:via-card dark:to-card">
          <CardContent className="p-3.5 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">মোট ব্যয়</span>
              <TrendingDown className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="mt-1.5 text-lg font-bold tabular-nums text-rose-700 dark:text-rose-400 sm:text-xl">
              {formatBDT(data.totals.expenseMinor, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                হাতে থাকা নগদ
              </span>
              <Wallet className="h-4 w-4 text-primary" />
            </div>
            <div
              className={cn(
                "mt-1.5 text-lg font-bold tabular-nums sm:text-xl",
                data.totals.netMinor >= 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-rose-700 dark:text-rose-400",
              )}
            >
              {formatBDT(data.totals.netMinor, useBengaliDigits, {
                showSign: true,
              })}
            </div>
            <div className="mt-0.5 text-[10px] text-muted-foreground">
              আয় − ব্যয় − বিনিয়োগ
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-3.5 sm:p-4">
            <div className="text-xs text-muted-foreground">
              সঞ্চয় হার / এন্ট্রি
            </div>
            <div className="mt-1.5 text-lg font-bold tabular-nums sm:text-xl">
              {formatDigits(data.totals.savingsRate, useBengaliDigits)}%
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                ({formatDigits(data.totals.txCount, useBengaliDigits)}টি)
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Period Investments / Savings Highlight (outside Income & Expense) */}
      <Card className="border-indigo-200/70 bg-gradient-to-r from-indigo-50/80 via-card to-card dark:border-indigo-500/25 dark:bg-card dark:from-indigo-500/[0.08] dark:via-card dark:to-card">
        <CardContent className="flex items-center justify-between gap-3 p-3.5 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600/15 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
              <ChartNoAxesCombined className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-medium text-violet-800 dark:text-violet-300">
                এই সময়কালে সঞ্চয় ও বিনিয়োগ (আয়-ব্যয় বহির্ভূত)
              </div>
              <div className="text-xs text-muted-foreground tabular-nums">
                {formatDigits(data.totals.investmentCount, useBengaliDigits)}টি
                জমা · মোট সম্পদ (নগদ + বিনিয়োগ):{" "}
                <strong className="text-foreground">
                  {formatBDT(data.totals.totalWealthMinor, useBengaliDigits, {
                    showSign: true,
                  })}
                </strong>
              </div>
            </div>
          </div>
          <div className="shrink-0 text-base font-bold tabular-nums text-violet-800 dark:text-violet-300 sm:text-xl">
            {formatBDT(data.totals.investmentMinor, useBengaliDigits)}
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <ReportCharts data={data} useBengaliDigits={useBengaliDigits} />

      {/* Net Worth Monthly Growth Chart */}
      {netWorthSeries.length > 0 && (
        <NetWorthChart data={netWorthSeries} useBengaliDigits={useBengaliDigits} />
      )}

      {/* Period Transactions List */}
      <Card ref={listTopRef} className="scroll-mt-20">
        <CardHeader className="pb-3">
          <CardTitle>{data.labelBn} — লেনদেনের তালিকা</CardTitle>
          <CardDescription>
            মোট {formatDigits(data.transactions.length, useBengaliDigits)}টি
            লেনদেন
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.transactions.length === 0 ? (
            <div className="rounded-xl bg-secondary/40 p-8 text-center text-sm text-muted-foreground">
              এই সময়কালে কোনো লেনদেন পাওয়া যায়নি।
            </div>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="space-y-2 sm:hidden">
                {paginatedTransactions.map((tx) => {
                  const isIncome = tx.type === "INCOME";
                  return (
                    <div
                      key={tx.id}
                      className="space-y-2.5 rounded-xl border border-border/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                              isIncome
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                                : "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400",
                            )}
                          >
                            {isIncome ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold">
                              {tx.categoryName ?? "ক্যাটাগরিবিহীন"}
                            </div>
                            <div className="truncate text-xs text-muted-foreground">
                              {formatDhakaDate(tx.occurredAt, useBengaliDigits)}
                              {tx.note ? ` · ${tx.note}` : ""}
                            </div>
                          </div>
                        </div>
                        <div
                          className={cn(
                            "shrink-0 text-sm font-bold tabular-nums",
                            isIncome
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-rose-700 dark:text-rose-400",
                          )}
                        >
                          {isIncome ? "+" : "-"}
                          {formatBDT(tx.amountMinor, useBengaliDigits)}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1.5 border-t border-border/60 pt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            openTransactionDrawer({
                              transaction: {
                                id: tx.id,
                                type: tx.type,
                                amountMinor: tx.amountMinor,
                                occurredAt: tx.occurredAt,
                                note: tx.note,
                                categoryId: tx.categoryId,
                              },
                            })
                          }
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>সম্পাদনা</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                          onClick={() => setDeleteTarget(tx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>মুছুন</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-sm">
                  <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 text-left">তারিখ</th>
                      <th className="px-4 py-2.5 text-left">ধরন</th>
                      <th className="px-4 py-2.5 text-left">ক্যাটাগরি</th>
                      <th className="px-4 py-2.5 text-left">নোট</th>
                      <th className="px-4 py-2.5 text-right">পরিমাণ</th>
                      <th className="px-4 py-2.5 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {paginatedTransactions.map((tx) => {
                      const isIncome = tx.type === "INCOME";
                      return (
                        <tr key={tx.id}>
                          <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">
                            {formatDhakaDate(tx.occurredAt, useBengaliDigits)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5">
                            <Badge variant={isIncome ? "income" : "expense"}>
                              {isIncome ? "আয়" : "ব্যয়"}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 font-medium">
                            {tx.categoryName ?? "ক্যাটাগরিবিহীন"}
                          </td>
                          <td className="max-w-[240px] truncate px-4 py-2.5 text-muted-foreground">
                            {tx.note || "—"}
                          </td>
                          <td
                            className={cn(
                              "whitespace-nowrap px-4 py-2.5 text-right font-bold tabular-nums",
                              isIncome
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-rose-700 dark:text-rose-400",
                            )}
                          >
                            {isIncome ? "+" : "-"}
                            {formatBDT(tx.amountMinor, useBengaliDigits)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9"
                                aria-label="সম্পাদনা করুন"
                                onClick={() =>
                                  openTransactionDrawer({
                                    transaction: {
                                      id: tx.id,
                                      type: tx.type,
                                      amountMinor: tx.amountMinor,
                                      occurredAt: tx.occurredAt,
                                      note: tx.note,
                                      categoryId: tx.categoryId,
                                    },
                                  })
                                }
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                                aria-label="মুছে ফেলুন"
                                onClick={() => setDeleteTarget(tx)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <PaginationControls
                totalItems={data.transactions.length}
                page={safePage}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
                useBengaliDigits={useBengaliDigits}
                className="mt-4"
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Delete Transaction Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>লেনদেন মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && (
                <>
                  {deleteTarget.categoryName ?? "ক্যাটাগরিবিহীন"} —{" "}
                  <strong className="tabular-nums">
                    {formatBDT(deleteTarget.amountMinor, useBengaliDigits)}
                  </strong>{" "}
                  স্থায়ীভাবে মুছে যাবে। এই কাজটি ফিরিয়ে আনা যাবে না।
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>বাতিল</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} disabled={isDeleting}>
              {isDeleting ? "মুছে ফেলা হচ্ছে..." : "হ্যাঁ, মুছুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
