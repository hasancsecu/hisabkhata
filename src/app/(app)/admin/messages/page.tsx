import type { Metadata } from "next";
import { AdminMessagesView } from "@/components/admin/admin-messages-view";
import { getEffectiveAdminScopes, requireAdmin } from "@/lib/admin-auth";
import { getAdminContactMessages } from "@/lib/admin-data";
import { ADMIN_SCOPES } from "@/lib/admin-scopes";

export const metadata: Metadata = {
  title: "ব্যবহারকারীর বার্তা | অ্যাডমিন",
};

export default async function AdminMessagesPage() {
  const admin = await requireAdmin(ADMIN_SCOPES.USERS_READ);
  const messages = await getAdminContactMessages(100);

  return (
    <AdminMessagesView
      adminScopes={getEffectiveAdminScopes(admin)}
      messages={messages}
      useBengaliDigits={admin.useBengaliDigits}
    />
  );
}
