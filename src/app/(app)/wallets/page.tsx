import type { Metadata } from "next";
import { WalletsView } from "@/components/wallets/wallets-view";
import { requireUser } from "@/lib/auth";
import { getWalletsData } from "@/lib/data";

export const metadata: Metadata = {
  title: "ওয়ালেট ও অ্যাকাউন্ট",
};

export default async function WalletsPage() {
  const user = await requireUser();
  const data = await getWalletsData(user.id);

  return (
    <WalletsView
      accounts={data.accounts}
      totalBalanceMinor={data.totalBalanceMinor}
      transfers={data.transfers}
      useBengaliDigits={user.useBengaliDigits}
    />
  );
}
