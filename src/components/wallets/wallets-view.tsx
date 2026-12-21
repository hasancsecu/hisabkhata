"use client";

import * as React from "react";
import {
  ArrowRightLeft,
  Banknote,
  Building2,
  CreditCard,
  Loader2,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { deleteAccountAction, deleteTransferAction } from "@/actions/wallets";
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
import { ACCOUNT_TYPE_SHORT_LABELS } from "@/lib/constants";
import { formatBDT } from "@/lib/currency";
import type { AccountTransferItem, WalletAccountItem } from "@/lib/data";
import { formatDhakaDate } from "@/lib/timezone";
import { TransferDrawer } from "./transfer-drawer";
import { WalletDrawer } from "./wallet-drawer";
import type { AccountType } from "@prisma/client";

interface WalletsViewProps {
  accounts: WalletAccountItem[];
  totalBalanceMinor: number;
  transfers: AccountTransferItem[];
  useBengaliDigits: boolean;
}

function getAccountIcon(type: AccountType) {
  switch (type) {
    case "CASH":
      return Banknote;
    case "MOBILE_BANKING":
      return Smartphone;
    case "BANK":
      return Building2;
    default:
      return CreditCard;
  }
}

export function WalletsView({
  accounts,
  totalBalanceMinor,
  transfers,
  useBengaliDigits,
}: WalletsViewProps) {
  const [walletDrawerOpen, setWalletDrawerOpen] = React.useState(false);
  const [editingAccount, setEditingAccount] =
    React.useState<WalletAccountItem | null>(null);
  const [transferDrawerOpen, setTransferDrawerOpen] = React.useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] =
    React.useState<WalletAccountItem | null>(null);
  const [confirmDeleteTransfer, setConfirmDeleteTransfer] =
    React.useState<AccountTransferItem | null>(null);
  const [isDeleting, startDelete] = React.useTransition();

  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const totalPages = Math.max(1, Math.ceil(transfers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTransfers = transfers.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleDeleteAccount = () => {
    if (!confirmDeleteAccount) return;
    startDelete(async () => {
      const res = await deleteAccountAction(confirmDeleteAccount.id);
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "মুছে ফেলা হয়েছে");
      setConfirmDeleteAccount(null);
    });
  };

  const handleDeleteTransfer = () => {
    if (!confirmDeleteTransfer) return;
    startDelete(async () => {
      const res = await deleteTransferAction(confirmDeleteTransfer.id);
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "মুছে ফেলা হয়েছে");
      setConfirmDeleteTransfer(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            ওয়ালেট ও অ্যাকাউন্ট
          </h2>
          <p className="text-sm text-muted-foreground">
            ক্যাশ, বিকাশ, নগদ, রকেট ও ব্যাংক অ্যাকাউন্টের পৃথক ব্যালেন্স এবং
            ট্রান্সফার
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => setTransferDrawerOpen(true)}
            disabled={accounts.length < 2}
          >
            <ArrowRightLeft className="h-4 w-4" />
            <span>ট্রান্সফার</span>
          </Button>
          <Button
            onClick={() => {
              setEditingAccount(null);
              setWalletDrawerOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>নতুন ওয়ালেট</span>
          </Button>
        </div>
      </div>

      {/* Total Balance Summary */}
      <Card className="border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-card dark:border-emerald-500/25 dark:bg-card dark:from-emerald-500/[0.08] dark:via-card dark:to-card">
        <CardContent className="flex items-center justify-between p-4 sm:p-5">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              সব ওয়ালেটের মোট ব্যালেন্স
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300 sm:text-3xl">
              {formatBDT(totalBalanceMinor, useBengaliDigits)}
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <Wallet className="h-6 w-6" />
          </div>
        </CardContent>
      </Card>

      {/* Accounts Grid */}
      {accounts.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            এখনো কোনো ওয়ালেট যোগ করা হয়নি। &ldquo;নতুন ওয়ালেট&rdquo; বাটনে
            ক্লিক করে শুরু করুন।
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => {
            const Icon = getAccountIcon(acc.type);
            return (
              <Card key={acc.id} className="transition-colors hover:border-primary/30">
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold leading-snug">
                          {acc.name}
                        </p>
                        <Badge variant="outline" className="mt-0.5 text-[11px]">
                          {ACCOUNT_TYPE_SHORT_LABELS[acc.type]}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        aria-label="সম্পাদনা"
                        onClick={() => {
                          setEditingAccount(acc);
                          setWalletDrawerOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-rose-600 hover:text-rose-700 dark:text-rose-400"
                        aria-label="মুছে ফেলুন"
                        onClick={() => setConfirmDeleteAccount(acc)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">বর্তমান ব্যালেন্স</p>
                    <p
                      className={`text-xl font-bold tabular-nums ${
                        acc.balanceMinor < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-foreground"
                      }`}
                    >
                      {formatBDT(acc.balanceMinor, useBengaliDigits)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                    <div>
                      <span>আয়: </span>
                      <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatBDT(acc.incomeMinor, useBengaliDigits)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span>ব্যয়: </span>
                      <span className="font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                        {formatBDT(acc.expenseMinor, useBengaliDigits)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Transfer History */}
      <Card>
        <CardHeader className="pb-2.5">
          <CardTitle className="text-base">ট্রান্সফার ইতিহাস</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {transfers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              এখনো কোনো অ্যাকাউন্ট ট্রান্সফার করা হয়নি।
            </p>
          ) : (
            <>
              <div className="space-y-2 sm:hidden">
                {pagedTransfers.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/70 p-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-semibold">
                        {t.fromAccountName} → {t.toAccountName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDhakaDate(t.transferredAt, useBengaliDigits)}
                        {t.note ? ` · ${t.note}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-bold tabular-nums">
                        {formatBDT(t.amountMinor, useBengaliDigits)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-rose-600 dark:text-rose-400"
                        onClick={() => setConfirmDeleteTransfer(t)}
                        aria-label="মুছে ফেলুন"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/70 text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">তারিখ</th>
                      <th className="py-2 pr-3 font-medium">প্রেরক → প্রাপক</th>
                      <th className="py-2 pr-3 font-medium">নোট</th>
                      <th className="py-2 pr-3 text-right font-medium">পরিমাণ</th>
                      <th className="py-2 text-right font-medium">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {pagedTransfers.map((t) => (
                      <tr key={t.id}>
                        <td className="py-2.5 pr-3 whitespace-nowrap text-muted-foreground">
                          {formatDhakaDate(t.transferredAt, useBengaliDigits)}
                        </td>
                        <td className="py-2.5 pr-3 font-medium">
                          {t.fromAccountName} → {t.toAccountName}
                        </td>
                        <td className="py-2.5 pr-3 text-muted-foreground">
                          {t.note || "—"}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-semibold tabular-nums">
                          {formatBDT(t.amountMinor, useBengaliDigits)}
                        </td>
                        <td className="py-2.5 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-rose-600 dark:text-rose-400"
                            onClick={() => setConfirmDeleteTransfer(t)}
                            aria-label="মুছে ফেলুন"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <PaginationControls
                totalItems={transfers.length}
                page={safePage}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(next) => {
                  setPageSize(next);
                  setPage(1);
                }}
                useBengaliDigits={useBengaliDigits}
              />
            </>
          )}
        </CardContent>
      </Card>

      <WalletDrawer
        open={walletDrawerOpen}
        onOpenChange={setWalletDrawerOpen}
        editingAccount={editingAccount}
      />

      <TransferDrawer
        open={transferDrawerOpen}
        onOpenChange={setTransferDrawerOpen}
        accounts={accounts}
      />

      <AlertDialog
        open={!!confirmDeleteAccount}
        onOpenChange={(o) => !o && setConfirmDeleteAccount(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ওয়ালেটটি মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{confirmDeleteAccount?.name}&rdquo; ওয়ালেটটি মুছে যাবে।
              এর সাথে যুক্ত লেনদেন ও বিনিয়োগের তথ্য নিরাপদ থাকবে (মুছে যাবে না)।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccount}
              disabled={isDeleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "হ্যাঁ, মুছে ফেলুন"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!confirmDeleteTransfer}
        onOpenChange={(o) => !o && setConfirmDeleteTransfer(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ট্রান্সফার রেকর্ডটি মুছবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDeleteTransfer?.fromAccountName} →{" "}
              {confirmDeleteTransfer?.toAccountName} ট্রান্সফারটি স্থায়ীভাবে
              মুছে যাবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTransfer}
              disabled={isDeleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isDeleting ? (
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
