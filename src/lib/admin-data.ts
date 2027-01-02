import { prisma } from "./prisma";
import type { UserRole } from "@prisma/client";

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  adminScopes: string[];
  mustChangePassword: boolean;
  timezone: string;
  currency: string;
  useBengaliDigits: boolean;
  createdAt: string;
  counts: {
    transactions: number;
    dueRecords: number;
    investments: number;
    budgets: number;
    savingsGoals: number;
    recurringRules: number;
    categories: number;
  };
  totals: {
    incomeMinor: number;
    expenseMinor: number;
    investmentMinor: number;
    receivableRemainingMinor: number;
    payableRemainingMinor: number;
  };
}

export interface AdminSystemStats {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  adminUsers: number;
  totalTransactions: number;
  totalDues: number;
  totalInvestments: number;
  totalBudgets: number;
  totalGoals: number;
  totalRecurringRules: number;
}

export async function getAdminOverviewData(): Promise<{
  stats: AdminSystemStats;
  users: AdminUserSummary[];
}> {
  const [
    users,
    txAgg,
    invAgg,
    dueRows,
    totalTransactions,
    totalDues,
    totalInvestments,
    totalBudgets,
    totalGoals,
    totalRecurringRules,
  ] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        adminScopes: true,
        mustChangePassword: true,
        timezone: true,
        currency: true,
        useBengaliDigits: true,
        createdAt: true,
        _count: {
          select: {
            transactions: true,
            dueRecords: true,
            investments: true,
            budgets: true,
            savingsGoals: true,
            recurringRules: true,
            categories: true,
          },
        },
      },
    }),
    prisma.transaction.groupBy({
      by: ["userId", "type"],
      _sum: { amountMinor: true },
    }),
    prisma.investment.groupBy({
      by: ["userId"],
      _sum: { amountMinor: true },
    }),
    prisma.dueRecord.findMany({
      where: { status: { not: "SETTLED" } },
      select: {
        userId: true,
        direction: true,
        principalMinor: true,
        settledMinor: true,
      },
    }),
    prisma.transaction.count(),
    prisma.dueRecord.count(),
    prisma.investment.count(),
    prisma.budget.count(),
    prisma.savingsGoal.count(),
    prisma.recurringRule.count(),
  ]);

  const txMap = new Map<string, { income: number; expense: number }>();
  for (const row of txAgg) {
    const entry = txMap.get(row.userId) ?? { income: 0, expense: 0 };
    const val = Number(row._sum.amountMinor ?? 0);
    if (row.type === "INCOME") entry.income += val;
    else entry.expense += val;
    txMap.set(row.userId, entry);
  }

  const invMap = new Map<string, number>();
  for (const row of invAgg) {
    invMap.set(row.userId, Number(row._sum.amountMinor ?? 0));
  }

  const dueMap = new Map<string, { receivable: number; payable: number }>();
  for (const d of dueRows) {
    const entry = dueMap.get(d.userId) ?? { receivable: 0, payable: 0 };
    const rem = Math.max(0, d.principalMinor - d.settledMinor);
    if (d.direction === "RECEIVABLE") entry.receivable += rem;
    else entry.payable += rem;
    dueMap.set(d.userId, entry);
  }

  const mappedUsers: AdminUserSummary[] = users.map((u) => {
    const tx = txMap.get(u.id) ?? { income: 0, expense: 0 };
    const inv = invMap.get(u.id) ?? 0;
    const due = dueMap.get(u.id) ?? { receivable: 0, payable: 0 };
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      adminScopes: u.adminScopes,
      mustChangePassword: u.mustChangePassword,
      timezone: u.timezone,
      currency: u.currency,
      useBengaliDigits: u.useBengaliDigits,
      createdAt: u.createdAt.toISOString(),
      counts: u._count,
      totals: {
        incomeMinor: tx.income,
        expenseMinor: tx.expense,
        investmentMinor: inv,
        receivableRemainingMinor: due.receivable,
        payableRemainingMinor: due.payable,
      },
    };
  });

  const stats: AdminSystemStats = {
    totalUsers: mappedUsers.length,
    activeUsers: mappedUsers.filter((u) => u.isActive).length,
    suspendedUsers: mappedUsers.filter((u) => !u.isActive).length,
    adminUsers: mappedUsers.filter((u) => u.role === "ADMIN").length,
    totalTransactions,
    totalDues,
    totalInvestments,
    totalBudgets,
    totalGoals,
    totalRecurringRules,
  };

  return { stats, users: mappedUsers };
}

export async function getAdminUserDetail(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      adminScopes: true,
      mustChangePassword: true,
      timezone: true,
      currency: true,
      useBengaliDigits: true,
      createdAt: true,
      updatedAt: true,
      categories: {
        orderBy: [{ type: "asc" }, { name: "asc" }],
        select: { id: true, name: true, type: true, color: true },
      },
      transactions: {
        orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
        take: 100,
        select: {
          id: true,
          type: true,
          amountMinor: true,
          occurredAt: true,
          note: true,
          category: { select: { name: true } },
        },
      },
      dueRecords: {
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        select: {
          id: true,
          counterpartyName: true,
          counterpartyPhone: true,
          direction: true,
          principalMinor: true,
          settledMinor: true,
          dueDate: true,
          status: true,
          note: true,
          _count: { select: { payments: true } },
        },
      },
      investments: {
        orderBy: [{ investedAt: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          name: true,
          institution: true,
          amountMinor: true,
          investedAt: true,
          note: true,
          category: { select: { name: true } },
        },
      },
      budgets: {
        orderBy: [{ month: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          month: true,
          limitMinor: true,
          category: { select: { name: true } },
        },
      },
      savingsGoals: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          targetMinor: true,
          savedMinor: true,
          note: true,
        },
      },
      recurringRules: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          kind: true,
          title: true,
          amountMinor: true,
          dayOfMonth: true,
          active: true,
          lastAppliedMonth: true,
        },
      },
    },
  });

  if (!user) return null;

  const [incomeAgg, expenseAgg, investmentAgg] = await Promise.all([
    prisma.transaction.aggregate({
      where: { userId, type: "INCOME" },
      _sum: { amountMinor: true },
    }),
    prisma.transaction.aggregate({
      where: { userId, type: "EXPENSE" },
      _sum: { amountMinor: true },
    }),
    prisma.investment.aggregate({
      where: { userId },
      _sum: { amountMinor: true },
    }),
  ]);

  const incomeMinor = Number(incomeAgg._sum.amountMinor ?? 0);
  const expenseMinor = Number(expenseAgg._sum.amountMinor ?? 0);
  const investmentMinor = Number(investmentAgg._sum.amountMinor ?? 0);
  const cashMinor = incomeMinor - expenseMinor - investmentMinor;

  let receivableRemainingMinor = 0;
  let payableRemainingMinor = 0;
  for (const d of user.dueRecords) {
    if (d.status === "SETTLED") continue;
    const rem = Math.max(0, d.principalMinor - d.settledMinor);
    if (d.direction === "RECEIVABLE") receivableRemainingMinor += rem;
    else payableRemainingMinor += rem;
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      adminScopes: user.adminScopes,
      mustChangePassword: user.mustChangePassword,
      timezone: user.timezone,
      currency: user.currency,
      useBengaliDigits: user.useBengaliDigits,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    },
    totals: {
      incomeMinor,
      expenseMinor,
      investmentMinor,
      cashMinor,
      receivableRemainingMinor,
      payableRemainingMinor,
    },
    categories: user.categories,
    transactions: user.transactions.map((t) => ({
      id: t.id,
      type: t.type,
      amountMinor: t.amountMinor,
      occurredAt: t.occurredAt.toISOString(),
      note: t.note,
      categoryName: t.category?.name ?? null,
    })),
    dueRecords: user.dueRecords.map((d) => ({
      id: d.id,
      counterpartyName: d.counterpartyName,
      counterpartyPhone: d.counterpartyPhone,
      direction: d.direction,
      principalMinor: d.principalMinor,
      settledMinor: d.settledMinor,
      remainingMinor: Math.max(0, d.principalMinor - d.settledMinor),
      dueDate: d.dueDate ? d.dueDate.toISOString() : null,
      status: d.status,
      note: d.note,
      paymentsCount: d._count.payments,
    })),
    investments: user.investments.map((i) => ({
      id: i.id,
      name: i.name,
      institution: i.institution,
      amountMinor: i.amountMinor,
      investedAt: i.investedAt.toISOString(),
      note: i.note,
      categoryName: i.category?.name ?? null,
    })),
    budgets: user.budgets.map((b) => ({
      id: b.id,
      month: b.month,
      limitMinor: b.limitMinor,
      categoryName: b.category.name,
    })),
    savingsGoals: user.savingsGoals,
    recurringRules: user.recurringRules,
  };
}

export interface AdminEmailLogItem {
  id: string;
  recipientEmail: string;
  recipientName: string;
  targetMode: string;
  subject: string;
  message: string;
  status: string;
  errorMessage: string | null;
  createdAt: string;
  sentByName: string;
}

export async function getAdminEmailLogs(limit = 100): Promise<AdminEmailLogItem[]> {
  try {
    const rows = await prisma.adminEmailLog.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        recipientEmail: true,
        recipientName: true,
        targetMode: true,
        subject: true,
        message: true,
        status: true,
        errorMessage: true,
        createdAt: true,
        sentBy: { select: { name: true } },
      },
    });

    return rows.map((r) => ({
      id: r.id,
      recipientEmail: r.recipientEmail,
      recipientName: r.recipientName,
      targetMode: r.targetMode,
      subject: r.subject,
      message: r.message,
      status: r.status,
      errorMessage: r.errorMessage,
      createdAt: r.createdAt.toISOString(),
      sentByName: r.sentBy.name,
    }));
  } catch (err) {
    console.error("getAdminEmailLogs error:", err);
    return [];
  }
}

export interface AdminContactMessageItem {
  id: string;
  userId: string | null;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export async function getAdminContactMessages(
  limit = 100
): Promise<AdminContactMessageItem[]> {
  try {
    const rows = await prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        userId: true,
        senderName: true,
        senderEmail: true,
        subject: true,
        message: true,
        status: true,
        createdAt: true,
      },
    });

    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      senderName: r.senderName,
      senderEmail: r.senderEmail,
      subject: r.subject,
      message: r.message,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (err) {
    console.error("getAdminContactMessages error:", err);
    return [];
  }
}
