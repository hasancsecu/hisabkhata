import type { Metadata } from "next";
import { AdminDashboardView } from "@/components/admin/admin-dashboard-view";
import { getEffectiveAdminScopes, requireAdmin } from "@/lib/admin-auth";
import { getAdminOverviewData } from "@/lib/admin-data";
import { ADMIN_SCOPES } from "@/lib/admin-scopes";

export const metadata: Metadata = {
  title: "অ্যাডমিন প্যানেল",
};

export default async function AdminPage() {
  const admin = await requireAdmin(ADMIN_SCOPES.USERS_READ);
  const effectiveScopes = getEffectiveAdminScopes(admin);
  const { stats, users } = await getAdminOverviewData();

  return (
    <AdminDashboardView
      currentAdminId={admin.id}
      adminScopes={effectiveScopes}
      stats={stats}
      users={users}
      useBengaliDigits={admin.useBengaliDigits}
    />
  );
}
