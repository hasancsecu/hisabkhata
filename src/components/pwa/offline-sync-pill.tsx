"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CloudOff, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { formatDigits } from "@/lib/currency";
import { listOfflineEntries, removeOfflineEntry } from "@/lib/offline-queue";

export function OfflineSyncPill({
  useBengaliDigits,
}: {
  useBengaliDigits: boolean;
}) {
  const router = useRouter();
  const [pendingCount, setPendingCount] = React.useState(0);
  const [syncing, setSyncing] = React.useState(false);

  const refreshCount = React.useCallback(async () => {
    const items = await listOfflineEntries();
    setPendingCount(items.length);
  }, []);

  const syncAll = React.useCallback(async () => {
    if (syncing || (typeof navigator !== "undefined" && !navigator.onLine)) return;
    const items = await listOfflineEntries();
    if (items.length === 0) return;

    setSyncing(true);
    let synced = 0;
    try {
      for (const item of items) {
        const res = await fetch("/api/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: item.kind, payload: item.payload }),
        });
        if (res.ok) {
          await removeOfflineEntry(item.localId);
          synced++;
        }
      }
      if (synced > 0) {
        toast.success(
          `অফলাইন থেকে ${formatDigits(synced, useBengaliDigits)}টি এন্ট্রি সিঙ্ক হয়েছে`
        );
        router.refresh();
      }
    } catch {
      // Still offline
    } finally {
      setSyncing(false);
      await refreshCount();
    }
  }, [syncing, refreshCount, router, useBengaliDigits]);

  React.useEffect(() => {
    refreshCount();
    const onQueueChange = () => refreshCount();
    const onOnline = () => {
      syncAll();
    };
    window.addEventListener("hisabkhata-queue-changed", onQueueChange);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("hisabkhata-queue-changed", onQueueChange);
      window.removeEventListener("online", onOnline);
    };
  }, [refreshCount, syncAll]);

  if (pendingCount === 0) return null;

  return (
    <button
      type="button"
      onClick={syncAll}
      disabled={syncing}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 text-[11px] font-semibold text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-300"
      title="অফলাইন এন্ট্রি সিঙ্ক করুন"
    >
      {syncing ? (
        <RefreshCw className="h-3 w-3 animate-spin" />
      ) : (
        <CloudOff className="h-3 w-3" />
      )}
      <span className="tabular-nums">
        {formatDigits(pendingCount, useBengaliDigits)} সিঙ্ক বাকি
      </span>
    </button>
  );
}
