"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-md border-rose-200/80 text-center dark:border-rose-500/30">
        <CardContent className="flex flex-col items-center gap-4 p-6 sm:p-8">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
            <AlertTriangle className="h-8 w-8" />
          </span>

          <div className="space-y-1.5">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              দুঃখিত, একটি সমস্যা হয়েছে
            </h1>
            <p className="text-sm text-muted-foreground">
              এই পৃষ্ঠাটি লোড করার সময় অপ্রত্যাশিত ত্রুটি ঘটেছে। অনুগ্রহ করে আবার চেষ্টা করুন।
            </p>
            {error.digest && (
              <p className="pt-1 text-xs text-muted-foreground/80">
                ত্রুটি কোড: <code className="rounded bg-secondary px-1.5 py-0.5">{error.digest}</code>
              </p>
            )}
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:flex-row">
            <Button onClick={reset} size="lg" className="flex-1">
              <RotateCcw className="h-4 w-4" />
              <span>আবার চেষ্টা করুন</span>
            </Button>
            <Button asChild variant="outline" size="lg" className="flex-1">
              <Link href="/">
                <Home className="h-4 w-4" />
                <span>হোমে যান</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
