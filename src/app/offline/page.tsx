"use client";

import * as React from "react";
import { Loader2, RotateCcw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function OfflinePage() {
  const [checking, setChecking] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  const tryReconnect = React.useCallback(async () => {
    if (checking) return;
    setChecking(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/health?ping=1&t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        window.location.replace("/");
        return;
      }
      setStatusMsg("এখনও ইন্টারনেট সংযোগ পাওয়া যায়নি।");
    } catch {
      setStatusMsg("এখনও ইন্টারনেট সংযোগ পাওয়া যায়নি।");
    } finally {
      setChecking(false);
    }
  }, [checking]);

  React.useEffect(() => {
    const handleOnline = () => {
      void tryReconnect();
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [tryReconnect]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-sm text-center">
        <CardContent className="flex flex-col items-center gap-4 p-6 sm:p-8">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
            <WifiOff className="h-7 w-7" />
          </span>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold">ইন্টারনেট সংযোগ নেই</h1>
            <p className="text-sm text-muted-foreground">
              আপনার হিসাবখাতার সর্বশেষ তথ্য দেখতে ও নতুন এন্ট্রি সংরক্ষণ করতে ইন্টারনেট সংযোগ প্রয়োজন।
            </p>
          </div>
          <Button
            type="button"
            onClick={() => void tryReconnect()}
            disabled={checking}
            className="w-full"
          >
            {checking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>সংযোগ যাচাই হচ্ছে...</span>
              </>
            ) : (
              <>
                <RotateCcw className="h-4 w-4" />
                <span>আবার চেষ্টা করুন</span>
              </>
            )}
          </Button>
          {statusMsg && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-amber-700 dark:text-amber-300"
            >
              {statusMsg}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
