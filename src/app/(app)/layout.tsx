import { requireUser } from "@/lib/auth";
import {
  getUserAccounts,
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
  const [categories, investmentCategories, accounts] = await Promise.all([
    getUserCategories(user.id),
    getUserInvestmentCategories(user.id),
    getUserAccounts(user.id),
  ]);

  return (
    <AppShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        useBengaliDigits: user.useBengaliDigits,
      }}
      categories={categories}
      investmentCategories={investmentCategories}
      accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
    >
      {children}
    </AppShell>
  );
}
