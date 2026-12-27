"use client";

import * as React from "react";
import type { DueDirection, DueEntryType, TransactionType } from "@prisma/client";
import type {
  CategoryOption,
  EditableDueRecord,
  EditableTransaction,
} from "@/components/transactions/transaction-drawer";
import { TransactionDrawer } from "@/components/transactions/transaction-drawer";
import { DueDrawer } from "@/components/dues/due-drawer";
import {
  PaymentDrawer,
  type EditablePayment,
  type PaymentTargetDue,
} from "@/components/dues/payment-drawer";
import {
  InvestmentDrawer,
  type EditableInvestment,
  type InvestmentCategoryOption,
} from "@/components/investments/investment-drawer";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChartNoAxesCombined,
  ChevronRight,
  HandCoins,
  ReceiptText,
} from "lucide-react";

interface QuickAddContextValue {
  openChooser: () => void;
  openTransactionDrawer: (opts?: {
    type?: TransactionType;
    transaction?: EditableTransaction | null;
  }) => void;
  openDueDrawer: (opts?: {
    direction?: DueDirection;
    due?: EditableDueRecord | null;
  }) => void;
  openPaymentDrawer: (
    due: PaymentTargetDue,
    editingPayment?: EditablePayment | null,
    defaultEntryType?: DueEntryType
  ) => void;
  openInvestmentDrawer: (opts?: {
    investment?: EditableInvestment | null;
  }) => void;
}

const QuickAddContext = React.createContext<QuickAddContextValue | null>(null);

export function useQuickAdd() {
  const ctx = React.useContext(QuickAddContext);
  if (!ctx) {
    throw new Error("useQuickAdd must be used within QuickAddProvider");
  }
  return ctx;
}

export function QuickAddProvider({
  children,
  categories,
  investmentCategories,
  useBengaliDigits,
}: {
  children: React.ReactNode;
  categories: CategoryOption[];
  investmentCategories: InvestmentCategoryOption[];
  useBengaliDigits: boolean;
}) {
  const [chooserOpen, setChooserOpen] = React.useState(false);

  const [txOpen, setTxOpen] = React.useState(false);
  const [txDefaultType, setTxDefaultType] = React.useState<TransactionType>("EXPENSE");
  const [editingTx, setEditingTx] = React.useState<EditableTransaction | null>(null);

  const [dueOpen, setDueOpen] = React.useState(false);
  const [dueDefaultDir, setDueDefaultDir] = React.useState<DueDirection>("RECEIVABLE");
  const [editingDue, setEditingDue] = React.useState<EditableDueRecord | null>(null);

  const [payOpen, setPayOpen] = React.useState(false);
  const [payTarget, setPayTarget] = React.useState<PaymentTargetDue | null>(null);
  const [editingPayment, setEditingPayment] = React.useState<EditablePayment | null>(null);
  const [paymentEntryType, setPaymentEntryType] =
    React.useState<DueEntryType>("PAYMENT");

  const [invOpen, setInvOpen] = React.useState(false);
  const [editingInv, setEditingInv] = React.useState<EditableInvestment | null>(null);

  const openChooser = React.useCallback(() => setChooserOpen(true), []);

  const openTransactionDrawer = React.useCallback(
    (opts?: { type?: TransactionType; transaction?: EditableTransaction | null }) => {
      setChooserOpen(false);
      setEditingTx(opts?.transaction ?? null);
      setTxDefaultType(opts?.transaction?.type ?? opts?.type ?? "EXPENSE");
      setTxOpen(true);
    },
    []
  );

  const openDueDrawer = React.useCallback(
    (opts?: { direction?: DueDirection; due?: EditableDueRecord | null }) => {
      setChooserOpen(false);
      setEditingDue(opts?.due ?? null);
      setDueDefaultDir(opts?.due?.direction ?? opts?.direction ?? "RECEIVABLE");
      setDueOpen(true);
    },
    []
  );

  const openPaymentDrawer = React.useCallback(
    (
      due: PaymentTargetDue,
      payment?: EditablePayment | null,
      entryType: DueEntryType = "PAYMENT"
    ) => {
      setPayTarget(due);
      setEditingPayment(payment ?? null);
      setPaymentEntryType(payment?.entryType ?? entryType);
      setPayOpen(true);
    },
    []
  );

  const openInvestmentDrawer = React.useCallback(
    (opts?: { investment?: EditableInvestment | null }) => {
      setChooserOpen(false);
      setEditingInv(opts?.investment ?? null);
      setInvOpen(true);
    },
    []
  );

  const value = React.useMemo(
    () => ({
      openChooser,
      openTransactionDrawer,
      openDueDrawer,
      openPaymentDrawer,
      openInvestmentDrawer,
    }),
    [openChooser, openTransactionDrawer, openDueDrawer, openPaymentDrawer, openInvestmentDrawer]
  );

  return (
    <QuickAddContext.Provider value={value}>
      {children}

      {/* Quick Action Chooser Drawer */}
      <Drawer open={chooserOpen} onOpenChange={setChooserOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>নতুন এন্ট্রি যোগ করুন</DrawerTitle>
            <DrawerDescription>আপনি কোন ধরনের হিসাব যুক্ত করতে চান?</DrawerDescription>
          </DrawerHeader>
          <div className="space-y-2.5 px-5 pb-6 pt-2">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openTransactionDrawer({ type: "INCOME" })}
                className="group flex min-h-[112px] flex-col items-start justify-between rounded-2xl border border-border bg-background p-4 text-left transition-all hover:border-emerald-500/40 hover:bg-emerald-50/50 active:scale-[0.98] dark:bg-[#171c25] dark:border-[#262f3e] dark:hover:border-emerald-500/45 dark:hover:bg-[#1a2422]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-400/20">
                  <ArrowDownLeft className="h-5 w-5" />
                </span>
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-foreground">
                    আয় যোগ করুন
                  </div>
                  <div className="text-[11px] leading-snug text-muted-foreground">
                    বেতন, ব্যবসা, বোনাস
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openTransactionDrawer({ type: "EXPENSE" })}
                className="group flex min-h-[112px] flex-col items-start justify-between rounded-2xl border border-border bg-background p-4 text-left transition-all hover:border-rose-500/40 hover:bg-rose-50/50 active:scale-[0.98] dark:bg-[#171c25] dark:border-[#262f3e] dark:hover:border-rose-500/45 dark:hover:bg-[#241a20]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 ring-1 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-400/20">
                  <ArrowUpRight className="h-5 w-5" />
                </span>
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-foreground">
                    ব্যয় যোগ করুন
                  </div>
                  <div className="text-[11px] leading-snug text-muted-foreground">
                    বাজার, ভাড়া, বিল
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openDueDrawer({ direction: "RECEIVABLE" })}
                className="group flex min-h-[112px] flex-col items-start justify-between rounded-2xl border border-border bg-background p-4 text-left transition-all hover:border-sky-500/40 hover:bg-sky-50/50 active:scale-[0.98] dark:bg-[#171c25] dark:border-[#262f3e] dark:hover:border-sky-500/45 dark:hover:bg-[#17212a]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 ring-1 ring-sky-500/20 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-400/20">
                  <HandCoins className="h-5 w-5" />
                </span>
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-foreground">
                    আমি পাব (পাওনা)
                  </div>
                  <div className="text-[11px] leading-snug text-muted-foreground">
                    কারও কাছে পাওনা টাকা
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openDueDrawer({ direction: "PAYABLE" })}
                className="group flex min-h-[112px] flex-col items-start justify-between rounded-2xl border border-border bg-background p-4 text-left transition-all hover:border-amber-500/40 hover:bg-amber-50/50 active:scale-[0.98] dark:bg-[#171c25] dark:border-[#262f3e] dark:hover:border-amber-500/45 dark:hover:bg-[#242017]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-400/20">
                  <ReceiptText className="h-5 w-5" />
                </span>
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-foreground">
                    আমি দেব (দেনা)
                  </div>
                  <div className="text-[11px] leading-snug text-muted-foreground">
                    কাউকে দেওয়ার বাকি
                  </div>
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => openInvestmentDrawer()}
              className="group flex min-h-[72px] w-full items-center gap-3.5 rounded-2xl border border-border bg-background px-4 py-3 text-left transition-all hover:border-violet-500/40 hover:bg-violet-50/50 active:scale-[0.98] dark:bg-[#171c25] dark:border-[#262f3e] dark:hover:border-violet-500/45 dark:hover:bg-[#1f1a2a]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 ring-1 ring-violet-500/20 dark:bg-violet-500/15 dark:text-violet-400 dark:ring-violet-400/20">
                <ChartNoAxesCombined className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-sm font-semibold text-foreground">
                  সঞ্চয় ও বিনিয়োগ যোগ করুন
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  ব্যাংক ডিপিএস, এফডিআর, মিউচুয়াল ফান্ড, সঞ্চয়পত্র
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </DrawerContent>
      </Drawer>

      <TransactionDrawer
        open={txOpen}
        onOpenChange={setTxOpen}
        categories={categories}
        defaultType={txDefaultType}
        editingTransaction={editingTx}
      />

      <DueDrawer
        open={dueOpen}
        onOpenChange={setDueOpen}
        defaultDirection={dueDefaultDir}
        editingDue={editingDue}
        useBengaliDigits={useBengaliDigits}
      />

      <PaymentDrawer
        open={payOpen}
        onOpenChange={setPayOpen}
        due={payTarget}
        editingPayment={editingPayment}
        defaultEntryType={paymentEntryType}
        useBengaliDigits={useBengaliDigits}
      />

      <InvestmentDrawer
        open={invOpen}
        onOpenChange={setInvOpen}
        investmentCategories={investmentCategories}
        editingInvestment={editingInv}
      />
    </QuickAddContext.Provider>
  );
}
