import type {
  AccountType,
  DueDirection,
  DueStatus,
  RecurringKind,
  TransactionType,
} from "@prisma/client";
import { prisma } from "./prisma";
import { formatDigits } from "./currency";
import {
  BN_MONTHS_SHORT,
  getCurrentMonthDhakaISO,
  getDaysInMonth,
  getDhakaDateParts,
  getDhakaPeriodRange,
  shiftPeriodValue,
  type ReportMode,
} from "./timezone";

export async function getUserAccounts(userId: string) {
  return prisma.account.findMany({
    where: { userId, isArchived: false },
    orderBy: [{ createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      type: true,
      openingBalanceMinor: true,
    },
  });
}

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
  budgetAlerts: Array<{
    id: string;
    categoryName: string;
    percent: number;
    status: "WARNING" | "OVER";
    spentMinor: number;
    limitMinor: number;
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
    currentBudgets,
    monthExpenseByCat,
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
    prisma.budget.findMany({
      where: { userId, month: currentMonthRange.value },
      include: { category: { select: { name: true } } },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        occurredAt: {
          gte: currentMonthRange.startUtc,
          lt: currentMonthRange.endUtc,
        },
        categoryId: { not: null },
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

  const spentByCat = new Map<string, number>();
  for (const row of monthExpenseByCat) {
    if (row.categoryId) {
      spentByCat.set(row.categoryId, Number(row._sum.amountMinor ?? 0));
    }
  }

  const budgetAlerts = currentBudgets
    .map((b) => {
      const spentMinor = spentByCat.get(b.categoryId) ?? 0;
      const percent = b.limitMinor > 0 ? Math.round((spentMinor / b.limitMinor) * 100) : 0;
      return {
        id: b.id,
        categoryName: b.category.name,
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
    budgetAlerts,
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
      account: { select: { id: true, name: true } },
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
      accountId: r.accountId,
      accountName: r.account?.name ?? null,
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
  accountId: string | null;
  accountName: string | null;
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
      account: { select: { id: true, name: true } },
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
      accountId: r.accountId,
      accountName: r.account?.name ?? null,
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

export interface WalletAccountItem {
  id: string;
  name: string;
  type: AccountType;
  openingBalanceMinor: number;
  incomeMinor: number;
  expenseMinor: number;
  investmentMinor: number;
  transfersInMinor: number;
  transfersOutMinor: number;
  balanceMinor: number;
  transferCount: number;
}

export interface AccountTransferItem {
  id: string;
  fromAccountId: string;
  fromAccountName: string;
  toAccountId: string;
  toAccountName: string;
  amountMinor: number;
  transferredAt: string;
  note: string;
}

export async function getWalletsData(userId: string) {
  const [accounts, txAgg, invAgg, transfers] = await Promise.all([
    prisma.account.findMany({
      where: { userId, isArchived: false },
      orderBy: [{ createdAt: "asc" }],
    }),
    prisma.transaction.groupBy({
      by: ["accountId", "type"],
      where: { userId, accountId: { not: null } },
      _sum: { amountMinor: true },
    }),
    prisma.investment.groupBy({
      by: ["accountId"],
      where: { userId, accountId: { not: null } },
      _sum: { amountMinor: true },
    }),
    prisma.accountTransfer.findMany({
      where: { userId },
      orderBy: [{ transferredAt: "desc" }, { createdAt: "desc" }],
      include: {
        fromAccount: { select: { name: true } },
        toAccount: { select: { name: true } },
      },
      take: 500,
    }),
  ]);

  const incomeMap = new Map<string, number>();
  const expenseMap = new Map<string, number>();
  for (const row of txAgg) {
    if (!row.accountId) continue;
    const val = Number(row._sum.amountMinor ?? 0);
    if (row.type === "INCOME") incomeMap.set(row.accountId, val);
    else expenseMap.set(row.accountId, val);
  }

  const invMap = new Map<string, number>();
  for (const row of invAgg) {
    if (!row.accountId) continue;
    invMap.set(row.accountId, Number(row._sum.amountMinor ?? 0));
  }

  const tInMap = new Map<string, number>();
  const tOutMap = new Map<string, number>();
  const tCountMap = new Map<string, number>();
  for (const t of transfers) {
    tOutMap.set(t.fromAccountId, (tOutMap.get(t.fromAccountId) ?? 0) + t.amountMinor);
    tInMap.set(t.toAccountId, (tInMap.get(t.toAccountId) ?? 0) + t.amountMinor);
    tCountMap.set(t.fromAccountId, (tCountMap.get(t.fromAccountId) ?? 0) + 1);
    tCountMap.set(t.toAccountId, (tCountMap.get(t.toAccountId) ?? 0) + 1);
  }

  const items: WalletAccountItem[] = accounts.map((acc) => {
    const incomeMinor = incomeMap.get(acc.id) ?? 0;
    const expenseMinor = expenseMap.get(acc.id) ?? 0;
    const investmentMinor = invMap.get(acc.id) ?? 0;
    const transfersInMinor = tInMap.get(acc.id) ?? 0;
    const transfersOutMinor = tOutMap.get(acc.id) ?? 0;
    const balanceMinor =
      acc.openingBalanceMinor +
      incomeMinor -
      expenseMinor -
      investmentMinor +
      transfersInMinor -
      transfersOutMinor;

    return {
      id: acc.id,
      name: acc.name,
      type: acc.type,
      openingBalanceMinor: acc.openingBalanceMinor,
      incomeMinor,
      expenseMinor,
      investmentMinor,
      transfersInMinor,
      transfersOutMinor,
      balanceMinor,
      transferCount: tCountMap.get(acc.id) ?? 0,
    };
  });

  const totalBalanceMinor = items.reduce((sum, a) => sum + a.balanceMinor, 0);

  return {
    accounts: items,
    totalBalanceMinor,
    transfers: transfers.map((t) => ({
      id: t.id,
      fromAccountId: t.fromAccountId,
      fromAccountName: t.fromAccount.name,
      toAccountId: t.toAccountId,
      toAccountName: t.toAccount.name,
      amountMinor: t.amountMinor,
      transferredAt: t.transferredAt.toISOString(),
      note: t.note,
    })),
  };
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
    rawMonth && /^\d{4}-\d{2}$/.test(rawMonth) && rawMonth <= currentMonth
      ? rawMonth
      : currentMonth;
  const range = getDhakaPeriodRange("month", validMonth);

  const [budgets, spentAgg, expenseCategories] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, month: validMonth },
      include: { category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        occurredAt: { gte: range.startUtc, lt: range.endUtc },
        categoryId: { not: null },
      },
      _sum: { amountMinor: true },
    }),
    prisma.category.findMany({
      where: { userId, type: "EXPENSE" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, color: true },
    }),
  ]);

  const spentMap = new Map<string, number>();
  for (const row of spentAgg) {
    if (row.categoryId) {
      spentMap.set(row.categoryId, Number(row._sum.amountMinor ?? 0));
    }
  }

  const items: BudgetItem[] = budgets.map((b) => {
    const spentMinor = spentMap.get(b.categoryId) ?? 0;
    const remainingMinor = b.limitMinor - spentMinor;
    const percent = b.limitMinor > 0 ? Math.round((spentMinor / b.limitMinor) * 100) : 0;
    const status = percent >= 100 ? "OVER" : percent >= 80 ? "WARNING" : "OK";
    return {
      id: b.id,
      categoryId: b.categoryId,
      categoryName: b.category.name,
      month: b.month,
      limitMinor: b.limitMinor,
      spentMinor,
      remainingMinor,
      percent,
      status,
    };
  });

  const totalLimitMinor = items.reduce((s, i) => s + i.limitMinor, 0);
  const totalSpentMinor = items.reduce((s, i) => s + i.spentMinor, 0);
  const warningCount = items.filter((i) => i.status === "WARNING").length;
  const overCount = items.filter((i) => i.status === "OVER").length;

  return {
    month: validMonth,
    items,
    expenseCategories,
    summary: {
      totalLimitMinor,
      totalSpentMinor,
      warningCount,
      overCount,
    },
  };
}

export interface RecurringRuleItem {
  id: string;
  kind: RecurringKind;
  title: string;
  categoryId: string | null;
  categoryName: string | null;
  investmentCategoryId: string | null;
  investmentCategoryName: string | null;
  accountId: string | null;
  accountName: string | null;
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

  const [rules, categories, investmentCategories, accounts] = await Promise.all([
    prisma.recurringRule.findMany({
      where: { userId },
      orderBy: [{ active: "desc" }, { dayOfMonth: "asc" }, { createdAt: "desc" }],
    }),
    getUserCategories(userId),
    getUserInvestmentCategories(userId),
    getUserAccounts(userId),
  ]);

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const invCatMap = new Map(investmentCategories.map((c) => [c.id, c.name]));
  const accMap = new Map(accounts.map((a) => [a.id, a.name]));

  const items: RecurringRuleItem[] = rules.map((r) => {
    const isAppliedThisMonth = r.lastAppliedMonth === currentMonth;
    const isDueNow = r.active && !isAppliedThisMonth && r.dayOfMonth <= nowParts.day;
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
      accountId: r.accountId,
      accountName: r.accountId ? accMap.get(r.accountId) ?? null : null,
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
    accounts,
    dueCount: items.filter((i) => i.isDueNow).length,
  };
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
  const rows = await prisma.savingsGoal.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }],
  });

  const items: SavingsGoalItem[] = rows.map((g) => {
    const remainingMinor = Math.max(0, g.targetMinor - g.savedMinor);
    const percent =
      g.targetMinor > 0 ? Math.min(100, Math.round((g.savedMinor / g.targetMinor) * 100)) : 0;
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
  const months: string[] = [];
  for (let i = 11; i >= 0; i--) {
    months.push(shiftPeriodValue("month", currentMonth, -i));
  }

  const [transactions, investments, dues] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      select: { type: true, amountMinor: true, occurredAt: true },
    }),
    prisma.investment.findMany({
      where: { userId },
      select: { amountMinor: true, investedAt: true },
    }),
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

    for (const t of transactions) {
      if (t.occurredAt < range.endUtc) {
        if (t.type === "INCOME") income += t.amountMinor;
        else expense += t.amountMinor;
      }
    }
    for (const inv of investments) {
      if (inv.investedAt < range.endUtc) {
        investment += inv.amountMinor;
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
}

export async function getZakatSnapshot(userId: string) {
  const [txAgg, invAgg, dues] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["type"],
      where: { userId },
      _sum: { amountMinor: true },
    }),
    prisma.investment.aggregate({
      where: { userId },
      _sum: { amountMinor: true },
    }),
    prisma.dueRecord.findMany({
      where: { userId, status: { not: "SETTLED" } },
      select: { direction: true, principalMinor: true, settledMinor: true },
    }),
  ]);

  const totalIncomeMinor = Number(
    txAgg.find((r) => r.type === "INCOME")?._sum.amountMinor ?? 0
  );
  const totalExpenseMinor = Number(
    txAgg.find((r) => r.type === "EXPENSE")?._sum.amountMinor ?? 0
  );
  const totalInvestmentMinor = Number(invAgg._sum.amountMinor ?? 0);
  const cashMinor = Math.max(0, totalIncomeMinor - totalExpenseMinor - totalInvestmentMinor);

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
}
