import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  ArrowLeftRight,
  SearchX,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { APP_NAME } from "@/lib/constants";

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-emerald-50/70 via-background to-background px-4 py-10 dark:from-[#0c211b] dark:via-[#090b0f] dark:to-[#090b0f]">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Wallet className="h-5 w-5" />
        </div>
        <span className="text-lg font-bold tracking-tight">{APP_NAME}</span>
      </div>

      <Card className="w-full max-w-md border-border/80 text-center shadow-lg">
        <CardContent className="flex flex-col items-center gap-4 p-6 sm:p-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
            <SearchX className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
              ত্রুটি 404
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              পৃষ্ঠাটি পাওয়া যায়নি
            </h1>
            <p className="text-sm text-muted-foreground">
              আপনি যে পৃষ্ঠাটি খুঁজছেন সেটি হয়তো সরানো হয়েছে, মুছে ফেলা হয়েছে
              অথবা ঠিকানাটি সঠিক নয়।
            </p>
          </div>

          <div className="mt-2 flex w-full flex-col gap-2.5 sm:flex-row">
            <Button asChild size="lg" className="flex-1">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                <span>ড্যাশবোর্ডে ফিরুন</span>
              </Link>
            </Button>
          </div>

          <div className="flex w-full items-center justify-center gap-3 border-t border-border/70 pt-4 text-xs font-medium text-muted-foreground">
            <Link
              href="/transactions"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>লেনদেন</span>
            </Link>
            <span className="h-3 w-px bg-border" />
            <Link
              href="/reports"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors hover:bg-secondary hover:text-foreground"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>রিপোর্ট</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
