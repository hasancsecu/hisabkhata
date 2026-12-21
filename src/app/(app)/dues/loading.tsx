import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DuesLoading() {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label="বাকি ও দেনা লোড হচ্ছে">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-44 sm:h-8" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-11 w-full rounded-xl sm:w-36" />
      </div>

      {/* 3-col summary strip */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-1.5 p-3 sm:p-4">
              <Skeleton className="h-3 w-14 sm:w-20" />
              <Skeleton className="h-5 w-16 sm:h-6 sm:w-24" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Segmented direction tabs */}
      <Skeleton className="h-11 w-full rounded-xl" />

      {/* Search & status chips */}
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          <Skeleton className="h-11 w-full rounded-xl" />
          <div className="flex items-center gap-2 overflow-hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-20 shrink-0 rounded-full" />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Due cards */}
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-3 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-32 sm:w-44" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-3.5 w-48" />
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-6 w-24" />
                </div>
              </div>
              <Skeleton className="h-3.5 w-3/4" />
              <div className="space-y-1.5">
                <Skeleton className="h-2 w-full rounded-full" />
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border/60 pt-3">
                <Skeleton className="h-9 w-40 rounded-xl" />
                <div className="flex gap-1">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <Skeleton className="h-9 w-9 rounded-lg" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
