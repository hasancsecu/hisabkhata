import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const BAR_HEIGHTS = [
  { h1: "h-16", h2: "h-10" },
  { h1: "h-24", h2: "h-14" },
  { h1: "h-12", h2: "h-20" },
  { h1: "h-28", h2: "h-16" },
  { h1: "h-20", h2: "h-12" },
  { h1: "h-32", h2: "h-18" },
  { h1: "h-16", h2: "h-9" },
];

export default function DashboardLoading() {
  return (
    <div className="space-y-5" role="status" aria-busy="true" aria-label="ড্যাশবোর্ড লোড হচ্ছে">
      {/* Greeting + quick action buttons */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56 sm:h-8 sm:w-64" />
          <Skeleton className="h-4 w-48 sm:w-60" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Skeleton className="h-10 w-full rounded-xl sm:w-20" />
          <Skeleton className="h-10 w-full rounded-xl sm:w-20" />
          <Skeleton className="h-10 w-full rounded-xl sm:w-24" />
          <Skeleton className="h-10 w-full rounded-xl sm:w-24" />
        </div>
      </div>

      {/* 6 KPI cards: 2-col on mobile, 3-col on desktop */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-3.5 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-4 w-20 sm:w-24" />
                <Skeleton className="h-8 w-8 shrink-0 rounded-xl" />
              </div>
              <Skeleton className="mt-3 h-7 w-28 sm:h-8 sm:w-36" />
              <Skeleton className="mt-2 h-3.5 w-24 sm:w-32" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Last 7 days bar chart */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-36" />
          </div>
          <Skeleton className="h-9 w-20 rounded-xl" />
        </CardHeader>
        <CardContent>
          <div className="flex h-56 items-end justify-between gap-2 rounded-xl border border-border/50 px-3 pb-3 pt-6 sm:h-64 sm:gap-4 sm:px-6">
            {BAR_HEIGHTS.map((pair, idx) => (
              <div key={idx} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full items-end justify-center gap-1 sm:gap-1.5">
                  <Skeleton className={`w-2.5 rounded-t-md sm:w-5 ${pair.h1}`} />
                  <Skeleton className={`w-2.5 rounded-t-md sm:w-5 ${pair.h2}`} />
                </div>
                <Skeleton className="h-2.5 w-8 sm:w-10" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bottom 2-column grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, col) => (
          <Card key={col}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <div className="space-y-1.5">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-3.5 w-44" />
              </div>
              <Skeleton className="h-8 w-20 rounded-xl" />
            </CardHeader>
            <CardContent className="space-y-2.5">
              {Array.from({ length: 4 }).map((__, row) => (
                <div
                  key={row}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-28 sm:w-36" />
                      <Skeleton className="h-3 w-36 sm:w-44" />
                    </div>
                  </div>
                  <Skeleton className="h-5 w-16 shrink-0" />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
