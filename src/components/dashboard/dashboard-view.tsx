"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ChartNoAxesCombined,
  CheckCircle2,
  HandCoins,
  Plus,
  ReceiptText,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useQuickAdd } from "@/components/layout/quick-add-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardSummary } from "@/lib/data";
import {
  DUE_DIRECTION_SHORT_LABELS,
  DUE_STATUS_SHORT_LABELS,
} from "@/lib/constants";
import { formatBDT, formatBDTCompact, formatDigits } from "@/lib/currency";
import {
  formatDhakaDate,
  formatDhakaDateShort,
  isOverdueInDhaka,
} from "@/lib/timezone";
import { cn } from "@/lib/utils";

interface DashboardViewProps {
  userName: string;
  todayLabel: string;
  monthLabel: string;
  useBengaliDigits: boolean;
  data: DashboardSummary;
}

export function DashboardView({
  userName,
  todayLabel,
  monthLabel,
  useBengaliDigits,
  data,
}: DashboardViewProps) {
  const {
    openTransactionDrawer,
    openDueDrawer,
    openPaymentDrawer,
    openInvestmentDrawer,
  } = useQuickAdd();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const hasChartData = data.last7DaysChart.some(
    (d) => d.incomeMinor > 0 || d.expenseMinor > 0,
  );

  return (
    <div className="min-w-0 space-y-5">
      {/* Greeting Banner */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            সালাম, {userName}
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            আজ {todayLabel} · চলতি মাস: {monthLabel}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            size="sm"
            onClick={() => openTransactionDrawer({ type: "INCOME" })}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>আয়</span>
          </Button>
          <Button
            size="sm"
            onClick={() => openTransactionDrawer({ type: "EXPENSE" })}
            className="bg-rose-600 text-white hover:bg-rose-700"
          >
            <Plus className="h-4 w-4" />
            <span>ব্যয়</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => openDueDrawer({ direction: "RECEIVABLE" })}
            className="border-sky-300 text-sky-700 hover:bg-sky-50 dark:border-sky-500/35 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20"
          >
            <HandCoins className="h-4 w-4" />
            <span>পাওনা</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => openDueDrawer({ direction: "PAYABLE" })}
            className="border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
          >
            <ReceiptText className="h-4 w-4" />
            <span>দেনা</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => openInvestmentDrawer()}
            className="col-span-2 border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-500/35 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20 sm:col-span-1"
          >
            <ChartNoAxesCombined className="h-4 w-4" />
            <span>বিনিয়োগ</span>
          </Button>
        </div>
      </div>

      {/* Budget Alert Strip */}
      {data.budgetAlerts && data.budgetAlerts.length > 0 && (
        <Link
          href="/budgets"
          prefetch={false}
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-50/80 px-4 py-3 text-sm transition-colors hover:bg-amber-100/80 dark:border-amber-500/30 dark:bg-amber-500/10 dark:hover:bg-amber-500/15"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="truncate font-medium text-amber-900 dark:text-amber-200">
              বাজেট সতর্কতা:{" "}
              {data.budgetAlerts
                .slice(0, 2)
                .map(
                  (a) =>
                    `${a.categoryName} (${formatDigits(a.percent, useBengaliDigits)}%)`
                )
                .join(", ")}
            </span>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        </Link>
      )}

      {/* 6 Core KPI Cards — 2 columns compact grid on mobile, 3 on desktop */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-3">
        {/* মোট আয় */}
        <Link href="/transactions?type=INCOME" prefetch={false} className="block">
          <Card className="h-full border-emerald-200/70 bg-gradient-to-br from-emerald-50/80 to-card transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-emerald-500/25 dark:bg-card dark:from-emerald-500/[0.08] dark:via-card dark:to-card">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300 sm:text-sm">
                  মোট আয়
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <TrendingUp className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 break-words text-base font-bold tracking-tight text-emerald-800 tabular-nums dark:text-emerald-300 sm:text-2xl">
                {formatBDT(data.totalIncomeMinor, useBengaliDigits)}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                এই মাসে: {formatBDT(data.monthIncomeMinor, useBengaliDigits)}
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* মোট ব্যয় */}
        <Link href="/transactions?type=EXPENSE" prefetch={false} className="block">
          <Card className="h-full border-rose-200/70 bg-gradient-to-br from-rose-50/80 to-card transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-rose-500/25 dark:bg-card dark:from-rose-500/[0.08] dark:via-card dark:to-card">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-rose-800 dark:text-rose-300 sm:text-sm">
                  মোট ব্যয়
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-600/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                  <TrendingDown className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 break-words text-base font-bold tracking-tight text-rose-800 tabular-nums dark:text-rose-300 sm:text-2xl">
                {formatBDT(data.totalExpenseMinor, useBengaliDigits)}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                এই মাসে: {formatBDT(data.monthExpenseMinor, useBengaliDigits)}
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* হাতে থাকা নগদ (Available Cash) */}
        <Link href="/transactions" prefetch={false} className="block">
          <Card className="h-full border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-md">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground sm:text-sm">
                  হাতে থাকা নগদ
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <Wallet className="h-4 w-4" />
                </span>
              </div>
              <div
                className={cn(
                  "mt-2 break-words text-base font-bold tracking-tight tabular-nums sm:text-2xl",
                  data.netBalanceMinor >= 0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-rose-700 dark:text-rose-400",
                )}
              >
                {formatBDT(data.netBalanceMinor, useBengaliDigits)}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                আয় − ব্যয় − বিনিয়োগ · এই মাসে:{" "}
                {formatBDT(data.monthNetMinor, useBengaliDigits, {
                  showSign: true,
                })}
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* আমি পাব (পাওনা) */}
        <Link href="/dues?direction=RECEIVABLE" prefetch={false} className="block">
          <Card className="h-full border-sky-200/70 bg-gradient-to-br from-sky-50/80 to-card transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-sky-500/25 dark:bg-card dark:from-sky-500/[0.08] dark:via-card dark:to-card">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-sky-800 dark:text-sky-300 sm:text-sm">
                  আমি পাব (পাওনা)
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-600/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                  <HandCoins className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 break-words text-base font-bold tracking-tight text-sky-800 tabular-nums dark:text-sky-300 sm:text-2xl">
                {formatBDT(data.totalReceivableRemainingMinor, useBengaliDigits)}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {data.openReceivableCount > 0
                  ? "চলমান পাওনা হিসাব"
                  : "কোনো বাকি পাওনা নেই"}
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* আমি দেব (দেনা) */}
        <Link href="/dues?direction=PAYABLE" prefetch={false} className="block">
          <Card className="h-full border-amber-200/70 bg-gradient-to-br from-amber-50/80 to-card transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-amber-500/25 dark:bg-card dark:from-amber-500/[0.08] dark:via-card dark:to-card">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-amber-800 dark:text-amber-300 sm:text-sm">
                  আমি দেব (দেনা)
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-600/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                  <ReceiptText className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-2 break-words text-base font-bold tracking-tight text-amber-800 tabular-nums dark:text-amber-300 sm:text-2xl">
                {formatBDT(data.totalPayableRemainingMinor, useBengaliDigits)}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {data.openPayableCount > 0
                  ? "চলমান দেনা হিসাব"
                  : "কোনো বাকি দেনা নেই"}
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* নিট বাকি অবস্থান */}
        <Link href="/dues" prefetch={false} className="block">
          <Card className="h-full border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-md">
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground sm:text-sm">
                  নিট বাকি অবস্থান
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
                  <Scale className="h-4 w-4" />
                </span>
              </div>
              <div
                className={cn(
                  "mt-2 break-words text-base font-bold tracking-tight tabular-nums sm:text-2xl",
                  data.netDuePositionMinor >= 0
                    ? "text-sky-700 dark:text-sky-400"
                    : "text-amber-700 dark:text-amber-400",
                )}
              >
                {formatBDT(data.netDuePositionMinor, useBengaliDigits, {
                  showSign: true,
                })}
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {data.netDuePositionMinor >= 0
                  ? "পাওনা দেনার চেয়ে বেশি"
                  : "দেনা পাওনার চেয়ে বেশি"}
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Separate Savings & Investments Banner (neither Income nor Expense) */}
      <Card className="border-violet-200/70 bg-gradient-to-r from-violet-50/80 via-card to-card dark:border-violet-500/25 dark:bg-card dark:from-violet-500/[0.08] dark:via-card dark:to-card">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-600/15 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
              <ChartNoAxesCombined className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-medium text-violet-800 dark:text-violet-300 sm:text-sm">
                মোট সঞ্চয় ও বিনিয়োগ (আয়-ব্যয় বহির্ভূত)
              </div>
              <div className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-violet-900 dark:text-violet-200 sm:text-2xl">
                {formatBDT(data.totalInvestmentMinor, useBengaliDigits)}
              </div>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                এই মাসে জমা:{" "}
                {formatBDT(data.monthInvestmentMinor, useBengaliDigits)} · মোট
                সম্পদ (নগদ + বিনিয়োগ):{" "}
                <strong className="text-foreground">
                  {formatBDT(data.totalWealthMinor, useBengaliDigits)}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => openInvestmentDrawer()}
              className="flex-1 bg-violet-600 text-white hover:bg-violet-700 sm:flex-none"
            >
              <Plus className="h-4 w-4" />
              <span>নতুন জমা</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="flex-1 sm:flex-none"
            >
              <Link href="/investments" prefetch={false}>
                <span>বিস্তারিত</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Last 7 Days Chart */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div>
            <CardTitle>গত ৭ দিনের আয় বনাম ব্যয়</CardTitle>
            <CardDescription>সময় অনুযায়ী দৈনিক তুলনা</CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-primary">
            <Link href="/reports" prefetch={false}>
              <span>বিস্তারিত</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {!hasChartData ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl bg-secondary/40 text-center px-4">
              <p className="text-sm text-muted-foreground">
                গত ৭ দিনে কোনো লেনদেন পাওয়া যায়নি।
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => openTransactionDrawer({ type: "EXPENSE" })}
              >
                প্রথম লেনদেন যোগ করুন
              </Button>
            </div>
          ) : (
            <div className="h-56 w-full sm:h-64">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.last7DaysChart}
                    margin={{ top: 8, right: 6, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) =>
                        formatBDTCompact(Number(v) * 100, useBengaliDigits)
                      }
                    />
                    <Tooltip
                      cursor={{ fill: "var(--secondary)", opacity: 0.5 }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0]
                          .payload as (typeof data.last7DaysChart)[number];
                        return (
                          <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                            <div className="mb-1 font-semibold">{label}</div>
                            <div className="flex items-center justify-between gap-4 text-emerald-700 dark:text-emerald-400">
                              <span>আয়:</span>
                              <span className="font-bold tabular-nums">
                                {formatBDT(row.incomeMinor, useBengaliDigits)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-4 text-rose-700 dark:text-rose-400">
                              <span>ব্যয়:</span>
                              <span className="font-bold tabular-nums">
                                {formatBDT(row.expenseMinor, useBengaliDigits)}
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="income"
                      name="আয়"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="expense"
                      name="ব্যয়"
                      fill="#f43f5e"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-end justify-between gap-2 px-3 pb-4 pt-6 sm:gap-4 sm:px-6">
                  {[
                    ["h-14", "h-9"],
                    ["h-24", "h-14"],
                    ["h-12", "h-20"],
                    ["h-28", "h-16"],
                    ["h-20", "h-12"],
                    ["h-32", "h-18"],
                    ["h-16", "h-10"],
                  ].map(([h1, h2], idx) => (
                    <div
                      key={idx}
                      className="flex flex-1 flex-col items-center gap-2"
                    >
                      <div className="flex items-end gap-1 sm:gap-1.5">
                        <Skeleton
                          className={`w-2.5 rounded-t-md sm:w-5 ${h1}`}
                        />
                        <Skeleton
                          className={`w-2.5 rounded-t-md sm:w-5 ${h2}`}
                        />
                      </div>
                      <Skeleton className="h-2.5 w-8 sm:w-10" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bottom 2-column Grid: Recent Transactions & Upcoming Dues */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent Transactions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>সাম্প্রতিক লেনদেন</CardTitle>
              <CardDescription>সর্বশেষ আয় ও ব্যয়ের তালিকা</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-primary">
              <Link href="/transactions" prefetch={false}>
                <span>সব দেখুন</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.recentTransactions.length === 0 ? (
              <div className="rounded-xl bg-secondary/40 p-6 text-center text-sm text-muted-foreground">
                এখনো কোনো লেনদেন যোগ করা হয়নি।
              </div>
            ) : (
              data.recentTransactions.map((tx) => {
                const isIncome = tx.type === "INCOME";
                return (
                  <button
                    key={tx.id}
                    type="button"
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
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/60 p-3 text-left transition-colors hover:bg-secondary/60 active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          isIncome
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400",
                        )}
                      >
                        {isIncome ? (
                          <ArrowDownLeft className="h-5 w-5" />
                        ) : (
                          <ArrowUpRight className="h-5 w-5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">
                          {tx.categoryName ??
                            (isIncome ? "অন্যান্য আয়" : "অন্যান্য ব্যয়")}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {tx.note ? `${tx.note} · ` : ""}
                          {formatDhakaDateShort(
                            tx.occurredAt,
                            useBengaliDigits,
                          )}
                        </div>
                      </div>
                    </div>
                    <div
                      className={cn(
                        "shrink-0 text-sm font-bold tabular-nums sm:text-base",
                        isIncome
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-rose-700 dark:text-rose-400",
                      )}
                    >
                      {isIncome ? "+" : "-"}
                      {formatBDT(tx.amountMinor, useBengaliDigits)}
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Upcoming Dues */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>চলমান বাকি ও দেনা</CardTitle>
              <CardDescription>আসন্ন পরিশোধ ও আদায়ের তালিকা</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-primary">
              <Link href="/dues" prefetch={false}>
                <span>সব দেখুন</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {data.upcomingDues.length === 0 ? (
              <div className="rounded-xl bg-secondary/40 p-6 text-center text-sm text-muted-foreground">
                অভিনন্দন! আপনার কোনো বাকি বা দেনা নেই।
              </div>
            ) : (
              data.upcomingDues.map((due) => {
                const isReceivable = due.direction === "RECEIVABLE";
                const overdue = isOverdueInDhaka(due.dueDate);
                return (
                  <div
                    key={due.id}
                    className="flex flex-col gap-2.5 rounded-xl border border-border/70 bg-background/60 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start justify-between gap-3 sm:block sm:min-w-0 sm:space-y-1">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-semibold">
                            {due.counterpartyName}
                          </span>
                          <Badge
                            variant={isReceivable ? "receivable" : "payable"}
                          >
                            {DUE_DIRECTION_SHORT_LABELS[due.direction]}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            {DUE_STATUS_SHORT_LABELS[due.status]}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          {due.dueDate ? (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1",
                                overdue &&
                                  "font-medium text-rose-600 dark:text-rose-400",
                              )}
                            >
                              <CalendarClock className="h-3.5 w-3.5" />
                              {formatDhakaDate(due.dueDate, useBengaliDigits)}
                              {overdue && " (মেয়াদোত্তীর্ণ)"}
                            </span>
                          ) : (
                            <span>তারিখ নির্ধারিত নয়</span>
                          )}
                        </div>
                      </div>
                      <div
                        className={cn(
                          "shrink-0 text-sm font-bold tabular-nums sm:hidden",
                          isReceivable
                            ? "text-sky-700 dark:text-sky-400"
                            : "text-amber-700 dark:text-amber-400",
                        )}
                      >
                        {formatBDT(due.remainingMinor, useBengaliDigits)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end sm:gap-1.5">
                      <div
                        className={cn(
                          "hidden text-base font-bold tabular-nums sm:block",
                          isReceivable
                            ? "text-sky-700 dark:text-sky-400"
                            : "text-amber-700 dark:text-amber-400",
                        )}
                      >
                        {formatBDT(due.remainingMinor, useBengaliDigits)}
                      </div>
                      <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:items-center">
                        <Button
                          size="sm"
                          className={cn(
                            "h-8 w-full px-2.5 text-xs text-white sm:w-auto",
                            isReceivable
                              ? "bg-sky-600 hover:bg-sky-700"
                              : "bg-amber-600 hover:bg-amber-700",
                          )}
                          onClick={() => openPaymentDrawer(due)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">কিস্তি / পরিশোধ</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className={cn(
                            "h-8 w-full px-2.5 text-xs sm:w-auto",
                            isReceivable
                              ? "border-sky-300 text-sky-700 hover:bg-sky-50 dark:border-sky-500/35 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20"
                              : "border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20",
                          )}
                          onClick={() => openPaymentDrawer(due, null, "ADDITION")}
                        >
                          <Plus className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {isReceivable ? "আরও পাওনা" : "আরও দেনা"}
                          </span>
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
