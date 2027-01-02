import { requireUser } from "@/lib/auth";
import {
  getUserCategories,
  getUserInvestmentCategories,
} from "@/lib/data";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const [categories, investmentCategories] = await Promise.all([
    getUserCategories(user.id),
    getUserInvestmentCategories(user.id),
  ]);

  return (
    <AppShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
        useBengaliDigits: user.useBengaliDigits,
      }}
      categories={categories}
      investmentCategories={investmentCategories}
    >
      {children}
    </AppShell>
  );
}
