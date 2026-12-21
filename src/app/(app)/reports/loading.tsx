import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const SERIES_BARS = [
  "h-20",
  "h-32",
  "h-14",
  "h-28",
  "h-36",
  "h-18",
  "h-24",
  "h-12",
];

export default function ReportsLoading() {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label="রিপোর্ট লোড হচ্ছে">
      {/* Header + CSV button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56 sm:h-8 sm:w-64" />
          <Skeleton className="h-4 w-52" />
        </div>
        <Skeleton className="h-11 w-full rounded-xl sm:w-36" />
      </div>

      {/* Mode switcher & period selector */}
      <Card>
        <CardContent className="space-y-3 p-3.5 sm:p-4">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-secondary/70 p-1">
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
            <Skeleton className="h-10 rounded-lg" />
          </div>
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-11 w-11 rounded-xl" />
            <Skeleton className="h-6 w-40 sm:w-52" />
            <Skeleton className="h-11 w-11 rounded-xl" />
          </div>
        </CardContent>
      </Card>

      {/* 4 KPI cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-2 p-3.5 sm:p-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-16" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </div>
              <Skeleton className="h-6 w-24 sm:h-7 sm:w-28" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts grid */}
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader className="space-y-1.5 pb-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-32" />
          </CardHeader>
          <CardContent>
            <div className="flex h-64 items-end justify-between gap-2 rounded-xl border border-border/50 px-3 pb-4 pt-8 sm:h-72 sm:gap-3 sm:px-6">
              {SERIES_BARS.map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <Skeleton className={`w-full max-w-[26px] rounded-t-md ${h}`} />
                  <Skeleton className="h-2.5 w-6" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3.5 w-28" />
            </div>
            <Skeleton className="h-7 w-24 rounded-lg" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center py-2">
              <div className="relative flex h-44 w-44 items-center justify-center">
                <Skeleton className="h-44 w-44 rounded-full" />
                <div className="absolute h-24 w-24 rounded-full bg-card" />
              </div>
            </div>
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-2.5 w-2.5 rounded-full" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                  <Skeleton className="h-3.5 w-16" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Period list skeleton (mobile cards + desktop table) */}
      <Card>
        <CardHeader className="space-y-1.5 pb-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-28" />
        </CardHeader>
        <CardContent>
          <div className="space-y-2 sm:hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/60 p-3"
              >
                <div className="flex items-center gap-2.5">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>

          <div className="hidden space-y-2.5 sm:block">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="grid grid-cols-5 items-center gap-4 border-b border-border/60 pb-2.5 last:border-0"
              >
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-14 rounded-full" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="ml-auto h-4 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
