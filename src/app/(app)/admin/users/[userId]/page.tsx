import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminUserDetailView } from "@/components/admin/admin-user-detail-view";
import { getEffectiveAdminScopes, requireAdmin } from "@/lib/admin-auth";
import { getAdminUserDetail } from "@/lib/admin-data";
import { ADMIN_SCOPES } from "@/lib/admin-scopes";

export const metadata: Metadata = {
  title: "ব্যবহারকারীর বিস্তারিত | অ্যাডমিন",
};

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const admin = await requireAdmin(ADMIN_SCOPES.USERS_READ);
  const { userId } = await params;
  const detail = await getAdminUserDetail(userId);

  if (!detail) {
    notFound();
  }

  return (
    <AdminUserDetailView
      currentAdminId={admin.id}
      adminScopes={getEffectiveAdminScopes(admin)}
      detail={detail}
      useBengaliDigits={admin.useBengaliDigits}
    />
  );
}
