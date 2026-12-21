"use client";

import { RotateCcw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function OfflinePage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-sm text-center">
        <CardContent className="flex flex-col items-center gap-4 p-6">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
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
            onClick={() => window.location.reload()}
            className="w-full"
          >
            <RotateCcw className="h-4 w-4" />
            <span>আবার চেষ্টা করুন</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
