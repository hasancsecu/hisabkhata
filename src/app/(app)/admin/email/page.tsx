import type { Metadata } from "next";
import { AdminEmailView } from "@/components/admin/admin-email-view";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminOverviewData } from "@/lib/admin-data";
import { ADMIN_SCOPES } from "@/lib/admin-scopes";

export const metadata: Metadata = {
  title: "ইমেইল পাঠান | অ্যাডমিন",
};

export default async function AdminEmailPage() {
  const admin = await requireAdmin(ADMIN_SCOPES.USERS_EMAIL);
  const { users } = await getAdminOverviewData();

  return (
    <AdminEmailView
      users={users
        .filter((u) => u.id !== admin.id)
        .map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
        }))}
    />
  );
}
