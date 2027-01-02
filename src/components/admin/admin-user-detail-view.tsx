"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Loader2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminDeleteUserRecordAction,
  adminToggleUserStatusAction,
  type AdminManagedRecordType,
} from "@/actions/admin";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ADMIN_SCOPES, type AdminScope } from "@/lib/admin-scopes";
import type { getAdminUserDetail } from "@/lib/admin-data";
import {
  DUE_DIRECTION_SHORT_LABELS,
  DUE_STATUS_SHORT_LABELS,
  RECURRING_KIND_LABELS,
} from "@/lib/constants";
import { formatBDT, formatDigits } from "@/lib/currency";
import { formatDhakaDate } from "@/lib/timezone";

type AdminUserDetail = NonNullable<Awaited<ReturnType<typeof getAdminUserDetail>>>;

interface AdminUserDetailViewProps {
  currentAdminId: string;
  adminScopes: AdminScope[];
  detail: AdminUserDetail;
  useBengaliDigits: boolean;
}

export function AdminUserDetailView({
  currentAdminId,
  adminScopes,
  detail,
  useBengaliDigits,
}: AdminUserDetailViewProps) {
  const router = useRouter();
  const { user, totals } = detail;
  const isSelf = user.id === currentAdminId;
  const canWriteUsers = adminScopes.includes(ADMIN_SCOPES.USERS_WRITE);
  const canManageData = adminScopes.includes(ADMIN_SCOPES.USERS_DATA);

  const [statusConfirmOpen, setStatusConfirmOpen] = React.useState(false);
  const [deleteRecord, setDeleteRecord] = React.useState<{
    type: AdminManagedRecordType;
    id: string;
    label: string;
  } | null>(null);
  const [activeTab, setActiveTab] = React.useState("transactions");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [isPending, startTransition] = React.useTransition();

  const paginate = <T,>(list: T[]) => {
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    const safePage = Math.min(page, totalPages);
    return {
      safePage,
      paged: list.slice((safePage - 1) * pageSize, safePage * pageSize),
    };
  };

  const handleConfirmToggleStatus = () => {
    startTransition(async () => {
      const res = await adminToggleUserStatusAction(user.id, !user.isActive);
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "অবস্থা পরিবর্তন হয়েছে");
        router.refresh();
      }
      setStatusConfirmOpen(false);
    });
  };

  const handleConfirmDeleteRecord = () => {
    if (!deleteRecord) return;
    startTransition(async () => {
      const res = await adminDeleteUserRecordAction({
        targetUserId: user.id,
        recordType: deleteRecord.type,
        recordId: deleteRecord.id,
      });
      if (!res.ok) toast.error(res.error);
      else {
        toast.success(res.message ?? "মুছে ফেলা হয়েছে");
        router.refresh();
      }
      setDeleteRecord(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2 text-xs">
            <Link href="/admin" prefetch={false}>
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>অ্যাডমিন প্যানেলে ফিরুন</span>
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              {user.name}
            </h2>
            <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
              {user.role === "ADMIN" ? "অ্যাডমিন" : "ব্যবহারকারী"}
            </Badge>
            <Badge
              variant="outline"
              className={
                user.isActive
                  ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/40 text-rose-700 dark:text-rose-300"
              }
            >
              {user.isActive ? "সক্রিয়" : "স্থগিত"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {user.email} · টাইমজোন: {user.timezone} · যোগদান:{" "}
            {formatDhakaDate(user.createdAt, useBengaliDigits)}
          </p>
        </div>

        {canWriteUsers && !isSelf && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => setStatusConfirmOpen(true)}
          >
            {user.isActive ? (
              <>
                <Ban className="h-4 w-4 text-amber-600" />
                <span>অ্যাকাউন্ট স্থগিত করুন</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>অ্যাকাউন্ট সক্রিয় করুন</span>
              </>
            )}
          </Button>
        )}
      </div>

      {/* User Financial Summary */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-muted-foreground">মোট আয়</p>
            <p className="mt-1 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatBDT(totals.incomeMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-muted-foreground">মোট ব্যয়</p>
            <p className="mt-1 text-sm font-bold tabular-nums text-rose-700 dark:text-rose-400">
              {formatBDT(totals.expenseMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-muted-foreground">হাতে থাকা নগদ</p>
            <p className="mt-1 text-sm font-bold tabular-nums">
              {formatBDT(totals.cashMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-muted-foreground">পাওনা বাকি</p>
            <p className="mt-1 text-sm font-bold tabular-nums text-sky-700 dark:text-sky-400">
              {formatBDT(totals.receivableRemainingMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-muted-foreground">দেনা বাকি</p>
            <p className="mt-1 text-sm font-bold tabular-nums text-amber-700 dark:text-amber-400">
              {formatBDT(totals.payableRemainingMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-muted-foreground">মোট বিনিয়োগ</p>
            <p className="mt-1 text-sm font-bold tabular-nums text-violet-700 dark:text-violet-400">
              {formatBDT(totals.investmentMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Records Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v);
          setPage(1);
        }}
        className="space-y-3"
      >
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="transactions">
            লেনদেন ({formatDigits(detail.transactions.length, useBengaliDigits)})
          </TabsTrigger>
          <TabsTrigger value="dues">
            বাকি/দেনা ({formatDigits(detail.dueRecords.length, useBengaliDigits)})
          </TabsTrigger>
          <TabsTrigger value="investments">
            বিনিয়োগ ({formatDigits(detail.investments.length, useBengaliDigits)})
          </TabsTrigger>
          <TabsTrigger value="budgets">
            বাজেট ({formatDigits(detail.budgets.length, useBengaliDigits)})
          </TabsTrigger>
          <TabsTrigger value="goals">
            লক্ষ্যমাত্রা ({formatDigits(detail.savingsGoals.length, useBengaliDigits)})
          </TabsTrigger>
          <TabsTrigger value="recurring">
            পুনরাবৃত্ত ({formatDigits(detail.recurringRules.length, useBengaliDigits)})
          </TabsTrigger>
          <TabsTrigger value="categories">
            ক্যাটাগরি ({formatDigits(detail.categories.length, useBengaliDigits)})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">সাম্প্রতিক লেনদেন (সর্বোচ্চ ১০০)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {detail.transactions.length === 0 ? (
                <p className="text-sm text-muted-foreground">কোনো লেনদেন নেই।</p>
              ) : (() => {
                const { paged, safePage } = paginate(detail.transactions);
                return (
                  <>
                    {paged.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Badge variant={t.type === "INCOME" ? "income" : "expense"}>
                              {t.type === "INCOME" ? "আয়" : "ব্যয়"}
                            </Badge>
                            <span className="truncate text-sm font-semibold">
                              {t.categoryName ?? "ক্যাটাগরিহীন"}
                            </span>
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {formatDhakaDate(t.occurredAt, useBengaliDigits)}
                            {t.note ? ` · ${t.note}` : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-bold tabular-nums">
                            {formatBDT(t.amountMinor, useBengaliDigits)}
                          </span>
                          {canManageData && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-rose-600"
                              onClick={() =>
                                setDeleteRecord({
                                  type: "transaction",
                                  id: t.id,
                                  label: `${t.categoryName ?? "লেনদেন"} (${formatBDT(t.amountMinor, useBengaliDigits)})`,
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                    <PaginationControls
                      totalItems={detail.transactions.length}
                      page={safePage}
                      pageSize={pageSize}
                      onPageChange={setPage}
                      onPageSizeChange={(n) => {
                        setPageSize(n);
                        setPage(1);
                      }}
                      useBengaliDigits={useBengaliDigits}
                    />
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dues">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">বাকি ও দেনা</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {detail.dueRecords.length === 0 ? (
                <p className="text-sm text-muted-foreground">কোনো বাকি/দেনা নেই।</p>
              ) : (() => {
                const { paged, safePage } = paginate(detail.dueRecords);
                return (
                  <>
                    {paged.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold">
                              {d.counterpartyName}
                            </span>
                            <Badge
                              variant={
                                d.direction === "RECEIVABLE" ? "receivable" : "payable"
                              }
                            >
                              {DUE_DIRECTION_SHORT_LABELS[d.direction]}
                            </Badge>
                            <Badge variant="outline" className="text-[10px]">
                              {DUE_STATUS_SHORT_LABELS[d.status]}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            মোট: {formatBDT(d.principalMinor, useBengaliDigits)} · বাকি:{" "}
                            {formatBDT(d.remainingMinor, useBengaliDigits)} · কিস্তি:{" "}
                            {formatDigits(d.paymentsCount, useBengaliDigits)}টি
                          </p>
                        </div>
                        {canManageData && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-rose-600"
                            onClick={() =>
                              setDeleteRecord({
                                type: "due",
                                id: d.id,
                                label: d.counterpartyName,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                    <PaginationControls
                      totalItems={detail.dueRecords.length}
                      page={safePage}
                      pageSize={pageSize}
                      onPageChange={setPage}
                      onPageSizeChange={(n) => {
                        setPageSize(n);
                        setPage(1);
                      }}
                      useBengaliDigits={useBengaliDigits}
                    />
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="investments">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">বিনিয়োগ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {detail.investments.length === 0 ? (
                <p className="text-sm text-muted-foreground">কোনো বিনিয়োগ নেই।</p>
              ) : (() => {
                const { paged, safePage } = paginate(detail.investments);
                return (
                  <>
                    {paged.map((i) => (
                      <div
                        key={i.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{i.name}</div>
                          <p className="truncate text-xs text-muted-foreground">
                            {i.categoryName ?? "বিনিয়োগ"} ·{" "}
                            {formatDhakaDate(i.investedAt, useBengaliDigits)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-bold tabular-nums">
                            {formatBDT(i.amountMinor, useBengaliDigits)}
                          </span>
                          {canManageData && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-rose-600"
                              onClick={() =>
                                setDeleteRecord({
                                  type: "investment",
                                  id: i.id,
                                  label: i.name,
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                    <PaginationControls
                      totalItems={detail.investments.length}
                      page={safePage}
                      pageSize={pageSize}
                      onPageChange={setPage}
                      onPageSizeChange={(n) => {
                        setPageSize(n);
                        setPage(1);
                      }}
                      useBengaliDigits={useBengaliDigits}
                    />
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="budgets">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">বাজেট</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {detail.budgets.length === 0 ? (
                <p className="text-sm text-muted-foreground">কোনো বাজেট নেই।</p>
              ) : (() => {
                const { paged, safePage } = paginate(detail.budgets);
                return (
                  <>
                    {paged.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <div>
                          <div className="text-sm font-semibold">{b.categoryName}</div>
                          <p className="text-xs text-muted-foreground">মাস: {b.month}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold tabular-nums">
                            {formatBDT(b.limitMinor, useBengaliDigits)}
                          </span>
                          {canManageData && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-rose-600"
                              onClick={() =>
                                setDeleteRecord({
                                  type: "budget",
                                  id: b.id,
                                  label: `${b.categoryName} (${b.month})`,
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                    <PaginationControls
                      totalItems={detail.budgets.length}
                      page={safePage}
                      pageSize={pageSize}
                      onPageChange={setPage}
                      onPageSizeChange={(n) => {
                        setPageSize(n);
                        setPage(1);
                      }}
                      useBengaliDigits={useBengaliDigits}
                    />
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="goals">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">সঞ্চয় লক্ষ্যমাত্রা</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {detail.savingsGoals.length === 0 ? (
                <p className="text-sm text-muted-foreground">কোনো লক্ষ্যমাত্রা নেই।</p>
              ) : (() => {
                const { paged, safePage } = paginate(detail.savingsGoals);
                return (
                  <>
                    {paged.map((g) => (
                      <div
                        key={g.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <div>
                          <div className="text-sm font-semibold">{g.name}</div>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            জমা: {formatBDT(g.savedMinor, useBengaliDigits)} / লক্ষ্য:{" "}
                            {formatBDT(g.targetMinor, useBengaliDigits)}
                          </p>
                        </div>
                        {canManageData && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-rose-600"
                            onClick={() =>
                              setDeleteRecord({
                                type: "goal",
                                id: g.id,
                                label: g.name,
                              })
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                    <PaginationControls
                      totalItems={detail.savingsGoals.length}
                      page={safePage}
                      pageSize={pageSize}
                      onPageChange={setPage}
                      onPageSizeChange={(n) => {
                        setPageSize(n);
                        setPage(1);
                      }}
                      useBengaliDigits={useBengaliDigits}
                    />
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="recurring">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">পুনরাবৃত্ত নিয়ম</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {detail.recurringRules.length === 0 ? (
                <p className="text-sm text-muted-foreground">কোনো পুনরাবৃত্ত নিয়ম নেই।</p>
              ) : (() => {
                const { paged, safePage } = paginate(detail.recurringRules);
                return (
                  <>
                    {paged.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">{r.title}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {RECURRING_KIND_LABELS[r.kind]}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            প্রতি মাসের {formatDigits(r.dayOfMonth, useBengaliDigits)} তারিখ ·{" "}
                            {r.active ? "চালু" : "বন্ধ"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold tabular-nums">
                            {formatBDT(r.amountMinor, useBengaliDigits)}
                          </span>
                          {canManageData && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-rose-600"
                              onClick={() =>
                                setDeleteRecord({
                                  type: "recurring",
                                  id: r.id,
                                  label: r.title,
                                })
                              }
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                    <PaginationControls
                      totalItems={detail.recurringRules.length}
                      page={safePage}
                      pageSize={pageSize}
                      onPageChange={setPage}
                      onPageSizeChange={(n) => {
                        setPageSize(n);
                        setPage(1);
                      }}
                      useBengaliDigits={useBengaliDigits}
                    />
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">ক্যাটাগরি</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {detail.categories.map((c) => (
                <Badge key={c.id} variant="outline" className="gap-1.5 py-1">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                  <span>{c.name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    ({c.type === "INCOME" ? "আয়" : "ব্যয়"})
                  </span>
                </Badge>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AlertDialog
        open={statusConfirmOpen}
        onOpenChange={setStatusConfirmOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {user.isActive
                ? "ব্যবহারকারীকে স্থগিত করবেন?"
                : "ব্যবহারকারীকে সক্রিয় করবেন?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {user.isActive
                ? `“${user.name}” (${user.email}) স্থগিত করলে তিনি আর লগইন বা অ্যাপ ব্যবহার করতে পারবেন না।`
                : `“${user.name}” (${user.email}) পুনরায় সক্রিয় করলে তিনি আবার লগইন করতে পারবেন।`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmToggleStatus}
              disabled={isPending}
              className={
                user.isActive
                  ? "bg-amber-600 text-white hover:bg-amber-700"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : user.isActive ? (
                "হ্যাঁ, স্থগিত করুন"
              ) : (
                "হ্যাঁ, সক্রিয় করুন"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!deleteRecord}
        onOpenChange={(o) => !o && setDeleteRecord(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>রেকর্ডটি মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteRecord?.label}&rdquo; স্থায়ীভাবে মুছে যাবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeleteRecord}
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
