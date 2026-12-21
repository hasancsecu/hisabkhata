"use client";

import * as React from "react";
import type { DueDirection, TransactionType } from "@prisma/client";
import type {
  CategoryOption,
  EditableDueRecord,
  EditableTransaction,
} from "@/components/transactions/transaction-drawer";
import { TransactionDrawer } from "@/components/transactions/transaction-drawer";
import { DueDrawer } from "@/components/dues/due-drawer";
import { PaymentDrawer, type PaymentTargetDue } from "@/components/dues/payment-drawer";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { ArrowDownLeft, ArrowUpRight, HandCoins, ReceiptText } from "lucide-react";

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
  openPaymentDrawer: (due: PaymentTargetDue) => void;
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
  useBengaliDigits,
}: {
  children: React.ReactNode;
  categories: CategoryOption[];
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

  const openPaymentDrawer = React.useCallback((due: PaymentTargetDue) => {
    setPayTarget(due);
    setPayOpen(true);
  }, []);

  const value = React.useMemo(
    () => ({ openChooser, openTransactionDrawer, openDueDrawer, openPaymentDrawer }),
    [openChooser, openTransactionDrawer, openDueDrawer, openPaymentDrawer]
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
          <div className="grid grid-cols-2 gap-3 px-5 pb-6 pt-2">
            <button
              type="button"
              onClick={() => openTransactionDrawer({ type: "INCOME" })}
              className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-left transition-transform active:scale-[0.98] dark:border-emerald-500/30 dark:bg-gradient-to-br dark:from-emerald-500/15 dark:to-[#12161d]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <ArrowDownLeft className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  আয় যোগ করুন
                </div>
                <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                  বেতন, ব্যবসা, বোনাস
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openTransactionDrawer({ type: "EXPENSE" })}
              className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-left transition-transform active:scale-[0.98] dark:border-rose-500/30 dark:bg-gradient-to-br dark:from-rose-500/15 dark:to-[#12161d]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white">
                <ArrowUpRight className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold text-rose-900 dark:text-rose-200">
                  ব্যয় যোগ করুন
                </div>
                <div className="text-[11px] text-rose-700/80 dark:text-rose-300/80">
                  বাজার, ভাড়া, বিল
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openDueDrawer({ direction: "RECEIVABLE" })}
              className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-sky-200 bg-sky-50 p-4 text-left transition-transform active:scale-[0.98] dark:border-sky-500/30 dark:bg-gradient-to-br dark:from-sky-500/15 dark:to-[#12161d]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white">
                <HandCoins className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold text-sky-900 dark:text-sky-200">
                  আমি পাব (পাওনা)
                </div>
                <div className="text-[11px] text-sky-700/80 dark:text-sky-300/80">
                  কারও কাছে পাওনা টাকা
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openDueDrawer({ direction: "PAYABLE" })}
              className="flex min-h-[104px] flex-col items-start justify-between rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left transition-transform active:scale-[0.98] dark:border-amber-500/30 dark:bg-gradient-to-br dark:from-amber-500/15 dark:to-[#12161d]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-600 text-white">
                <ReceiptText className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  আমি দেব (দেনা)
                </div>
                <div className="text-[11px] text-amber-700/80 dark:text-amber-300/80">
                  কাউকে দেওয়ার বাকি
                </div>
              </div>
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
        useBengaliDigits={useBengaliDigits}
      />
    </QuickAddContext.Provider>
  );
}
