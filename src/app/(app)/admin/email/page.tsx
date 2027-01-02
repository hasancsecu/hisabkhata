import type { Metadata } from "next";
import Link from "next/link";
import { AdminEmailView } from "@/components/admin/admin-email-view";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { hasAdminScope, requireAdmin } from "@/lib/admin-auth";
import { getAdminEmailLogs, getAdminOverviewData } from "@/lib/admin-data";
import { ADMIN_SCOPES } from "@/lib/admin-scopes";

export const metadata: Metadata = {
  title: "ইমেইল পাঠান | অ্যাডমিন",
};

export default async function AdminEmailPage() {
  const admin = await requireAdmin();

  if (!hasAdminScope(admin, ADMIN_SCOPES.USERS_EMAIL)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>অনুমতি নেই</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>
            ইমেইল পাঠানোর জন্য আপনার অ্যাকাউন্টে{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 text-xs">
              users:email
            </code>{" "}
            স্কোপ প্রয়োজন।
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin" prefetch={false}>
              অ্যাডমিন প্যানেলে ফিরুন
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const [{ users }, logs] = await Promise.all([
    getAdminOverviewData(),
    getAdminEmailLogs(100),
  ]);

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
      logs={logs}
      useBengaliDigits={admin.useBengaliDigits}
    />
  );
}
