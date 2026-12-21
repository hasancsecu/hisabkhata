"use client";

import * as React from "react";
import {
  CheckCircle2,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { contributeGoalAction, deleteGoalAction } from "@/actions/goals";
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
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaginationControls } from "@/components/ui/pagination-controls";
import { formatBDT, formatDigits } from "@/lib/currency";
import type { SavingsGoalItem } from "@/lib/data";
import { GoalDrawer } from "./goal-drawer";

interface GoalsViewProps {
  items: SavingsGoalItem[];
  summary: {
    totalTargetMinor: number;
    totalSavedMinor: number;
    completedCount: number;
  };
  useBengaliDigits: boolean;
}

export function GoalsView({
  items,
  summary,
  useBengaliDigits,
}: GoalsViewProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SavingsGoalItem | null>(null);
  const [deleting, setDeleting] = React.useState<SavingsGoalItem | null>(null);
  const [contribGoal, setContribGoal] = React.useState<SavingsGoalItem | null>(
    null
  );
  const [contribMode, setContribMode] = React.useState<"ADD" | "SUBTRACT">(
    "ADD"
  );
  const [contribAmount, setContribAmount] = React.useState("");
  const [isPending, startTransition] = React.useTransition();

  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = items.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleDelete = () => {
    if (!deleting) return;
    startTransition(async () => {
      const res = await deleteGoalAction(deleting.id);
      if (!res.ok) toast.error(res.error);
      else toast.success(res.message ?? "মুছে ফেলা হয়েছে");
      setDeleting(null);
    });
  };

  const handleContribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    startTransition(async () => {
      const res = await contributeGoalAction({
        goalId: contribGoal.id,
        amount: contribAmount,
        mode: contribMode,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(res.message ?? "হালনাগাদ হয়েছে");
      setContribGoal(null);
      setContribAmount("");
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            সঞ্চয় লক্ষ্যমাত্রা
          </h2>
          <p className="text-sm text-muted-foreground">
            জরুরি তহবিল, ওমরাহ, ল্যাপটপ বা ভ্রমণের জন্য জমানো টাকার অগ্রগতি
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDrawerOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>নতুন লক্ষ্যমাত্রা</span>
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Card>
          <CardContent className="p-3 sm:p-4">
            <p className="text-[11px] text-muted-foreground sm:text-xs">
              মোট লক্ষ্য
            </p>
            <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">
              {formatBDT(summary.totalTargetMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <p className="text-[11px] text-muted-foreground sm:text-xs">
              মোট জমা
            </p>
            <p className="mt-1 text-base font-bold tabular-nums text-indigo-600 dark:text-indigo-400 sm:text-lg">
              {formatBDT(summary.totalSavedMinor, useBengaliDigits)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <p className="text-[11px] text-muted-foreground sm:text-xs">
              সম্পন্ন
            </p>
            <p className="mt-1 text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-lg">
              {formatDigits(summary.completedCount, useBengaliDigits)}টি
            </p>
          </CardContent>
        </Card>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-8 sm:p-10 text-center text-sm text-muted-foreground">
            <Target className="mx-auto mb-2 h-8 w-8 opacity-40" />
            এখনো কোনো সঞ্চয় লক্ষ্যমাত্রা সেট করা হয়নি।
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {paged.map((g) => (
            <Card key={g.id}>
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{g.name}</span>
                      {g.completed && (
                        <Badge className="gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          অর্জিত!
                        </Badge>
                      )}
                    </div>
                    {g.note && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {g.note}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        setEditing(g);
                        setDrawerOpen(true);
                      }}
                      aria-label="সম্পাদনা"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-rose-600 dark:text-rose-400"
                      onClick={() => setDeleting(g)}
                      aria-label="মুছে ফেলুন"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatBDT(g.savedMinor, useBengaliDigits)}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {formatDigits(g.percent, useBengaliDigits)}% /{" "}
                      {formatBDT(g.targetMinor, useBengaliDigits)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full transition-all ${
                        g.completed ? "bg-emerald-500" : "bg-indigo-500"
                      }`}
                      style={{ width: `${g.percent}%` }}
                    />
                  </div>
                  {!g.completed && (
                    <p className="text-[11px] text-muted-foreground">
                      আরও প্রয়োজন:{" "}
                      <span className="font-semibold tabular-nums text-foreground">
                        {formatBDT(g.remainingMinor, useBengaliDigits)}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <Button
                    size="sm"
                    className="flex-1 bg-indigo-600 text-white hover:bg-indigo-700"
                    onClick={() => {
                      setContribGoal(g);
                      setContribMode("ADD");
                      setContribAmount("");
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>জমা যোগ</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setContribGoal(g);
                      setContribMode("SUBTRACT");
                      setContribAmount("");
                    }}
                  >
                    <Minus className="h-3.5 w-3.5" />
                    <span>কমান</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <PaginationControls
          totalItems={items.length}
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n);
            setPage(1);
          }}
          useBengaliDigits={useBengaliDigits}
        />
      )}

      <GoalDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        editingGoal={editing}
      />

      <Drawer
        open={!!contribGoal}
        onOpenChange={(o) => !o && setContribGoal(null)}
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>
              {contribMode === "ADD" ? "জমা যোগ করুন" : "জমা থেকে কমান"}
            </DrawerTitle>
            <DrawerDescription>{contribGoal?.name}</DrawerDescription>
          </DrawerHeader>
          <form onSubmit={handleContribute} className="space-y-4 px-4 pb-6 pt-2 sm:px-5">
            <div className="space-y-1.5">
              <Label htmlFor="goal-contrib-amount">পরিমাণ (৳)</Label>
              <Input
                id="goal-contrib-amount"
                type="text"
                inputMode="decimal"
                placeholder="যেমন: ৫,০০০"
                value={contribAmount}
                onChange={(e) => setContribAmount(e.target.value)}
                className="text-lg font-semibold tabular-nums"
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : contribMode === "ADD" ? (
                "জমা নিশ্চিত করুন"
              ) : (
                "কমানো নিশ্চিত করুন"
              )}
            </Button>
          </form>
        </DrawerContent>
      </Drawer>

      <AlertDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>লক্ষ্যমাত্রাটি মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.name}&rdquo; লক্ষ্যমাত্রাটি স্থায়ীভাবে মুছে
              যাবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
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
