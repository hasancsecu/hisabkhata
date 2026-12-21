import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-label="সেটিংস লোড হচ্ছে">
      <div className="space-y-2">
        <Skeleton className="h-7 w-28 sm:h-8" />
        <Skeleton className="h-4 w-56" />
      </div>

      {/* Profile card */}
      <Card>
        <CardHeader className="space-y-1.5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3.5 w-60" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl sm:w-44" />
        </CardContent>
      </Card>

      {/* Theme card */}
      <Card>
        <CardHeader className="space-y-1.5">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3.5 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2.5">
            <Skeleton className="h-[76px] w-full rounded-2xl" />
            <Skeleton className="h-[76px] w-full rounded-2xl" />
          </div>
        </CardContent>
      </Card>

      {/* Category card */}
      <Card>
        <CardHeader className="space-y-1.5">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-3.5 w-52" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-36 w-full rounded-xl" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-24 rounded-full" />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* PWA + Logout */}
      <Card>
        <CardHeader className="space-y-1.5">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-3.5 w-60" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-11 w-full rounded-xl sm:w-48" />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-44" />
          </div>
          <Skeleton className="h-11 w-24 rounded-xl" />
        </CardContent>
      </Card>
    </div>
  );
}
