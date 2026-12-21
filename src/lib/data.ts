import type { DueDirection, DueStatus, TransactionType } from "@prisma/client";
import { prisma } from "./prisma";
import { formatDigits } from "./currency";
import {
  BN_MONTHS_SHORT,
  getCurrentMonthDhakaISO,
  getDaysInMonth,
  getDhakaDateParts,
  getDhakaPeriodRange,
  type ReportMode,
} from "./timezone";

export async function getUserCategories(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      type: true,
      color: true,
    },
  });
}

export async function getUserInvestmentCategories(userId: string) {
  return prisma.investmentCategory.findMany({
    where: { userId },
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
      color: true,
    },
  });
}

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
}

export async function getDashboardData(
  userId: string,
  useBengaliDigits = true
): Promise<DashboardSummary> {
  const currentMonthRange = getDhakaPeriodRange(
    "month",
    getCurrentMonthDhakaISO(),
    useBengaliDigits
  );

  // Last 7 days in Asia/Dhaka including today
  const todayParts = getDhakaDateParts(new Date());
  const todayRange = getDhakaPeriodRange("day", todayParts.isoDate, useBengaliDigits);
  const sevenDaysStartUtc = new Date(todayRange.startUtc.getTime() - 6 * 24 * 60 * 60 * 1000);

  const [
    allTimeAgg,
    monthAgg,
    dueRecords,
    recentTx,
    last7Tx,
    allInvestAgg,
    monthInvestAgg,
  ] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["type"],
      where: { userId },
      _sum: { amountMinor: true },
    }),
    prisma.transaction.groupBy({
      by: ["type"],
      where: {
        userId,
        occurredAt: {
          gte: currentMonthRange.startUtc,
          lt: currentMonthRange.endUtc,
        },
      },
      _sum: { amountMinor: true },
    }),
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
      include: {
        category: { select: { name: true, color: true } },
      },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        occurredAt: {
          gte: sevenDaysStartUtc,
          lt: todayRange.endUtc,
        },
      },
      select: {
        type: true,
        amountMinor: true,
        occurredAt: true,
      },
    }),
    prisma.investment.aggregate({
      where: { userId },
      _sum: { amountMinor: true },
      _count: { id: true },
    }),
    prisma.investment.aggregate({
      where: {
        userId,
        investedAt: {
          gte: currentMonthRange.startUtc,
          lt: currentMonthRange.endUtc,
        },
      },
      _sum: { amountMinor: true },
    }),
  ]);

  const totalIncomeMinor = Number(
    allTimeAgg.find((r) => r.type === "INCOME")?._sum.amountMinor ?? 0
  );
  const totalExpenseMinor = Number(
    allTimeAgg.find((r) => r.type === "EXPENSE")?._sum.amountMinor ?? 0
  );
  const monthIncomeMinor = Number(
    monthAgg.find((r) => r.type === "INCOME")?._sum.amountMinor ?? 0
  );
  const monthExpenseMinor = Number(
    monthAgg.find((r) => r.type === "EXPENSE")?._sum.amountMinor ?? 0
  );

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
  const buckets = new Map<string, { incomeMinor: number; expenseMinor: number; label: string }>();
  for (let i = 0; i < 7; i++) {
    const dayStart = new Date(sevenDaysStartUtc.getTime() + i * 24 * 60 * 60 * 1000);
    const parts = getDhakaDateParts(dayStart);
    buckets.set(parts.isoDate, {
      incomeMinor: 0,
      expenseMinor: 0,
      label: `${formatDigits(parts.day, useBengaliDigits)} ${BN_MONTHS_SHORT[parts.month - 1]}`,
    });
  }

  for (const tx of last7Tx) {
    const iso = getDhakaDateParts(tx.occurredAt).isoDate;
    const bucket = buckets.get(iso);
    if (!bucket) continue;
    if (tx.type === "INCOME") bucket.incomeMinor += tx.amountMinor;
    else bucket.expenseMinor += tx.amountMinor;
  }

  const last7DaysChart = Array.from(buckets.entries()).map(([isoDate, b]) => ({
    isoDate,
    label: b.label,
    income: b.incomeMinor / 100,
    expense: b.expenseMinor / 100,
    incomeMinor: b.incomeMinor,
    expenseMinor: b.expenseMinor,
  }));

  const totalInvestmentMinor = Number(allInvestAgg._sum.amountMinor ?? 0);
  const monthInvestmentMinor = Number(monthInvestAgg._sum.amountMinor ?? 0);
  const investmentCount = Number(allInvestAgg._count.id ?? 0);
  const availableCashMinor = totalIncomeMinor - totalExpenseMinor - totalInvestmentMinor;
  const monthAvailableCashMinor =
    monthIncomeMinor - monthExpenseMinor - monthInvestmentMinor;
  const totalWealthMinor = totalIncomeMinor - totalExpenseMinor;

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
    netDuePositionMinor: totalReceivableRemainingMinor - totalPayableRemainingMinor,
    openPayableCount,
    openReceivableCount,
    totalInvestmentMinor,
    monthInvestmentMinor,
    investmentCount,
    recentTransactions: recentTx.map((t) => ({
      id: t.id,
      type: t.type,
      amountMinor: t.amountMinor,
      occurredAt: t.occurredAt.toISOString(),
      note: t.note,
      categoryId: t.categoryId,
      categoryName: t.category?.name ?? null,
      categoryColor: t.category?.color ?? null,
    })),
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
  };
}

export interface TransactionListFilters {
  type?: TransactionType | "ALL";
  categoryId?: string;
  month?: string; // YYYY-MM or "ALL"
  q?: string;
}

export async function getTransactionsList(userId: string, filters: TransactionListFilters = {}) {
  const where: Record<string, unknown> = { userId };

  if (filters.type && filters.type !== "ALL") {
    where.type = filters.type;
  }

  if (filters.categoryId && filters.categoryId !== "ALL") {
    where.categoryId = filters.categoryId;
  }

  if (filters.month && filters.month !== "ALL" && /^\d{4}-\d{2}$/.test(filters.month)) {
    const range = getDhakaPeriodRange("month", filters.month);
    where.occurredAt = {
      gte: range.startUtc,
      lt: range.endUtc,
    };
  }

  if (filters.q && filters.q.trim().length > 0) {
    const term = filters.q.trim();
    where.OR = [
      { note: { contains: term, mode: "insensitive" } },
      { category: { name: { contains: term, mode: "insensitive" } } },
    ];
  }

  const rows = await prisma.transaction.findMany({
    where,
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    include: {
      category: { select: { id: true, name: true, color: true } },
    },
    take: 2000,
  });

  let incomeMinor = 0;
  let expenseMinor = 0;
  for (const r of rows) {
    if (r.type === "INCOME") incomeMinor += r.amountMinor;
    else expenseMinor += r.amountMinor;
  }

  return {
    items: rows.map((r) => ({
      id: r.id,
      type: r.type,
      amountMinor: r.amountMinor,
      occurredAt: r.occurredAt.toISOString(),
      note: r.note,
      categoryId: r.categoryId,
      categoryName: r.category?.name ?? null,
      categoryColor: r.category?.color ?? null,
    })),
    summary: {
      incomeMinor,
      expenseMinor,
      netMinor: incomeMinor - expenseMinor,
      count: rows.length,
    },
  };
}

export async function getDuesList(userId: string) {
  const rows = await prisma.dueRecord.findMany({
    where: { userId },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
    include: {
      payments: {
        orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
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

  const [transactions, investAgg] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        userId,
        occurredAt: {
          gte: range.startUtc,
          lt: range.endUtc,
        },
      },
      orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
      include: {
        category: { select: { name: true, color: true } },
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
  ]);

  let incomeMinor = 0;
  let expenseMinor = 0;

  const expenseCatMap = new Map<string, { name: string; color: string; amountMinor: number }>();
  const incomeCatMap = new Map<string, { name: string; color: string; amountMinor: number }>();

  for (const tx of transactions) {
    const catName = tx.category?.name ?? "ক্যাটাগরিবিহীন";
    const catColor =
      tx.category?.color ?? (tx.type === "INCOME" ? "#10b981" : "#f43f5e");

    if (tx.type === "INCOME") {
      incomeMinor += tx.amountMinor;
      const existing = incomeCatMap.get(catName);
      if (existing) existing.amountMinor += tx.amountMinor;
      else incomeCatMap.set(catName, { name: catName, color: catColor, amountMinor: tx.amountMinor });
    } else {
      expenseMinor += tx.amountMinor;
      const existing = expenseCatMap.get(catName);
      if (existing) existing.amountMinor += tx.amountMinor;
      else expenseCatMap.set(catName, { name: catName, color: catColor, amountMinor: tx.amountMinor });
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
      seriesBuckets.set(s.key, { label: s.label, incomeMinor: 0, expenseMinor: 0 });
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
    transactions: transactions.map((tx) => ({
      id: tx.id,
      categoryId: tx.categoryId,
      type: tx.type,
      amountMinor: tx.amountMinor,
      occurredAt: tx.occurredAt.toISOString(),
      note: tx.note,
      categoryName: tx.category?.name ?? null,
      categoryColor: tx.category?.color ?? null,
    })),
  };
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
  const currentMonthRange = getDhakaPeriodRange("month", getCurrentMonthDhakaISO());

  const rows = await prisma.investment.findMany({
    where: { userId },
    orderBy: [{ investedAt: "desc" }, { createdAt: "desc" }],
    include: {
      category: { select: { id: true, name: true, color: true } },
    },
    take: 2000,
  });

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
    const catName = r.category?.name ?? "ক্যাটাগরিবিহীন";
    byCategoryMap.set(catName, (byCategoryMap.get(catName) ?? 0) + r.amountMinor);
  }

  const byCategory = Array.from(byCategoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, amountMinor]) => ({
      name,
      amountMinor,
      percent: totalMinor > 0 ? Math.round((amountMinor / totalMinor) * 100) : 0,
    }));

  return {
    items: rows.map((r) => ({
      id: r.id,
      categoryId: r.categoryId,
      categoryName: r.category?.name ?? null,
      categoryColor: r.category?.color ?? null,
      name: r.name,
      institution: r.institution,
      amountMinor: r.amountMinor,
      investedAt: r.investedAt.toISOString(),
      note: r.note,
    })),
    summary: {
      totalMinor,
      monthMinor,
      count: rows.length,
      byCategory,
    },
  };
}
