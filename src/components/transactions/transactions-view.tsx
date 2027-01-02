"use client";

import * as React from "react";
import type { TransactionType } from "@prisma/client";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { deleteTransactionAction } from "@/actions/transactions";
import { useQuickAdd } from "@/components/layout/quick-add-context";
import type { CategoryOption } from "@/components/transactions/transaction-drawer";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORY_FIXED_COLORS } from "@/lib/constants";
import { formatBDT, formatDigits } from "@/lib/currency";
import { formatDhakaDate, getCurrentMonthDhakaISO } from "@/lib/timezone";
import { cn } from "@/lib/utils";

export interface TransactionItem {
  id: string;
  type: TransactionType;
  amountMinor: number;
  occurredAt: string;
  note: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
}

interface TransactionsViewProps {
  items: TransactionItem[];
  categories: CategoryOption[];
  useBengaliDigits: boolean;
  initialTypeFilter?: "ALL" | TransactionType;
}

export function TransactionsView({
  items,
  categories,
  useBengaliDigits,
  initialTypeFilter = "ALL",
}: TransactionsViewProps) {
  const { openTransactionDrawer } = useQuickAdd();

  const [typeFilter, setTypeFilter] = React.useState<"ALL" | TransactionType>(
    initialTypeFilter,
  );

  React.useEffect(() => {
    setTypeFilter(initialTypeFilter);
    setPage(1);
  }, [initialTypeFilter]);
  const [categoryFilter, setCategoryFilter] = React.useState<string>("ALL");
  const [monthFilter, setMonthFilter] = React.useState<string>(() =>
    getCurrentMonthDhakaISO(),
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [deleteTarget, setDeleteTarget] =
    React.useState<TransactionItem | null>(null);
  const [isDeleting, startDelete] = React.useTransition();
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "ALL" && item.type !== typeFilter) return false;
      if (categoryFilter !== "ALL" && item.categoryId !== categoryFilter)
        return false;
      if (monthFilter) {
        const d = new Date(item.occurredAt);
        const dhakaYm = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Dhaka",
          year: "numeric",
          month: "2-digit",
        })
          .format(d)
          .slice(0, 7);
        if (dhakaYm !== monthFilter) return false;
      }
      if (q) {
        const matchNote = item.note.toLowerCase().includes(q);
        const matchCat = (item.categoryName ?? "").toLowerCase().includes(q);
        if (!matchNote && !matchCat) return false;
      }
      return true;
    });
  }, [items, typeFilter, categoryFilter, monthFilter, searchQuery]);

  const totals = React.useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const item of filteredItems) {
      if (item.type === "INCOME") income += item.amountMinor;
      else expense += item.amountMinor;
    }
    return { income, expense, net: income - expense };
  }, [filteredItems]);

  React.useEffect(() => {
    setPage(1);
  }, [typeFilter, categoryFilter, monthFilter, searchQuery, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = React.useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, safePage, pageSize]);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const hasFilters =
    typeFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    Boolean(monthFilter) ||
    searchQuery.trim().length > 0;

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
    });
  };

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            সকল লেনদেন
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            মোট {formatDigits(filteredItems.length, useBengaliDigits)}টি এন্ট্রি
            প্রদর্শিত হচ্ছে
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => openTransactionDrawer({ type: "INCOME" })}
            className="flex-1 sm:flex-none bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            <span>আয় যোগ</span>
          </Button>
          <Button
            size="sm"
            onClick={() => openTransactionDrawer({ type: "EXPENSE" })}
            className="flex-1 sm:flex-none bg-rose-600 text-white hover:bg-rose-700"
          >
            <Plus className="h-4 w-4" />
            <span>ব্যয় যোগ</span>
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Card className="border-emerald-200/70 bg-gradient-to-br from-emerald-50/80 to-card dark:border-emerald-500/25 dark:bg-card dark:from-emerald-500/[0.08] dark:via-card dark:to-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-muted-foreground sm:text-xs">
              মোট আয়
            </div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400 sm:text-lg">
              {formatBDT(totals.income, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>
        <Card className="border-rose-200/70 bg-gradient-to-br from-rose-50/80 to-card dark:border-rose-500/25 dark:bg-card dark:from-rose-500/[0.08] dark:via-card dark:to-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-muted-foreground sm:text-xs">
              মোট ব্যয়
            </div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-rose-700 dark:text-rose-400 sm:text-lg">
              {formatBDT(totals.expense, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-muted-foreground sm:text-xs">
              নিট
            </div>
            <div
              className={cn(
                "mt-0.5 text-sm font-bold tabular-nums sm:text-lg",
                totals.net >= 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-rose-700 dark:text-rose-400",
              )}
            >
              {formatBDT(totals.net, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          {/* Type filter chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {[
              { value: "ALL" as const, label: "সব" },
              { value: "INCOME" as const, label: "আয়" },
              { value: "EXPENSE" as const, label: "ব্যয়" },
            ].map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() => setTypeFilter(chip.value)}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors",
                  typeFilter === chip.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                {chip.label}
              </button>
            ))}
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter("ALL");
                  setCategoryFilter("ALL");
                  setMonthFilter("");
                  setSearchQuery("");
                }}
                className="ml-auto inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
                <span>ফিল্টার মুছুন</span>
              </button>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="নোট বা ক্যাটাগরি খুঁজুন..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="সব ক্যাটাগরি" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">সব ক্যাটাগরি</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: CATEGORY_FIXED_COLORS[cat.type],
                        }}
                      />
                      <span>{cat.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="month"
              max={getCurrentMonthDhakaISO()}
              value={monthFilter}
              onChange={(e) => {
                const max = getCurrentMonthDhakaISO();
                const next = e.target.value;
                setMonthFilter(next && next > max ? max : next);
              }}
              aria-label="মাস নির্বাচন করুন"
            />
          </div>
        </CardContent>
      </Card>

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6 py-12 sm:p-8 sm:py-12 text-center">
            <p className="text-sm font-medium text-muted-foreground">
              {hasFilters
                ? "এই ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।"
                : "এখনো কোনো লেনদেন যোগ করা হয়নি।"}
            </p>
            <Button
              className="mt-4"
              onClick={() => openTransactionDrawer({ type: "EXPENSE" })}
            >
              <Plus className="h-4 w-4" />
              <span>নতুন লেনদেন যোগ করুন</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div ref={listTopRef} className="scroll-mt-20 space-y-3">
          {/* Mobile Scannable Card List */}
          <div className="space-y-2.5 sm:hidden">
            {paginatedItems.map((tx) => {
              const isIncome = tx.type === "INCOME";
              return (
                <Card key={tx.id} className="overflow-hidden">
                  <CardContent className="p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className={cn(
                            "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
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
                          <div className="text-xs text-muted-foreground">
                            {formatDhakaDate(tx.occurredAt, useBengaliDigits)}
                          </div>
                          {tx.note && (
                            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                              {tx.note}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div
                          className={cn(
                            "text-base font-bold tabular-nums",
                            isIncome
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-rose-700 dark:text-rose-400",
                          )}
                        >
                          {isIncome ? "+" : "-"}
                          {formatBDT(tx.amountMinor, useBengaliDigits)}
                        </div>
                        <Badge
                          variant={isIncome ? "income" : "expense"}
                          className="mt-1"
                        >
                          {isIncome ? "আয়" : "ব্যয়"}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-border/60 pt-2.5">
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
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Desktop Data Table */}
          <Card className="hidden overflow-hidden sm:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left">তারিখ</th>
                    <th className="px-4 py-3 text-left">ধরন</th>
                    <th className="px-4 py-3 text-left">ক্যাটাগরি</th>
                    <th className="px-4 py-3 text-left">নোট</th>
                    <th className="px-4 py-3 text-right">পরিমাণ</th>
                    <th className="px-4 py-3 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {paginatedItems.map((tx) => {
                    const isIncome = tx.type === "INCOME";
                    return (
                      <tr
                        key={tx.id}
                        className="transition-colors hover:bg-secondary/30"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {formatDhakaDate(tx.occurredAt, useBengaliDigits)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <Badge variant={isIncome ? "income" : "expense"}>
                            {isIncome ? "আয়" : "ব্যয়"}
                          </Badge>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{
                                backgroundColor: isIncome
                                  ? CATEGORY_FIXED_COLORS.INCOME
                                  : CATEGORY_FIXED_COLORS.EXPENSE,
                              }}
                            />
                            {tx.categoryName ?? "ক্যাটাগরিবিহীন"}
                          </span>
                        </td>
                        <td className="max-w-[260px] truncate px-4 py-3 text-muted-foreground">
                          {tx.note || "—"}
                        </td>
                        <td
                          className={cn(
                            "whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums",
                            isIncome
                              ? "text-emerald-700 dark:text-emerald-400"
                              : "text-rose-700 dark:text-rose-400",
                          )}
                        >
                          {isIncome ? "+" : "-"}
                          {formatBDT(tx.amountMinor, useBengaliDigits)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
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
          </Card>

          <PaginationControls
            totalItems={filteredItems.length}
            page={safePage}
            pageSize={pageSize}
            onPageChange={handlePageChange}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            useBengaliDigits={useBengaliDigits}
          />
        </div>
      )}

      {/* Delete Confirmation Dialog */}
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
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "মুছে ফেলা হচ্ছে..." : "হ্যাঁ, মুছুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
