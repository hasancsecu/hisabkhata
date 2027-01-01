"use client";

import * as React from "react";
import type { DueDirection, DueEntryType, DueStatus } from "@prisma/client";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HandCoins,
  MessageCircle,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteDuePaymentAction,
  deleteDueRecordAction,
} from "@/actions/dues";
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
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DUE_STATUS_LABELS } from "@/lib/constants";
import { formatBDT, formatDigits } from "@/lib/currency";
import { formatDhakaDate, isOverdueInDhaka } from "@/lib/timezone";
import { cn } from "@/lib/utils";

export interface DuePaymentItem {
  id: string;
  entryType: DueEntryType;
  amountMinor: number;
  paidAt: string;
  note: string;
}

export interface DueRecordItem {
  id: string;
  counterpartyName: string;
  counterpartyPhone: string | null;
  direction: DueDirection;
  principalMinor: number;
  settledMinor: number;
  remainingMinor: number;
  dueDate: string | null;
  status: DueStatus;
  note: string;
  createdAt: string;
  payments: DuePaymentItem[];
}

interface DuesViewProps {
  items: DueRecordItem[];
  summary: {
    receivableRemaining: number;
    payableRemaining: number;
    netPositionMinor: number;
  };
  useBengaliDigits: boolean;
  initialTab?: DueDirection;
}

export function DuesView({
  items,
  summary,
  useBengaliDigits,
  initialTab = "RECEIVABLE",
}: DuesViewProps) {
  const { openDueDrawer, openPaymentDrawer } = useQuickAdd();

  const [tab, setTab] = React.useState<DueDirection>(initialTab);

  React.useEffect(() => {
    setTab(initialTab);
    setPage(1);
  }, [initialTab]);
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | DueStatus>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const listTopRef = React.useRef<HTMLDivElement>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<DueRecordItem | null>(null);
  const [deletePaymentTarget, setDeletePaymentTarget] = React.useState<{
    dueCounterparty: string;
    payment: DuePaymentItem;
  } | null>(null);
  const [isDeleting, startDelete] = React.useTransition();

  const buildReminderText = (due: DueRecordItem) => {
    const amountText = formatBDT(due.remainingMinor, useBengaliDigits);
    return due.direction === "RECEIVABLE"
      ? `আসসালামু আলাইকুম ${due.counterpartyName}, হিসাবখাতার তথ্য অনুযায়ী আপনার কাছে আমার ${amountText} পাওনা রয়েছে। সুবিধামতো পরিশোধ করার অনুরোধ রইল।`
      : `আসসালামু আলাইকুম ${due.counterpartyName}, আপনার কাছে আমার ${amountText} দেনা রয়েছে। ইনশাআল্লাহ শীঘ্রই পরিশোধ করব।`;
  };

  const normalizeBdPhone = (phone: string) => {
    const digits = phone.replace(/[^0-9]/g, "");
    if (digits.startsWith("880")) return digits;
    if (digits.startsWith("01")) return `88${digits}`;
    return digits;
  };

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (item.direction !== tab) return false;
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (q) {
        const matchName = item.counterpartyName.toLowerCase().includes(q);
        const matchPhone = (item.counterpartyPhone ?? "").toLowerCase().includes(q);
        const matchNote = item.note.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchNote) return false;
      }
      return true;
    });
  }, [items, tab, statusFilter, searchQuery]);

  React.useEffect(() => {
    setPage(1);
  }, [tab, statusFilter, searchQuery, pageSize]);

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

  const handleDeleteRecord = () => {
    if (!deleteTarget) return;
    startDelete(async () => {
      const res = await deleteDueRecordAction(deleteTarget.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "মুছে ফেলা হয়েছে");
      setDeleteTarget(null);
    });
  };

  const handleConfirmDeletePayment = () => {
    if (!deletePaymentTarget) return;
    startDelete(async () => {
      const res = await deleteDuePaymentAction(deletePaymentTarget.payment.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "পরিশোধের এন্ট্রি মোছা হয়েছে");
      setDeletePaymentTarget(null);
    });
  };

  const getStatusBadgeVariant = (status: DueStatus) => {
    if (status === "SETTLED") return "income";
    if (status === "PARTIAL") return "payable";
    return "expense";
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">বাকি ও দেনার খাতা</h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            পাওনা-দেনা ও কিস্তিতে পরিশোধের সম্পূর্ণ হিসাব
          </p>
        </div>
        <Button onClick={() => openDueDrawer({ direction: tab })}>
          <Plus className="h-4 w-4" />
          <span>{tab === "RECEIVABLE" ? "নতুন পাওনা" : "নতুন দেনা"}</span>
        </Button>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Card className="border-sky-200/70 bg-gradient-to-br from-sky-50/80 to-card dark:border-sky-500/25 dark:bg-card dark:from-sky-500/[0.08] dark:via-card dark:to-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-sky-800 dark:text-sky-300 sm:text-xs">
              মোট পাওনা
            </div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-sky-800 dark:text-sky-300 sm:text-lg">
              {formatBDT(summary.receivableRemaining, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>
        <Card className="border-amber-200/70 bg-gradient-to-br from-amber-50/80 to-card dark:border-amber-500/25 dark:bg-card dark:from-amber-500/[0.08] dark:via-card dark:to-card">
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-amber-800 dark:text-amber-300 sm:text-xs">
              মোট দেনা
            </div>
            <div className="mt-0.5 text-sm font-bold tabular-nums text-amber-800 dark:text-amber-300 sm:text-lg">
              {formatBDT(summary.payableRemaining, useBengaliDigits)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="text-[11px] text-muted-foreground sm:text-xs">নিট অবস্থান</div>
            <div
              className={cn(
                "mt-0.5 text-sm font-bold tabular-nums sm:text-lg",
                summary.netPositionMinor >= 0
                  ? "text-sky-700 dark:text-sky-400"
                  : "text-amber-700 dark:text-amber-400"
              )}
            >
              {formatBDT(summary.netPositionMinor, useBengaliDigits, { showSign: true })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Direction Tabs */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as DueDirection)}>
        <TabsList>
          <TabsTrigger value="RECEIVABLE">আমি পাব (পাওনা)</TabsTrigger>
          <TabsTrigger value="PAYABLE">আমি দেব (দেনা)</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Search + Status Chips */}
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="নাম, ফোন নম্বর বা নোট দিয়ে খুঁজুন..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {[
              { value: "ALL" as const, label: "সব" },
              { value: "OPEN" as const, label: "বাকি" },
              { value: "PARTIAL" as const, label: "আংশিক" },
              { value: "SETTLED" as const, label: "পরিশোধিত" },
            ].map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() => setStatusFilter(chip.value)}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-full border px-4 text-xs font-semibold transition-colors",
                  statusFilter === chip.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Due Records List */}
      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6 py-12 sm:p-8 sm:py-12 text-center">
            <HandCoins className="h-10 w-10 text-muted-foreground/50" />
            <p className="mt-3 text-sm text-muted-foreground">
              {tab === "RECEIVABLE"
                ? "এই তালিকায় কোনো পাওনা রেকর্ড নেই।"
                : "এই তালিকায় কোনো দেনা রেকর্ড নেই।"}
            </p>
            <Button
              className="mt-4"
              onClick={() => openDueDrawer({ direction: tab })}
            >
              <Plus className="h-4 w-4" />
              <span>{tab === "RECEIVABLE" ? "নতুন পাওনা যোগ করুন" : "নতুন দেনা যোগ করুন"}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div ref={listTopRef} className="scroll-mt-20 space-y-3">
          {paginatedItems.map((due) => {
            const isReceivable = due.direction === "RECEIVABLE";
            const progress =
              due.principalMinor > 0
                ? Math.min(100, Math.round((due.settledMinor / due.principalMinor) * 100))
                : 0;
            const overdue =
              due.status !== "SETTLED" && isOverdueInDhaka(due.dueDate);
            const isExpanded = expandedId === due.id;

            return (
              <Card
                key={due.id}
                className={cn(
                  "overflow-hidden transition-colors",
                  overdue && "border-rose-300 dark:border-rose-800/70"
                )}
              >
                <CardContent className="space-y-3 p-4 sm:p-5">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold leading-snug">
                          {due.counterpartyName}
                        </h3>
                        <Badge variant={getStatusBadgeVariant(due.status)}>
                          {DUE_STATUS_LABELS[due.status]}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {due.counterpartyPhone && (
                          <a
                            href={`tel:${due.counterpartyPhone}`}
                            className="inline-flex items-center gap-1 hover:text-primary"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>{due.counterpartyPhone}</span>
                          </a>
                        )}
                        {due.dueDate && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1",
                              overdue && "font-semibold text-rose-600 dark:text-rose-400"
                            )}
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            <span>
                              {formatDhakaDate(due.dueDate, useBengaliDigits)}
                              {overdue ? " (মেয়াদোত্তীর্ণ)" : ""}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-[11px] text-muted-foreground">
                        {due.status === "SETTLED" ? "মোট পরিমাণ" : "বাকি আছে"}
                      </div>
                      <div
                        className={cn(
                          "text-lg font-bold tabular-nums",
                          due.status === "SETTLED"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : isReceivable
                              ? "text-sky-700 dark:text-sky-400"
                              : "text-amber-700 dark:text-amber-400"
                        )}
                      >
                        {due.status === "SETTLED"
                          ? formatBDT(due.principalMinor, useBengaliDigits)
                          : formatBDT(due.remainingMinor, useBengaliDigits)}
                      </div>
                    </div>
                  </div>

                  {due.note && (
                    <p className="text-xs text-muted-foreground sm:text-sm">{due.note}</p>
                  )}

                  {/* Settlement Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          due.status === "SETTLED"
                            ? "bg-emerald-500"
                            : isReceivable
                              ? "bg-sky-500"
                              : "bg-amber-500"
                        )}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                      <span>
                        পরিশোধিত: {formatBDT(due.settledMinor, useBengaliDigits)} (
                        {formatDigits(progress, useBengaliDigits)}%)
                      </span>
                      <span>মোট: {formatBDT(due.principalMinor, useBengaliDigits)}</span>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex flex-col gap-2.5 border-t border-border/60 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <div
                      className={cn(
                        "gap-2",
                        due.status !== "SETTLED"
                          ? "grid grid-cols-2 sm:flex sm:items-center"
                          : "flex flex-wrap items-center"
                      )}
                    >
                      {due.status !== "SETTLED" ? (
                        <Button
                          size="sm"
                          onClick={() => openPaymentDrawer(due)}
                          className={cn(
                            "h-9 w-full text-xs text-white sm:w-auto sm:text-sm",
                            isReceivable
                              ? "bg-sky-600 hover:bg-sky-700"
                              : "bg-amber-600 hover:bg-amber-700"
                          )}
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span className="truncate">কিস্তি / পরিশোধ</span>
                        </Button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          সম্পূর্ণ পরিশোধিত
                        </span>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openPaymentDrawer(due, null, "ADDITION")}
                        className={cn(
                          "h-9 w-full text-xs sm:w-auto sm:text-sm",
                          isReceivable
                            ? "border-sky-300 text-sky-700 hover:bg-sky-50 dark:border-sky-500/35 dark:bg-sky-500/10 dark:text-sky-300 dark:hover:bg-sky-500/20"
                            : "border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                        )}
                      >
                        <Plus className="h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {isReceivable ? "আরও পাওনা" : "আরও দেনা"}
                        </span>
                      </Button>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      {due.payments.length > 0 ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => setExpandedId(isExpanded ? null : due.id)}
                        >
                          <span>
                            হিসাব ({formatDigits(due.payments.length, useBengaliDigits)})
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      ) : (
                        <span className="sm:hidden" />
                      )}

                      <div className="flex items-center gap-1">
                        {due.status !== "SETTLED" && due.counterpartyPhone && (
                          <>
                            <Button
                              asChild
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-lg text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                              aria-label="WhatsApp রিমাইন্ডার"
                              title="WhatsApp রিমাইন্ডার"
                            >
                              <a
                                href={`https://wa.me/${normalizeBdPhone(due.counterpartyPhone)}?text=${encodeURIComponent(buildReminderText(due))}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </a>
                            </Button>
                            <Button
                              asChild
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-lg text-sky-600 hover:bg-sky-500/10 dark:text-sky-400"
                              aria-label="SMS রিমাইন্ডার"
                              title="SMS রিমাইন্ডার"
                            >
                              <a
                                href={`sms:${due.counterpartyPhone}?body=${encodeURIComponent(buildReminderText(due))}`}
                              >
                                <MessageSquare className="h-4 w-4" />
                              </a>
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg"
                          aria-label="সম্পাদনা"
                          onClick={() => openDueDrawer({ due })}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                          aria-label="মুছুন"
                          onClick={() => setDeleteTarget(due)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Expandable Payment & Addition History */}
                  {isExpanded && due.payments.length > 0 && (
                    <div className="space-y-2 rounded-xl bg-secondary/50 p-3">
                      <div className="text-xs font-semibold text-muted-foreground">
                        পরিশোধ ও নতুন যোগের ইতিহাস
                      </div>
                      {due.payments.map((p) => {
                        const isAddition = p.entryType === "ADDITION";
                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-card px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={cn(
                                    "font-semibold tabular-nums",
                                    isAddition
                                      ? isReceivable
                                        ? "text-sky-700 dark:text-sky-400"
                                        : "text-amber-700 dark:text-amber-400"
                                      : "text-emerald-700 dark:text-emerald-400"
                                  )}
                                >
                                  {isAddition ? "+" : "-"}
                                  {formatBDT(p.amountMinor, useBengaliDigits)}
                                </span>
                                <Badge
                                  variant={
                                    isAddition
                                      ? isReceivable
                                        ? "receivable"
                                        : "payable"
                                      : "income"
                                  }
                                  className="px-1.5 py-0 text-[10px]"
                                >
                                  {isAddition ? "নতুন যোগ" : "পরিশোধ"}
                                </Badge>
                              </div>
                              <div className="truncate text-muted-foreground">
                                {formatDhakaDate(p.paidAt, useBengaliDigits)}
                                {p.note ? ` · ${p.note}` : ""}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 shrink-0"
                                aria-label={isAddition ? "এন্ট্রি সম্পাদনা" : "কিস্তি সম্পাদনা"}
                                disabled={isDeleting}
                                onClick={() => openPaymentDrawer(due, p)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 shrink-0 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                                aria-label={isAddition ? "এন্ট্রি মুছুন" : "কিস্তি মুছুন"}
                                disabled={isDeleting}
                                onClick={() =>
                                  setDeletePaymentTarget({
                                    dueCounterparty: due.counterpartyName,
                                    payment: p,
                                  })
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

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

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>বাকির রেকর্ড মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && (
                <>
                  <strong>{deleteTarget.counterpartyName}</strong>-এর সাথে{" "}
                  <strong className="tabular-nums">
                    {formatBDT(deleteTarget.principalMinor, useBengaliDigits)}
                  </strong>{" "}
                  এর রেকর্ড ও সব কিস্তির ইতিহাস স্থায়ীভাবে মুছে যাবে।
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>বাতিল</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteRecord} disabled={isDeleting}>
              {isDeleting ? "মুছে ফেলা হচ্ছে..." : "হ্যাঁ, মুছুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Payment Confirmation */}
      <AlertDialog
        open={Boolean(deletePaymentTarget)}
        onOpenChange={(open) => !open && setDeletePaymentTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deletePaymentTarget?.payment.entryType === "ADDITION"
                ? "যোগ করা এন্ট্রিটি মুছে ফেলবেন?"
                : "কিস্তি/পরিশোধের এন্ট্রি মুছে ফেলবেন?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deletePaymentTarget && (
                <>
                  <strong>{deletePaymentTarget.dueCounterparty}</strong>-এর{" "}
                  <strong className="tabular-nums">
                    {formatBDT(deletePaymentTarget.payment.amountMinor, useBengaliDigits)}
                  </strong>{" "}
                  ({formatDhakaDate(deletePaymentTarget.payment.paidAt, useBengaliDigits)})
                  {deletePaymentTarget.payment.entryType === "ADDITION"
                    ? " যোগ করা পরিমাণটি মুছে যাবে এবং মোট হিসাব স্বয়ংক্রিয়ভাবে সমন্বয় হবে।"
                    : " পরিশোধের রেকর্ডটি মুছে যাবে এবং মোট বাকি স্বয়ংক্রিয়ভাবে সমন্বয় হবে।"}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>বাতিল</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDeletePayment} disabled={isDeleting}>
              {isDeleting ? "মুছে ফেলা হচ্ছে..." : "হ্যাঁ, মুছুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
