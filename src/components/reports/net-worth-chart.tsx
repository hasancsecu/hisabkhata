"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBDT, formatDigits } from "@/lib/currency";
import type { NetWorthPoint } from "@/lib/data";

interface NetWorthChartProps {
  data: NetWorthPoint[];
  useBengaliDigits: boolean;
}

export function NetWorthChart({ data, useBengaliDigits }: NetWorthChartProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const latest = data[data.length - 1];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-1 pb-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">নিট সম্পদের মাসিক গ্রোথ</CardTitle>
          <p className="text-xs text-muted-foreground">
            নগদ + বিনিয়োগ + পাওনা − দেনা (সর্বশেষ ১২ মাস)
          </p>
        </div>
        {latest && (
          <p className="text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatBDT(latest.netWorthMinor, useBengaliDigits)}
          </p>
        )}
      </CardHeader>
      <CardContent className="pt-2">
        {!mounted ? (
          <Skeleton className="h-[240px] w-full rounded-xl" />
        ) : (
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="netWorthGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => formatDigits(Math.round(v), useBengaliDigits)}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as NetWorthPoint;
                    return (
                      <div className="rounded-xl border border-border bg-card p-3 text-xs shadow-lg">
                        <p className="font-semibold">{p.label}</p>
                        <p className="mt-1 font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          নিট সম্পদ: {formatBDT(p.netWorthMinor, useBengaliDigits)}
                        </p>
                        <p className="text-muted-foreground tabular-nums">
                          নগদ: {formatBDT(p.cashMinor, useBengaliDigits)}
                        </p>
                        <p className="text-indigo-600 dark:text-indigo-400 tabular-nums">
                          বিনিয়োগ: {formatBDT(p.investmentMinor, useBengaliDigits)}
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="netWorth"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#netWorthGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
