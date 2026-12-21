"use client";

import * as React from "react";
import type { InvestmentType } from "@prisma/client";
import {
  Building2,
  ChartNoAxesCombined,
  Landmark,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { deleteInvestmentAction } from "@/actions/investments";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  INVESTMENT_TYPE_COLORS,
  INVESTMENT_TYPE_LABELS,
  INVESTMENT_TYPE_SHORT_LABELS,
  INVESTMENT_TYPES,
} from "@/lib/constants";
import type { InvestmentItem } from "@/lib/data";
import { formatBDT, formatDigits } from "@/lib/currency";
import { formatDhakaDate, getCurrentMonthDhakaISO } from "@/lib/timezone";
import { cn } from "@/lib/utils";

interface InvestmentsViewProps {
  items: InvestmentItem[];
  summary: {
    totalMinor: number;
    monthMinor: number;
    count: number;
    byType: Array<{
      type: InvestmentType;
      amountMinor: number;
      percent: number;
    }>;
  };
  useBengaliDigits: boolean;
}

export function InvestmentsView({
  items,
  summary,
  useBengaliDigits,
}: InvestmentsViewProps) {
  const { openInvestmentDrawer } = useQuickAdd();

  const [typeFilter, setTypeFilter] = React.useState<"ALL" | InvestmentType>("ALL");
  const [monthFilter, setMonthFilter] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [deleteTarget, setDeleteTarget] = React.useState<InvestmentItem | null>(null);
  const [isDeleting, startDelete] = React.useTransition();
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "ALL" && item.type !== typeFilter) return false;
      if (monthFilter) {
        const d = new Date(item.investedAt);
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
        const matchName = item.name.toLowerCase().includes(q);
        const matchInst = (item.institution ?? "").toLowerCase().includes(q);
        const matchCat = (item.categoryName ?? "").toLowerCase().includes(q);
        const matchNote = item.note.toLowerCase().includes(q);
        if (!matchName && !matchInst && !matchCat && !matchNote) return false;
      }
      return true;
    });
  }, [items, typeFilter, monthFilter, searchQuery]);

  const filteredTotalMinor = React.useMemo(
    () => filteredItems.reduce((sum, item) => sum + item.amountMinor, 0),
    [filteredItems]
  );

  React.useEffect(() => {
    setPage(1);
  }, [typeFilter, monthFilter, searchQuery, pageSize]);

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
    typeFilter !== "ALL" || Boolean(monthFilter) || searchQuery.trim().length > 0;

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    startDelete(async () => {
      const res = await deleteInvestmentAction(deleteTarget.id);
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
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">সঞ্চয় ও বিনিয়োগ</h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            ব্যাংক ডিপোজিট, ডিপিএস, মিউচুয়াল ফান্ড ও সঞ্চয়পত্র — আয়-ব্যয় বহির্ভূত আলাদা খাত
          </p>
        </div>
        <Button
          onClick={() => openInvestmentDrawer()}
          className="bg-violet-600 text-white hover:bg-violet-700"
        >
          <Plus className="h-4 w-4" />
          <span>নতুন বিনিয়োগ</span>
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Card className="border-violet-200/70 bg-violet-50/40 dark:border-violet-500/25 dark:bg-card dark:bg-gradient-to-br dark:from-violet-500/[0.08] dark:to-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-violet-800 dark:text-violet-300 sm:text-xs">
              মোট বিনিয়োগ
            </div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-violet-800 dark:text-violet-300 sm:text-lg">
              {formatBDT(summary.totalMinor, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-muted-foreground sm:text-xs">এই মাসে জমা</div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-foreground sm:text-lg">
              {formatBDT(summary.monthMinor, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-muted-foreground sm:text-xs">
              {hasFilters ? "ফিল্টারকৃত মোট" : "মোট এন্ট্রি"}
            </div>
            <div className="mt-0.5 text-sm font-bold tabular-nums sm:text-lg">
              {hasFilters
                ? formatBDT(filteredTotalMinor, useBengaliDigits)
                : `${formatDigits(summary.count, useBengaliDigits)}টি`}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Type-wise Breakdown */}
      {summary.byType.length > 0 && (
        <Card>
          <CardHeader className="pb-2.5">
            <CardTitle>খাতভিত্তিক বণ্টন</CardTitle>
            <CardDescription>আপনার মোট সঞ্চয় ও বিনিয়োগের বিভাজন</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {summary.byType.map((entry) => (
              <div key={entry.type} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 font-medium">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: INVESTMENT_TYPE_COLORS[entry.type] }}
                    />
                    {INVESTMENT_TYPE_LABELS[entry.type]}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatBDT(entry.amountMinor, useBengaliDigits)}{" "}
                    <span className="font-normal text-muted-foreground">
                      ({formatDigits(entry.percent, useBengaliDigits)}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${entry.percent}%`,
                      backgroundColor: INVESTMENT_TYPE_COLORS[entry.type],
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setTypeFilter("ALL")}
              className={cn(
                "min-h-[38px] shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors",
                typeFilter === "ALL"
                  ? "border-violet-600 bg-violet-600 text-white"
                  : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              সব
            </button>
            {INVESTMENT_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors",
                  typeFilter === t
                    ? "border-violet-600 bg-violet-600 text-white"
                    : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                {INVESTMENT_TYPE_SHORT_LABELS[t]}
              </button>
            ))}
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter("ALL");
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

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="শিরোনাম, ব্যাংক বা নোট দিয়ে খুঁজুন..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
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

      {/* Empty State or Paginated List */}
      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <ChartNoAxesCombined className="h-10 w-10 text-muted-foreground/50" />
            <p className="mt-3 text-sm text-muted-foreground">
              {hasFilters
                ? "এই ফিল্টারে কোনো বিনিয়োগ রেকর্ড পাওয়া যায়নি।"
                : "এখনো কোনো সঞ্চয় বা বিনিয়োগ যোগ করা হয়নি।"}
            </p>
            <Button
              onClick={() => openInvestmentDrawer()}
              className="mt-4 bg-violet-600 text-white hover:bg-violet-700"
            >
              <Plus className="h-4 w-4" />
              <span>প্রথম বিনিয়োগ যোগ করুন</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div ref={listTopRef} className="scroll-mt-20 space-y-3">
          {/* Mobile Scannable Cards */}
          <div className="space-y-2.5 sm:hidden">
            {paginatedItems.map((inv) => {
              const color = INVESTMENT_TYPE_COLORS[inv.type];
              return (
                <Card key={inv.id}>
                  <CardContent className="p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{ backgroundColor: color }}
                        >
                          <Landmark className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{inv.name}</div>
                          {inv.institution && (
                            <div className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                              <Building2 className="h-3 w-3 shrink-0" />
                              <span>{inv.institution}</span>
                            </div>
                          )}
                          <div className="text-xs text-muted-foreground">
                            {inv.categoryName ? `${inv.categoryName} · ` : ""}
                            {formatDhakaDate(inv.investedAt, useBengaliDigits)}
                          </div>
                          {inv.note && (
                            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                              {inv.note}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-base font-bold tabular-nums text-violet-700 dark:text-violet-300">
                          {formatBDT(inv.amountMinor, useBengaliDigits)}
                        </div>
                        <Badge
                          variant="outline"
                          className="mt-1 border-violet-300/70 text-[10px] text-violet-700 dark:border-violet-500/30 dark:text-violet-300"
                        >
                          {INVESTMENT_TYPE_SHORT_LABELS[inv.type]}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-border/60 pt-2.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openInvestmentDrawer({ investment: inv })}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>সম্পাদনা</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        onClick={() => setDeleteTarget(inv)}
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
                    <th className="px-4 py-3 text-left">শিরোনাম</th>
                    <th className="px-4 py-3 text-left">প্রতিষ্ঠান</th>
                    <th className="px-4 py-3 text-left">নোট</th>
                    <th className="px-4 py-3 text-right">পরিমাণ</th>
                    <th className="px-4 py-3 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {paginatedItems.map((inv) => (
                    <tr key={inv.id} className="transition-colors hover:bg-secondary/30">
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDhakaDate(inv.investedAt, useBengaliDigits)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="inline-flex items-center gap-2 text-xs font-medium">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                inv.categoryColor ?? INVESTMENT_TYPE_COLORS[inv.type],
                            }}
                          />
                          {inv.categoryName ?? INVESTMENT_TYPE_SHORT_LABELS[inv.type]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{inv.name}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {inv.institution || "—"}
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-muted-foreground">
                        {inv.note || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-violet-700 dark:text-violet-300">
                        {formatBDT(inv.amountMinor, useBengaliDigits)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9"
                            aria-label="সম্পাদনা করুন"
                            onClick={() => openInvestmentDrawer({ investment: inv })}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                            aria-label="মুছে ফেলুন"
                            onClick={() => setDeleteTarget(inv)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
            <AlertDialogTitle>বিনিয়োগের রেকর্ড মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && (
                <>
                  <strong>{deleteTarget.name}</strong> —{" "}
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
