import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function TransactionsLoading() {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label="লেনদেন লোড হচ্ছে">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36 sm:h-8" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 flex-1 rounded-xl sm:w-28 sm:flex-none" />
          <Skeleton className="h-10 flex-1 rounded-xl sm:w-28 sm:flex-none" />
        </div>
      </div>

      {/* 3-col summary strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-1.5 p-3 sm:p-4">
              <Skeleton className="h-3 w-12 sm:w-16" />
              <Skeleton className="h-5 w-16 sm:h-6 sm:w-24" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter card */}
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-16 rounded-full" />
            <Skeleton className="h-9 w-16 rounded-full" />
            <Skeleton className="h-9 w-16 rounded-full" />
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </CardContent>
      </Card>

      {/* Mobile card list skeleton */}
      <div className="space-y-2.5 sm:hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-3 p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-5 w-12 rounded-full" />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-border/60 pt-2.5">
                <Skeleton className="h-8 w-20 rounded-lg" />
                <Skeleton className="h-8 w-16 rounded-lg" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Desktop data table skeleton */}
      <Card className="hidden overflow-hidden sm:block">
        <div className="border-b border-border bg-secondary/40 px-4 py-3">
          <div className="grid grid-cols-6 gap-4">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-12" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="ml-auto h-3.5 w-16" />
            <Skeleton className="ml-auto h-3.5 w-14" />
          </div>
        </div>
        <div className="divide-y divide-border/60">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="grid grid-cols-6 items-center gap-4 px-4 py-3.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-6 w-14 rounded-full" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-2.5 w-2.5 rounded-full" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-4 w-36" />
              <Skeleton className="ml-auto h-4 w-20" />
              <div className="ml-auto flex items-center gap-1">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-8 w-8 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
