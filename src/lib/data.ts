import { cache } from "react";
import { unstable_cache } from "next/cache";
import type {
  DueDirection,
  DueStatus,
  RecurringKind,
  TransactionType,
} from "@prisma/client";
import { CACHE_TAGS } from "./cache";
import { formatDigits } from "./currency";
import { prisma } from "./prisma";
import {
  BN_MONTHS_SHORT,
  getCurrentMonthDhakaISO,
  getDaysInMonth,
  getDhakaDateParts,
  getDhakaPeriodRange,
  shiftPeriodValue,
  type ReportMode,
} from "./timezone";

export const getUserCategories = cache(async (userId: string) => {
  return unstable_cache(
    async () =>
      prisma.category.findMany({
        where: { userId },
        orderBy: [{ type: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          type: true,
          color: true,
        },
      }),
    ["user-categories", userId],
    {
      revalidate: 3600,
      tags: [CACHE_TAGS.categories(userId)],
    }
  )();
});

export const getUserInvestmentCategories = cache(async (userId: string) => {
  return unstable_cache(
    async () =>
      prisma.investmentCategory.findMany({
        where: { userId },
        orderBy: [{ name: "asc" }],
        select: {
          id: true,
          name: true,
          color: true,
        },
      }),
    ["user-investment-categories", userId],
    {
      revalidate: 3600,
      tags: [CACHE_TAGS.investmentCategories(userId)],
    }
  )();
});

export interface DashboardSummary {
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  netBalanceMinor: number; // available cash = income - expense - investment
  monthIncomeMinor: number;
  monthExpenseMinor: number;
  monthNetMinor: number; // month available cash = income - expense - investment
  totalWealthMinor: number; // available cash + total investment (= income - expense)
  totalPayableRemainingMinor: number;
  totalReceivableRemainingMinor: number;
  netDuePositionMinor: number; // receivable - payable
  openPayableCount: number;
  openReceivableCount: number;
  totalInvestmentMinor: number;
  monthInvestmentMinor: number;
  investmentCount: number;
  recentTransactions: Array<{
    id: string;
    type: TransactionType;
    amountMinor: number;
    occurredAt: string;
    note: string;
    categoryId: string | null;
    categoryName: string | null;
    categoryColor: string | null;
  }>;
  upcomingDues: Array<{
    id: string;
    counterpartyName: string;
    direction: DueDirection;
    principalMinor: number;
    settledMinor: number;
    remainingMinor: number;
    dueDate: string | null;
    status: DueStatus;
  }>;
  last7DaysChart: Array<{
    label: string;
    isoDate: string;
    income: number; // in taka for chart readability
    expense: number;
    incomeMinor: number;
    expenseMinor: number;
  }>;
  budgetAlerts: Array<{
    id: string;
    categoryName: string;
    percent: number;
    status: "WARNING" | "OVER";
    spentMinor: number;
    limitMinor: number;
  }>;
}

interface DashboardAggregateRow {
  txTotals: {
    totalIncomeMinor: number;
    totalExpenseMinor: number;
    monthIncomeMinor: number;
    monthExpenseMinor: number;
  } | null;
  invTotals: {
    totalInvestmentMinor: number;
    investmentCount: number;
    monthInvestmentMinor: number;
  } | null;
  last7: Array<{
    isoDate: string;
    type: TransactionType;
    totalMinor: number;
  }> | null;
  catSpent: Array<{
    categoryId: string;
    spentMinor: number;
  }> | null;
}

export async function getDashboardData(
  userId: string,
  useBengaliDigits = true
): Promise<DashboardSummary> {
  const todayParts = getDhakaDateParts(new Date());

  return unstable_cache(
    async (): Promise<DashboardSummary> => {
      const currentMonthRange = getDhakaPeriodRange(
        "month",
        todayParts.isoMonth,
        useBengaliDigits
      );
      const todayRange = getDhakaPeriodRange(
        "day",
        todayParts.isoDate,
        useBengaliDigits
      );
      const sevenDaysStartUtc = new Date(
        todayRange.startUtc.getTime() - 6 * 24 * 60 * 60 * 1000
      );

      const [aggRows, dueRecords, recentTx, currentBudgets, categories] =
        await Promise.all([
          prisma.$queryRaw<DashboardAggregateRow[]>`
            WITH tx_totals AS (
              SELECT
                COALESCE(SUM("amountMinor") FILTER (WHERE "type" = 'INCOME'), 0)::bigint AS "totalIncomeMinor",
                COALESCE(SUM("amountMinor") FILTER (WHERE "type" = 'EXPENSE'), 0)::bigint AS "totalExpenseMinor",
                COALESCE(SUM("amountMinor") FILTER (WHERE "type" = 'INCOME' AND "occurredAt" >= ${currentMonthRange.startUtc} AND "occurredAt" < ${currentMonthRange.endUtc}), 0)::bigint AS "monthIncomeMinor",
                COALESCE(SUM("amountMinor") FILTER (WHERE "type" = 'EXPENSE' AND "occurredAt" >= ${currentMonthRange.startUtc} AND "occurredAt" < ${currentMonthRange.endUtc}), 0)::bigint AS "monthExpenseMinor"
              FROM "Transaction"
              WHERE "userId" = ${userId}
            ),
            inv_totals AS (
              SELECT
                COALESCE(SUM("amountMinor"), 0)::bigint AS "totalInvestmentMinor",
                COUNT(*)::int AS "investmentCount",
                COALESCE(SUM("amountMinor") FILTER (WHERE "investedAt" >= ${currentMonthRange.startUtc} AND "investedAt" < ${currentMonthRange.endUtc}), 0)::bigint AS "monthInvestmentMinor"
              FROM "Investment"
              WHERE "userId" = ${userId}
            ),
            last7 AS (
              SELECT
                to_char(("occurredAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Dhaka'), 'YYYY-MM-DD') AS "isoDate",
                "type"::text AS "type",
                COALESCE(SUM("amountMinor"), 0)::bigint AS "totalMinor"
              FROM "Transaction"
              WHERE "userId" = ${userId}
                AND "occurredAt" >= ${sevenDaysStartUtc}
                AND "occurredAt" < ${todayRange.endUtc}
              GROUP BY 1, 2
            ),
            cat_spent AS (
              SELECT
                "categoryId",
                COALESCE(SUM("amountMinor"), 0)::bigint AS "spentMinor"
              FROM "Transaction"
              WHERE "userId" = ${userId}
                AND "type" = 'EXPENSE'
                AND "occurredAt" >= ${currentMonthRange.startUtc}
                AND "occurredAt" < ${currentMonthRange.endUtc}
                AND "categoryId" IS NOT NULL
              GROUP BY "categoryId"
            )
            SELECT
              (SELECT row_to_json(tx_totals) FROM tx_totals) AS "txTotals",
              (SELECT row_to_json(inv_totals) FROM inv_totals) AS "invTotals",
              COALESCE((SELECT json_agg(last7) FROM last7), '[]'::json) AS "last7",
              COALESCE((SELECT json_agg(cat_spent) FROM cat_spent), '[]'::json) AS "catSpent"
          `,
          prisma.dueRecord.findMany({
            where: { userId, status: { not: "SETTLED" } },
            orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
            select: {
              id: true,
              counterpartyName: true,
              direction: true,
              principalMinor: true,
              settledMinor: true,
              dueDate: true,
              status: true,
            },
          }),
          prisma.transaction.findMany({
            where: { userId },
            orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
            take: 6,
            select: {
              id: true,
              type: true,
              amountMinor: true,
              occurredAt: true,
              note: true,
              categoryId: true,
            },
          }),
          prisma.budget.findMany({
            where: { userId, month: currentMonthRange.value },
            select: {
              id: true,
              categoryId: true,
              limitMinor: true,
            },
          }),
          getUserCategories(userId),
        ]);

      const agg = aggRows[0];
      const categoryMap = new Map(categories.map((c) => [c.id, c]));

      const totalIncomeMinor = Number(agg?.txTotals?.totalIncomeMinor ?? 0);
      const totalExpenseMinor = Number(agg?.txTotals?.totalExpenseMinor ?? 0);
      const monthIncomeMinor = Number(agg?.txTotals?.monthIncomeMinor ?? 0);
      const monthExpenseMinor = Number(agg?.txTotals?.monthExpenseMinor ?? 0);

      let totalPayableRemainingMinor = 0;
      let totalReceivableRemainingMinor = 0;
      let openPayableCount = 0;
      let openReceivableCount = 0;

      for (const d of dueRecords) {
        const remaining = Math.max(0, d.principalMinor - d.settledMinor);
        if (d.direction === "PAYABLE") {
          totalPayableRemainingMinor += remaining;
          openPayableCount += 1;
        } else {
          totalReceivableRemainingMinor += remaining;
          openReceivableCount += 1;
        }
      }

      // Bucket last 7 days in Dhaka timezone
      const buckets = new Map<
        string,
        { incomeMinor: number; expenseMinor: number; label: string }
      >();
      for (let i = 0; i < 7; i++) {
        const dayStart = new Date(
          sevenDaysStartUtc.getTime() + i * 24 * 60 * 60 * 1000
        );
        const parts = getDhakaDateParts(dayStart);
        buckets.set(parts.isoDate, {
          incomeMinor: 0,
          expenseMinor: 0,
          label: `${formatDigits(parts.day, useBengaliDigits)} ${BN_MONTHS_SHORT[parts.month - 1]}`,
        });
      }

      for (const row of agg?.last7 ?? []) {
        const bucket = buckets.get(row.isoDate);
        if (!bucket) continue;
        const val = Number(row.totalMinor ?? 0);
        if (row.type === "INCOME") bucket.incomeMinor += val;
        else bucket.expenseMinor += val;
      }

      const last7DaysChart = Array.from(buckets.entries()).map(([isoDate, b]) => ({
        isoDate,
        label: b.label,
        income: b.incomeMinor / 100,
        expense: b.expenseMinor / 100,
        incomeMinor: b.incomeMinor,
        expenseMinor: b.expenseMinor,
      }));

      const totalInvestmentMinor = Number(
        agg?.invTotals?.totalInvestmentMinor ?? 0
      );
      const monthInvestmentMinor = Number(
        agg?.invTotals?.monthInvestmentMinor ?? 0
      );
      const investmentCount = Number(agg?.invTotals?.investmentCount ?? 0);
      const availableCashMinor =
        totalIncomeMinor - totalExpenseMinor - totalInvestmentMinor;
      const monthAvailableCashMinor =
        monthIncomeMinor - monthExpenseMinor - monthInvestmentMinor;
      const totalWealthMinor = totalIncomeMinor - totalExpenseMinor;

      const spentByCat = new Map<string, number>();
      for (const row of agg?.catSpent ?? []) {
        if (row.categoryId) {
          spentByCat.set(row.categoryId, Number(row.spentMinor ?? 0));
        }
      }

      const budgetAlerts = currentBudgets
        .map((b) => {
          const spentMinor = spentByCat.get(b.categoryId) ?? 0;
          const percent =
            b.limitMinor > 0 ? Math.round((spentMinor / b.limitMinor) * 100) : 0;
          return {
            id: b.id,
            categoryName: categoryMap.get(b.categoryId)?.name ?? "ক্যাটাগরি",
            percent,
            status: (percent >= 100 ? "OVER" : "WARNING") as "WARNING" | "OVER",
            spentMinor,
            limitMinor: b.limitMinor,
          };
        })
        .filter((b) => b.percent >= 80)
        .sort((a, b) => b.percent - a.percent);

      return {
        totalIncomeMinor,
        totalExpenseMinor,
        netBalanceMinor: availableCashMinor,
        monthIncomeMinor,
        monthExpenseMinor,
        monthNetMinor: monthAvailableCashMinor,
        totalWealthMinor,
        totalPayableRemainingMinor,
        totalReceivableRemainingMinor,
        netDuePositionMinor:
          totalReceivableRemainingMinor - totalPayableRemainingMinor,
        openPayableCount,
        openReceivableCount,
        totalInvestmentMinor,
        monthInvestmentMinor,
        investmentCount,
        recentTransactions: recentTx.map((t) => {
          const cat = t.categoryId ? categoryMap.get(t.categoryId) : undefined;
          return {
            id: t.id,
            type: t.type,
            amountMinor: t.amountMinor,
            occurredAt: t.occurredAt.toISOString(),
            note: t.note,
            categoryId: t.categoryId,
            categoryName: cat?.name ?? null,
            categoryColor: cat?.color ?? null,
          };
        }),
        upcomingDues: dueRecords.slice(0, 5).map((d) => ({
          id: d.id,
          counterpartyName: d.counterpartyName,
          direction: d.direction,
          principalMinor: d.principalMinor,
          settledMinor: d.settledMinor,
          remainingMinor: Math.max(0, d.principalMinor - d.settledMinor),
          dueDate: d.dueDate ? d.dueDate.toISOString() : null,
          status: d.status,
        })),
        last7DaysChart,
        budgetAlerts,
      };
    },
    ["dashboard", userId, todayParts.isoDate, String(useBengaliDigits)],
    {
      revalidate: 900,
      tags: [
        CACHE_TAGS.transactions(userId),
        CACHE_TAGS.dues(userId),
        CACHE_TAGS.investments(userId),
        CACHE_TAGS.budgets(userId),
        CACHE_TAGS.categories(userId),
      ],
    }
  )();
}

export interface TransactionListFilters {
  type?: TransactionType | "ALL";
  categoryId?: string;
  month?: string; // YYYY-MM or "ALL"
  q?: string;
}

export async function getTransactionsList(
  userId: string,
  filters: TransactionListFilters = {}
) {
  const typeKey = filters.type ?? "ALL";
  const categoryKey = filters.categoryId ?? "ALL";
  const monthKey = filters.month ?? "ALL";
  const qKey = filters.q?.trim() ?? "";

  return unstable_cache(
    async () => {
      const where: Record<string, unknown> = { userId };

      if (typeKey !== "ALL") {
        where.type = typeKey;
      }

      if (categoryKey !== "ALL") {
        where.categoryId = categoryKey;
      }

      if (monthKey !== "ALL" && /^\d{4}-\d{2}$/.test(monthKey)) {
        const range = getDhakaPeriodRange("month", monthKey);
        where.occurredAt = {
          gte: range.startUtc,
          lt: range.endUtc,
        };
      }

      if (qKey.length > 0) {
        where.OR = [
          { note: { contains: qKey, mode: "insensitive" } },
          { category: { name: { contains: qKey, mode: "insensitive" } } },
        ];
      }

      const [rows, categories] = await Promise.all([
        prisma.transaction.findMany({
          where,
          orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
          select: {
            id: true,
            type: true,
            amountMinor: true,
            occurredAt: true,
            note: true,
            categoryId: true,
          },
          take: 2000,
        }),
        getUserCategories(userId),
      ]);

      const categoryMap = new Map(categories.map((c) => [c.id, c]));

      let incomeMinor = 0;
      let expenseMinor = 0;
      for (const r of rows) {
        if (r.type === "INCOME") incomeMinor += r.amountMinor;
        else expenseMinor += r.amountMinor;
      }

      return {
        items: rows.map((r) => {
          const cat = r.categoryId ? categoryMap.get(r.categoryId) : undefined;
          return {
            id: r.id,
            type: r.type,
            amountMinor: r.amountMinor,
            occurredAt: r.occurredAt.toISOString(),
            note: r.note,
            categoryId: r.categoryId,
            categoryName: cat?.name ?? null,
            categoryColor: cat?.color ?? null,
          };
        }),
        summary: {
          incomeMinor,
          expenseMinor,
          netMinor: incomeMinor - expenseMinor,
          count: rows.length,
        },
      };
    },
    ["transactions-list", userId, typeKey, categoryKey, monthKey, qKey],
    {
      revalidate: 900,
      tags: [CACHE_TAGS.transactions(userId), CACHE_TAGS.categories(userId)],
    }
  )();
}

export async function getDuesList(userId: string) {
  return unstable_cache(
    async () => {
      const rows = await prisma.dueRecord.findMany({
        where: { userId },
        orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
        include: {
          payments: {
            orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
            select: {
              id: true,
              entryType: true,
              amountMinor: true,
              paidAt: true,
              note: true,
            },
          },
        },
      });

      let receivablePrincipal = 0;
      let receivableRemaining = 0;
      let payablePrincipal = 0;
      let payableRemaining = 0;

      const items = rows.map((d) => {
        const remainingMinor = Math.max(0, d.principalMinor - d.settledMinor);
        if (d.direction === "RECEIVABLE") {
          receivablePrincipal += d.principalMinor;
          receivableRemaining += remainingMinor;
        } else {
          payablePrincipal += d.principalMinor;
          payableRemaining += remainingMinor;
        }
        return {
          id: d.id,
          counterpartyName: d.counterpartyName,
          counterpartyPhone: d.counterpartyPhone,
          direction: d.direction,
          principalMinor: d.principalMinor,
          settledMinor: d.settledMinor,
          remainingMinor,
          dueDate: d.dueDate ? d.dueDate.toISOString() : null,
          status: d.status,
          note: d.note,
          createdAt: d.createdAt.toISOString(),
          payments: d.payments.map((p) => ({
            id: p.id,
            entryType: p.entryType,
            amountMinor: p.amountMinor,
            paidAt: p.paidAt.toISOString(),
            note: p.note,
          })),
        };
      });

      return {
        items,
        summary: {
          receivablePrincipal,
          receivableRemaining,
          payablePrincipal,
          payableRemaining,
          netPositionMinor: receivableRemaining - payableRemaining,
        },
      };
    },
    ["dues-list", userId],
    {
      revalidate: 900,
      tags: [CACHE_TAGS.dues(userId)],
    }
  )();
}

export interface ReportData {
  mode: ReportMode;
  value: string;
  labelBn: string;
  totals: {
    incomeMinor: number;
    expenseMinor: number;
    netMinor: number; // available cash = income - expense - investment
    totalWealthMinor: number; // available cash + investment (= income - expense)
    txCount: number;
    savingsRate: number;
    investmentMinor: number;
    investmentCount: number;
  };
  series: Array<{
    key: string;
    label: string;
    income: number;
    expense: number;
    incomeMinor: number;
    expenseMinor: number;
  }>;
  expenseCategories: Array<{
    name: string;
    color: string;
    amountMinor: number;
    value: number;
    percent: number;
  }>;
  incomeCategories: Array<{
    name: string;
    color: string;
    amountMinor: number;
    value: number;
    percent: number;
  }>;
  transactions: Array<{
    id: string;
    categoryId: string | null;
    type: TransactionType;
    amountMinor: number;
    occurredAt: string;
    note: string;
    categoryName: string | null;
    categoryColor: string | null;
  }>;
}

export async function getReportData(
  userId: string,
  mode: ReportMode,
  rawValue: string | null | undefined,
  useBengaliDigits = true
): Promise<ReportData> {
  const range = getDhakaPeriodRange(mode, rawValue, useBengaliDigits);

  return unstable_cache(
    async (): Promise<ReportData> => {
      const [transactions, investAgg, categories] = await Promise.all([
        prisma.transaction.findMany({
          where: {
            userId,
            occurredAt: {
              gte: range.startUtc,
              lt: range.endUtc,
            },
          },
          orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
          select: {
            id: true,
            categoryId: true,
            type: true,
            amountMinor: true,
            occurredAt: true,
            note: true,
          },
        }),
        prisma.investment.aggregate({
          where: {
            userId,
            investedAt: {
              gte: range.startUtc,
              lt: range.endUtc,
            },
          },
          _sum: { amountMinor: true },
          _count: { id: true },
        }),
        getUserCategories(userId),
      ]);

      const categoryMap = new Map(categories.map((c) => [c.id, c]));

      let incomeMinor = 0;
      let expenseMinor = 0;

      const expenseCatMap = new Map<
        string,
        { name: string; color: string; amountMinor: number }
      >();
      const incomeCatMap = new Map<
        string,
        { name: string; color: string; amountMinor: number }
      >();

      for (const tx of transactions) {
        const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
        const catName = cat?.name ?? "ক্যাটাগরিবিহীন";
        const catColor =
          cat?.color ?? (tx.type === "INCOME" ? "#10b981" : "#f43f5e");

        if (tx.type === "INCOME") {
          incomeMinor += tx.amountMinor;
          const existing = incomeCatMap.get(catName);
          if (existing) existing.amountMinor += tx.amountMinor;
          else
            incomeCatMap.set(catName, {
              name: catName,
              color: catColor,
              amountMinor: tx.amountMinor,
            });
        } else {
          expenseMinor += tx.amountMinor;
          const existing = expenseCatMap.get(catName);
          if (existing) existing.amountMinor += tx.amountMinor;
          else
            expenseCatMap.set(catName, {
              name: catName,
              color: catColor,
              amountMinor: tx.amountMinor,
            });
        }
      }

      // Time-series buckets based on mode
      const seriesBuckets = new Map<
        string,
        { label: string; incomeMinor: number; expenseMinor: number }
      >();

      if (mode === "day") {
        // 4-hour segments across the Dhaka day
        const slots = [
          { key: "0", label: "রাত (১২-৪)" },
          { key: "4", label: "ভোর (৪-৮)" },
          { key: "8", label: "সকাল (৮-১২)" },
          { key: "12", label: "দুপুর (১২-৪)" },
          { key: "16", label: "বিকাল (৪-৮)" },
          { key: "20", label: "রাত (৮-১২)" },
        ];
        for (const s of slots) {
          seriesBuckets.set(s.key, {
            label: s.label,
            incomeMinor: 0,
            expenseMinor: 0,
          });
        }
        for (const tx of transactions) {
          const hour = getDhakaDateParts(tx.occurredAt).hour;
          const slotKey = String(Math.floor(hour / 4) * 4);
          const b = seriesBuckets.get(slotKey);
          if (!b) continue;
          if (tx.type === "INCOME") b.incomeMinor += tx.amountMinor;
          else b.expenseMinor += tx.amountMinor;
        }
      } else if (mode === "month") {
        const days = getDaysInMonth(range.year, range.month);
        for (let d = 1; d <= days; d++) {
          const key = String(d);
          seriesBuckets.set(key, {
            label: formatDigits(d, useBengaliDigits),
            incomeMinor: 0,
            expenseMinor: 0,
          });
        }
        for (const tx of transactions) {
          const dayKey = String(getDhakaDateParts(tx.occurredAt).day);
          const b = seriesBuckets.get(dayKey);
          if (!b) continue;
          if (tx.type === "INCOME") b.incomeMinor += tx.amountMinor;
          else b.expenseMinor += tx.amountMinor;
        }
      } else {
        for (let m = 1; m <= 12; m++) {
          const key = String(m);
          seriesBuckets.set(key, {
            label: BN_MONTHS_SHORT[m - 1],
            incomeMinor: 0,
            expenseMinor: 0,
          });
        }
        for (const tx of transactions) {
          const monthKey = String(getDhakaDateParts(tx.occurredAt).month);
          const b = seriesBuckets.get(monthKey);
          if (!b) continue;
          if (tx.type === "INCOME") b.incomeMinor += tx.amountMinor;
          else b.expenseMinor += tx.amountMinor;
        }
      }

      const series = Array.from(seriesBuckets.entries()).map(([key, b]) => ({
        key,
        label: b.label,
        income: b.incomeMinor / 100,
        expense: b.expenseMinor / 100,
        incomeMinor: b.incomeMinor,
        expenseMinor: b.expenseMinor,
      }));

      const buildBreakdown = (
        map: Map<string, { name: string; color: string; amountMinor: number }>,
        total: number
      ) =>
        Array.from(map.values())
          .sort((a, b) => b.amountMinor - a.amountMinor)
          .map((item) => ({
            ...item,
            value: item.amountMinor / 100,
            percent: total > 0 ? Math.round((item.amountMinor / total) * 100) : 0,
          }));

      const investmentMinor = Number(investAgg._sum.amountMinor ?? 0);
      const investmentCount = Number(investAgg._count.id ?? 0);
      const totalWealthMinor = incomeMinor - expenseMinor;
      const netMinor = totalWealthMinor - investmentMinor;
      // Both unspent cash and investments count as true savings (investments are not expenses)
      const savingsRate =
        incomeMinor > 0 ? Math.round((totalWealthMinor / incomeMinor) * 100) : 0;

      return {
        mode: range.mode,
        value: range.value,
        labelBn: range.labelBn,
        totals: {
          incomeMinor,
          expenseMinor,
          netMinor,
          totalWealthMinor,
          txCount: transactions.length,
          savingsRate,
          investmentMinor,
          investmentCount,
        },
        series,
        expenseCategories: buildBreakdown(expenseCatMap, expenseMinor),
        incomeCategories: buildBreakdown(incomeCatMap, incomeMinor),
        transactions: transactions.map((tx) => {
          const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
          return {
            id: tx.id,
            categoryId: tx.categoryId,
            type: tx.type,
            amountMinor: tx.amountMinor,
            occurredAt: tx.occurredAt.toISOString(),
            note: tx.note,
            categoryName: cat?.name ?? null,
            categoryColor: cat?.color ?? null,
          };
        }),
      };
    },
    ["report-data", userId, range.mode, range.value, String(useBengaliDigits)],
    {
      revalidate: 900,
      tags: [
        CACHE_TAGS.transactions(userId),
        CACHE_TAGS.investments(userId),
        CACHE_TAGS.categories(userId),
      ],
    }
  )();
}

export interface InvestmentItem {
  id: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  name: string;
  institution: string | null;
  amountMinor: number;
  investedAt: string;
  note: string;
}

export async function getInvestmentsList(userId: string) {
  const currentMonth = getCurrentMonthDhakaISO();

  return unstable_cache(
    async () => {
      const currentMonthRange = getDhakaPeriodRange("month", currentMonth);

      const [rows, categories] = await Promise.all([
        prisma.investment.findMany({
          where: { userId },
          orderBy: [{ investedAt: "desc" }, { createdAt: "desc" }],
          select: {
            id: true,
            categoryId: true,
            name: true,
            institution: true,
            amountMinor: true,
            investedAt: true,
            note: true,
          },
          take: 2000,
        }),
        getUserInvestmentCategories(userId),
      ]);

      const categoryMap = new Map(categories.map((c) => [c.id, c]));

      let totalMinor = 0;
      let monthMinor = 0;
      const byCategoryMap = new Map<string, number>();

      for (const r of rows) {
        totalMinor += r.amountMinor;
        if (
          r.investedAt >= currentMonthRange.startUtc &&
          r.investedAt < currentMonthRange.endUtc
        ) {
          monthMinor += r.amountMinor;
        }
        const catName =
          (r.categoryId ? categoryMap.get(r.categoryId)?.name : null) ??
          "ক্যাটাগরিবিহীন";
        byCategoryMap.set(
          catName,
          (byCategoryMap.get(catName) ?? 0) + r.amountMinor
        );
      }

      const byCategory = Array.from(byCategoryMap.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([name, amountMinor]) => ({
          name,
          amountMinor,
          percent: totalMinor > 0 ? Math.round((amountMinor / totalMinor) * 100) : 0,
        }));

      return {
        items: rows.map((r) => {
          const cat = r.categoryId ? categoryMap.get(r.categoryId) : undefined;
          return {
            id: r.id,
            categoryId: r.categoryId,
            categoryName: cat?.name ?? null,
            categoryColor: cat?.color ?? null,
            name: r.name,
            institution: r.institution,
            amountMinor: r.amountMinor,
            investedAt: r.investedAt.toISOString(),
            note: r.note,
          };
        }),
        summary: {
          totalMinor,
          monthMinor,
          count: rows.length,
          byCategory,
        },
      };
    },
    ["investments-list", userId, currentMonth],
    {
      revalidate: 900,
      tags: [
        CACHE_TAGS.investments(userId),
        CACHE_TAGS.investmentCategories(userId),
      ],
    }
  )();
}

export interface BudgetItem {
  id: string;
  categoryId: string;
  categoryName: string;
  month: string;
  limitMinor: number;
  spentMinor: number;
  remainingMinor: number;
  percent: number;
  status: "OK" | "WARNING" | "OVER";
}

export async function getBudgetsData(userId: string, rawMonth?: string | null) {
  const currentMonth = getCurrentMonthDhakaISO();
  const validMonth =
    rawMonth && /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : currentMonth;
  const isCurrentMonth = validMonth === currentMonth;
  const nextMonth = shiftPeriodValue("month", currentMonth, 1);

  return unstable_cache(
    async () => {
      const isFutureMonth = validMonth > currentMonth;
      const range = isFutureMonth
        ? null
        : getDhakaPeriodRange("month", validMonth);

      const [budgets, spentAgg, allCategories, nextMonthBudgets] =
        await Promise.all([
          prisma.budget.findMany({
            where: { userId, month: validMonth },
            select: {
              id: true,
              categoryId: true,
              month: true,
              limitMinor: true,
            },
            orderBy: { createdAt: "desc" },
          }),
          range
            ? prisma.transaction.groupBy({
                by: ["categoryId"],
                where: {
                  userId,
                  type: "EXPENSE",
                  occurredAt: { gte: range.startUtc, lt: range.endUtc },
                  categoryId: { not: null },
                },
                _sum: { amountMinor: true },
              })
            : Promise.resolve([]),
          getUserCategories(userId),
          isCurrentMonth
            ? prisma.budget.findMany({
                where: { userId, month: nextMonth },
                select: { categoryId: true },
              })
            : Promise.resolve([]),
        ]);

      const expenseCategories = allCategories
        .filter((c) => c.type === "EXPENSE")
        .map(({ id, name, color }) => ({ id, name, color }));
      const categoryNameMap = new Map(allCategories.map((c) => [c.id, c.name]));

      const spentMap = new Map<string, number>();
      for (const row of spentAgg) {
        if (row.categoryId) {
          spentMap.set(row.categoryId, Number(row._sum.amountMinor ?? 0));
        }
      }

      const items: BudgetItem[] = budgets.map((b) => {
        const spentMinor = spentMap.get(b.categoryId) ?? 0;
        const remainingMinor = b.limitMinor - spentMinor;
        const percent =
          b.limitMinor > 0 ? Math.round((spentMinor / b.limitMinor) * 100) : 0;
        const status = percent >= 100 ? "OVER" : percent >= 80 ? "WARNING" : "OK";
        return {
          id: b.id,
          categoryId: b.categoryId,
          categoryName: categoryNameMap.get(b.categoryId) ?? "ক্যাটাগরি",
          month: b.month,
          limitMinor: b.limitMinor,
          spentMinor,
          remainingMinor,
          percent,
          status,
        };
      });

      const nextMonthCategoryIds = new Set(
        nextMonthBudgets.map((b) => b.categoryId)
      );
      const copyableToNextMonthCount = isCurrentMonth
        ? budgets.filter((b) => !nextMonthCategoryIds.has(b.categoryId)).length
        : 0;

      const totalLimitMinor = items.reduce((s, i) => s + i.limitMinor, 0);
      const totalSpentMinor = items.reduce((s, i) => s + i.spentMinor, 0);
      const warningCount = items.filter((i) => i.status === "WARNING").length;
      const overCount = items.filter((i) => i.status === "OVER").length;

      return {
        month: validMonth,
        isCurrentMonth,
        nextMonth,
        copyableToNextMonthCount,
        items,
        expenseCategories,
        summary: {
          totalLimitMinor,
          totalSpentMinor,
          warningCount,
          overCount,
        },
      };
    },
    ["budgets-data", userId, validMonth, currentMonth],
    {
      revalidate: 900,
      tags: [
        CACHE_TAGS.budgets(userId),
        CACHE_TAGS.transactions(userId),
        CACHE_TAGS.categories(userId),
      ],
    }
  )();
}

export interface RecurringRuleItem {
  id: string;
  kind: RecurringKind;
  title: string;
  categoryId: string | null;
  categoryName: string | null;
  investmentCategoryId: string | null;
  investmentCategoryName: string | null;
  amountMinor: number;
  dayOfMonth: number;
  active: boolean;
  lastAppliedMonth: string | null;
  isAppliedThisMonth: boolean;
  isDueNow: boolean;
  note: string;
}

export async function getRecurringRulesData(userId: string) {
  const nowParts = getDhakaDateParts(new Date());
  const currentMonth = nowParts.isoMonth;

  return unstable_cache(
    async () => {
      const [rules, categories, investmentCategories] = await Promise.all([
        prisma.recurringRule.findMany({
          where: { userId },
          orderBy: [
            { active: "desc" },
            { dayOfMonth: "asc" },
            { createdAt: "desc" },
          ],
        }),
        getUserCategories(userId),
        getUserInvestmentCategories(userId),
      ]);

      const catMap = new Map(categories.map((c) => [c.id, c.name]));
      const invCatMap = new Map(investmentCategories.map((c) => [c.id, c.name]));

      const items: RecurringRuleItem[] = rules.map((r) => {
        const isAppliedThisMonth = r.lastAppliedMonth === currentMonth;
        const isDueNow =
          r.active && !isAppliedThisMonth && r.dayOfMonth <= nowParts.day;
        return {
          id: r.id,
          kind: r.kind,
          title: r.title,
          categoryId: r.categoryId,
          categoryName: r.categoryId ? catMap.get(r.categoryId) ?? null : null,
          investmentCategoryId: r.investmentCategoryId,
          investmentCategoryName: r.investmentCategoryId
            ? invCatMap.get(r.investmentCategoryId) ?? null
            : null,
          amountMinor: r.amountMinor,
          dayOfMonth: r.dayOfMonth,
          active: r.active,
          lastAppliedMonth: r.lastAppliedMonth,
          isAppliedThisMonth,
          isDueNow,
          note: r.note,
        };
      });

      return {
        currentMonth,
        items,
        categories,
        investmentCategories,
        dueCount: items.filter((i) => i.isDueNow).length,
      };
    },
    ["recurring-rules", userId, nowParts.isoDate],
    {
      revalidate: 900,
      tags: [
        CACHE_TAGS.recurring(userId),
        CACHE_TAGS.categories(userId),
        CACHE_TAGS.investmentCategories(userId),
      ],
    }
  )();
}

export interface SavingsGoalItem {
  id: string;
  name: string;
  targetMinor: number;
  savedMinor: number;
  remainingMinor: number;
  percent: number;
  note: string;
  completed: boolean;
}

export async function getSavingsGoalsData(userId: string) {
  return unstable_cache(
    async () => {
      const rows = await prisma.savingsGoal.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }],
      });

      const items: SavingsGoalItem[] = rows.map((g) => {
        const remainingMinor = Math.max(0, g.targetMinor - g.savedMinor);
        const percent =
          g.targetMinor > 0
            ? Math.min(100, Math.round((g.savedMinor / g.targetMinor) * 100))
            : 0;
        return {
          id: g.id,
          name: g.name,
          targetMinor: g.targetMinor,
          savedMinor: g.savedMinor,
          remainingMinor,
          percent,
          note: g.note,
          completed: g.savedMinor >= g.targetMinor,
        };
      });

      return {
        items,
        summary: {
          totalTargetMinor: items.reduce((s, g) => s + g.targetMinor, 0),
          totalSavedMinor: items.reduce((s, g) => s + g.savedMinor, 0),
          completedCount: items.filter((g) => g.completed).length,
        },
      };
    },
    ["savings-goals", userId],
    {
      revalidate: 900,
      tags: [CACHE_TAGS.goals(userId)],
    }
  )();
}

export interface NetWorthPoint {
  month: string;
  label: string;
  netWorth: number; // in taka
  netWorthMinor: number;
  cashMinor: number;
  investmentMinor: number;
  dueNetMinor: number;
}

export async function getNetWorthSeries(
  userId: string,
  useBengaliDigits = true
): Promise<NetWorthPoint[]> {
  const currentMonth = getCurrentMonthDhakaISO();

  return unstable_cache(
    async (): Promise<NetWorthPoint[]> => {
      const months: string[] = [];
      for (let i = 11; i >= 0; i--) {
        months.push(shiftPeriodValue("month", currentMonth, -i));
      }

      const [txMonthly, invMonthly, dues] = await Promise.all([
        prisma.$queryRaw<
          Array<{ month: string; type: TransactionType; totalMinor: bigint }>
        >`
          SELECT
            to_char(("occurredAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Dhaka'), 'YYYY-MM') AS "month",
            "type"::text AS "type",
            COALESCE(SUM("amountMinor"), 0)::bigint AS "totalMinor"
          FROM "Transaction"
          WHERE "userId" = ${userId}
          GROUP BY 1, 2
        `,
        prisma.$queryRaw<Array<{ month: string; totalMinor: bigint }>>`
          SELECT
            to_char(("investedAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Dhaka'), 'YYYY-MM') AS "month",
            COALESCE(SUM("amountMinor"), 0)::bigint AS "totalMinor"
          FROM "Investment"
          WHERE "userId" = ${userId}
          GROUP BY 1
        `,
        prisma.dueRecord.findMany({
          where: { userId, status: { not: "SETTLED" } },
          select: { direction: true, principalMinor: true, settledMinor: true },
        }),
      ]);

      // Current net due position (receivable - payable) applied across trend snapshot
      let dueNetMinor = 0;
      for (const d of dues) {
        const rem = Math.max(0, d.principalMinor - d.settledMinor);
        dueNetMinor += d.direction === "RECEIVABLE" ? rem : -rem;
      }

      return months.map((m) => {
        const range = getDhakaPeriodRange("month", m, useBengaliDigits);
        let income = 0;
        let expense = 0;
        let investment = 0;

        for (const t of txMonthly) {
          if (t.month <= m) {
            const val = Number(t.totalMinor ?? 0);
            if (t.type === "INCOME") income += val;
            else expense += val;
          }
        }
        for (const inv of invMonthly) {
          if (inv.month <= m) {
            investment += Number(inv.totalMinor ?? 0);
          }
        }

        const cashMinor = income - expense - investment;
        const netWorthMinor = cashMinor + investment + dueNetMinor;

        return {
          month: m,
          label: `${BN_MONTHS_SHORT[range.month - 1]} ${formatDigits(String(range.year).slice(-2), useBengaliDigits)}`,
          netWorth: Math.round(netWorthMinor / 100),
          netWorthMinor,
          cashMinor,
          investmentMinor: investment,
          dueNetMinor,
        };
      });
    },
    ["net-worth-series", userId, currentMonth, String(useBengaliDigits)],
    {
      revalidate: 900,
      tags: [
        CACHE_TAGS.transactions(userId),
        CACHE_TAGS.investments(userId),
        CACHE_TAGS.dues(userId),
      ],
    }
  )();
}

export async function getZakatSnapshot(userId: string) {
  return unstable_cache(
    async () => {
      const [aggRows, dues] = await Promise.all([
        prisma.$queryRaw<
          Array<{
            totalIncomeMinor: bigint;
            totalExpenseMinor: bigint;
            totalInvestmentMinor: bigint;
          }>
        >`
          SELECT
            COALESCE((SELECT SUM("amountMinor") FROM "Transaction" WHERE "userId" = ${userId} AND "type" = 'INCOME'), 0)::bigint AS "totalIncomeMinor",
            COALESCE((SELECT SUM("amountMinor") FROM "Transaction" WHERE "userId" = ${userId} AND "type" = 'EXPENSE'), 0)::bigint AS "totalExpenseMinor",
            COALESCE((SELECT SUM("amountMinor") FROM "Investment" WHERE "userId" = ${userId}), 0)::bigint AS "totalInvestmentMinor"
        `,
        prisma.dueRecord.findMany({
          where: { userId, status: { not: "SETTLED" } },
          select: { direction: true, principalMinor: true, settledMinor: true },
        }),
      ]);

      const agg = aggRows[0];
      const totalIncomeMinor = Number(agg?.totalIncomeMinor ?? 0);
      const totalExpenseMinor = Number(agg?.totalExpenseMinor ?? 0);
      const totalInvestmentMinor = Number(agg?.totalInvestmentMinor ?? 0);
      const cashMinor = Math.max(
        0,
        totalIncomeMinor - totalExpenseMinor - totalInvestmentMinor
      );

      let receivableMinor = 0;
      let payableMinor = 0;
      for (const d of dues) {
        const rem = Math.max(0, d.principalMinor - d.settledMinor);
        if (d.direction === "RECEIVABLE") receivableMinor += rem;
        else payableMinor += rem;
      }

      return {
        cashMinor,
        investmentMinor: totalInvestmentMinor,
        receivableMinor,
        payableMinor,
      };
    },
    ["zakat-snapshot", userId],
    {
      revalidate: 900,
      tags: [
        CACHE_TAGS.transactions(userId),
        CACHE_TAGS.investments(userId),
        CACHE_TAGS.dues(userId),
      ],
    }
  )();
}
