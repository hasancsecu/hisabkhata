import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getUserCategories, getUserInvestmentCategories } from "@/lib/data";
import { SettingsView } from "@/components/settings/settings-view";

export const metadata: Metadata = {
  title: "সেটিংস",
};

export default async function SettingsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const [categories, investmentCategories] = isAdmin
    ? [[], []]
    : await Promise.all([
        getUserCategories(user.id),
        getUserInvestmentCategories(user.id),
      ]);

  return (
    <SettingsView
      user={{
        name: user.name,
        email: user.email,
        role: user.role,
        timezone: user.timezone,
        currency: user.currency,
        useBengaliDigits: user.useBengaliDigits,
      }}
      categories={categories}
      investmentCategories={investmentCategories}
    />
  );
}
