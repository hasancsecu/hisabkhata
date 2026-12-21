"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ReportData } from "@/lib/data";
import { CATEGORY_FIXED_COLORS } from "@/lib/constants";
import { formatBDT, formatBDTCompact, formatDigits } from "@/lib/currency";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface ReportChartsProps {
  data: ReportData;
  useBengaliDigits: boolean;
}

export function ReportCharts({ data, useBengaliDigits }: ReportChartsProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const hasSeriesData = data.series.some(
    (s) => s.incomeMinor > 0 || s.expenseMinor > 0,
  );
  const [pieType, setPieType] = React.useState<"EXPENSE" | "INCOME">("EXPENSE");
  const activeCategories =
    pieType === "EXPENSE" ? data.expenseCategories : data.incomeCategories;

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      {/* Income vs Expense Bar Chart */}
      <Card className="lg:col-span-3">
        <CardHeader className="pb-2">
          <CardTitle>আয় বনাম ব্যয় তুলনা</CardTitle>
          <CardDescription>{data.labelBn}</CardDescription>
        </CardHeader>
        <CardContent>
          {!hasSeriesData ? (
            <div className="flex h-60 items-center justify-center rounded-xl bg-secondary/40 text-sm text-muted-foreground">
              এই সময়কালে কোনো লেনদেন পাওয়া যায়নি
            </div>
          ) : (
            <div className="h-64 w-full sm:h-72">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.series}
                    margin={{ top: 10, right: 6, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border)"
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      interval={data.mode === "month" ? 2 : 0}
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
                          .payload as ReportData["series"][number];
                        const diff = row.incomeMinor - row.expenseMinor;
                        return (
                          <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                            <div className="mb-1 font-semibold">
                              {data.mode === "month" ? `${label} তারিখ` : label}
                            </div>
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
                            <div className="mt-1 flex items-center justify-between gap-4 border-t border-border pt-1">
                              <span>নিট:</span>
                              <span className="font-bold tabular-nums">
                                {formatBDT(diff, useBengaliDigits, {
                                  showSign: true,
                                })}
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 12, paddingTop: 6 }}
                      formatter={(value) =>
                        value === "income" ? "আয়" : "ব্যয়"
                      }
                    />
                    <Bar
                      dataKey="income"
                      name="income"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={22}
                    />
                    <Bar
                      dataKey="expense"
                      name="expense"
                      fill="#f43f5e"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={22}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-end justify-between gap-2 px-3 pb-6 pt-8 sm:gap-3 sm:px-6">
                  {[
                    "h-20",
                    "h-32",
                    "h-14",
                    "h-28",
                    "h-36",
                    "h-18",
                    "h-24",
                    "h-12",
                  ].map((h, i) => (
                    <Skeleton
                      key={i}
                      className={`w-full max-w-[26px] rounded-t-md ${h}`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Category Breakdown Pie Chart */}
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2 gap-2">
          <div>
            <CardTitle>ক্যাটাগরি বিভাজন</CardTitle>
            <CardDescription>
              {pieType === "EXPENSE"
                ? "কোথায় কত ব্যয় হয়েছে"
                : "কোথা থেকে কত আয় হয়েছে"}
            </CardDescription>
          </div>
          <div className="inline-flex rounded-lg bg-secondary p-0.5 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setPieType("EXPENSE")}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                pieType === "EXPENSE"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              }`}
            >
              ব্যয়
            </button>
            <button
              type="button"
              onClick={() => setPieType("INCOME")}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                pieType === "INCOME"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              }`}
            >
              আয়
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {activeCategories.length === 0 ? (
            <div className="flex h-60 items-center justify-center rounded-xl bg-secondary/40 text-sm text-muted-foreground">
              {pieType === "EXPENSE"
                ? "এই সময়ে কোনো ব্যয় নেই"
                : "এই সময়ে কোনো আয় নেই"}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-48 w-full">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activeCategories}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="52%"
                        outerRadius="85%"
                        paddingAngle={2}
                      >
                        {activeCategories.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={
                              pieType === "INCOME"
                                ? CATEGORY_FIXED_COLORS.INCOME
                                : CATEGORY_FIXED_COLORS.EXPENSE
                            }
                            fillOpacity={Math.max(0.28, 1 - idx * 0.14)}
                            stroke="var(--card)"
                            strokeWidth={2}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const item = payload[0]
                            .payload as ReportData["expenseCategories"][number];
                          return (
                            <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                              <div className="font-semibold">{item.name}</div>
                              <div className="mt-0.5 font-bold tabular-nums">
                                {formatBDT(item.amountMinor, useBengaliDigits)}{" "}
                                ({formatDigits(item.percent, useBengaliDigits)}
                                %)
                              </div>
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <div className="relative flex h-40 w-40 items-center justify-center">
                      <Skeleton className="h-40 w-40 rounded-full" />
                      <div className="absolute h-20 w-20 rounded-full bg-card" />
                    </div>
                  </div>
                )}
              </div>

              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {activeCategories.map((cat, idx) => (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            pieType === "INCOME"
                              ? CATEGORY_FIXED_COLORS.INCOME
                              : CATEGORY_FIXED_COLORS.EXPENSE,
                          opacity: Math.max(0.28, 1 - idx * 0.14),
                        }}
                      />
                      <span className="truncate">{cat.name}</span>
                    </div>
                    <div className="shrink-0 font-semibold tabular-nums">
                      {formatBDT(cat.amountMinor, useBengaliDigits)}{" "}
                      <span className="text-muted-foreground font-normal">
                        ({formatDigits(cat.percent, useBengaliDigits)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
