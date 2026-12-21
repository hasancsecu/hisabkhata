"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App error:", error);
  }, [error]);

  return (
    <Card className="mx-auto mt-10 max-w-md border-rose-200 dark:border-rose-900/60">
      <CardContent className="flex flex-col items-center p-6 text-center sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-400">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-lg font-bold">কিছু একটা সমস্যা হয়েছে</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          তথ্য লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।
        </p>
        <Button onClick={reset} className="mt-5">
          <RotateCcw className="h-4 w-4" />
          <span>আবার চেষ্টা করুন</span>
        </Button>
      </CardContent>
    </Card>
  );
}
